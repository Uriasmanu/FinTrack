import type { DadosApp, Transacao } from "@/types";
import { CAT_INVESTIMENTOS } from "@/lib/categorias-ids";
import { quantidadeCotasAtual } from "@/lib/calculos-fii";
import {
  adicionarAtivo,
  editarAtivo,
  editarCompra,
  registrarCompra,
  registrarDividendo,
  removerAtivo,
  removerCompra,
  removerDividendo,
  type EntradaAtivoFii,
  type EntradaCompraFii,
  type EntradaDividendoFii,
  type EstadoFii,
  type Ids,
} from "@/lib/fii";
import { contaPadrao } from "@/lib/mercado-despesa";

export type EstadoFiiTransacoes = Pick<DadosApp, "ativosFii" | "transacoes">;

export interface OpcoesTransacaoFii {
  contaId: string;
  confirmada: boolean;
}

function montarDespesaCompra(
  ativo: EstadoFii["ativosFii"][number],
  compra: EstadoFii["ativosFii"][number]["compras"][number],
  opcoes: OpcoesTransacaoFii
): Omit<Transacao, "id" | "criadoEm"> {
  return {
    tipo: "despesa",
    tipoRecorrencia: "unica",
    descricao: `Compra de cotas (${ativo.ticker})`,
    valor: (compra.precoCota as number) * compra.quantidadeCotas,
    data: compra.data,
    categoriaId: CAT_INVESTIMENTOS,
    subtipoId: null,
    contaId: opcoes.contaId,
    cartaoId: null,
    parcelaAtual: 1,
    totalParcelas: 1,
    grupoParcelaId: null,
    intervaloDias: null,
    confirmada: opcoes.confirmada,
    compraFiiId: compra.id,
  };
}

export function idPrevisto(ativoId: string, competencia: string): string {
  return `previsto-${ativoId}-${competencia}`;
}

export function montarReceitaDividendo(
  ativo: EstadoFii["ativosFii"][number],
  dividendo: EstadoFii["ativosFii"][number]["dividendos"][number],
  opcoes: OpcoesTransacaoFii
): Omit<Transacao, "id" | "criadoEm"> {
  return {
    tipo: "receita",
    tipoRecorrencia: "unica",
    descricao: `Dividendo (${ativo.ticker})`,
    valor: dividendo.valorPorCota * quantidadeCotasAtual(ativo),
    data: dividendo.dataRecebimento,
    categoriaId: CAT_INVESTIMENTOS,
    subtipoId: null,
    contaId: opcoes.contaId,
    cartaoId: null,
    parcelaAtual: 1,
    totalParcelas: 1,
    grupoParcelaId: null,
    intervaloDias: null,
    confirmada: opcoes.confirmada,
    dividendoFiiId: dividendo.id,
  };
}

export function adicionarAtivoFii(estado: EstadoFiiTransacoes, entrada: EntradaAtivoFii, ids: Ids): EstadoFiiTransacoes {
  return { ...adicionarAtivo(estado, entrada, ids), transacoes: estado.transacoes };
}

function ehReceitaDoAtivo(t: Transacao, ativo: EstadoFii["ativosFii"][number]): boolean {
  const id = t.dividendoFiiId;
  return !!id && (id.startsWith(idPrevisto(ativo.id, "")) || ativo.dividendos.some((d) => d.id === id));
}

/** Trocar a conta do dividendo leva junto as receitas pendentes; as efetivadas ficam onde caíram. */
export function editarAtivoFii(estado: EstadoFiiTransacoes, id: string, dados: Partial<EntradaAtivoFii>): EstadoFiiTransacoes {
  const ativo = estado.ativosFii.find((a) => a.id === id);
  const novo = editarAtivo(estado, id, dados);
  const contaId = dados.contaDividendoId;
  if (!ativo || !contaId || contaId === ativo.contaDividendoId) return { ...novo, transacoes: estado.transacoes };
  const transacoes = estado.transacoes.map((t) =>
    !t.confirmada && ehReceitaDoAtivo(t, ativo) ? { ...t, contaId } : t
  );
  return { ...novo, transacoes };
}

/** Remove o ativo e toda transação ligada às compras e aos dividendos dele. */
export function removerAtivoFiiComTransacoes(estado: EstadoFiiTransacoes, ativoId: string): EstadoFiiTransacoes {
  const ativo = estado.ativosFii.find((a) => a.id === ativoId);
  const novo = removerAtivo(estado, ativoId);
  if (!ativo) return { ...novo, transacoes: estado.transacoes };
  const comprasIds = new Set(ativo.compras.map((c) => c.id));
  const dividendosIds = new Set(ativo.dividendos.map((d) => d.id));
  const transacoes = estado.transacoes.filter(
    (t) =>
      !(t.compraFiiId && comprasIds.has(t.compraFiiId)) &&
      !(t.dividendoFiiId && (dividendosIds.has(t.dividendoFiiId) || t.dividendoFiiId.startsWith(idPrevisto(ativoId, ""))))
  );
  return { ...novo, transacoes };
}

/** Só gera a Despesa ligada quando o preço da cota é conhecido; cota antiga sem preço fica só registrada. */
export function registrarCompraComDespesa(
  estado: EstadoFiiTransacoes,
  ativoId: string,
  entrada: EntradaCompraFii,
  opcoes: OpcoesTransacaoFii,
  ids: Ids
): EstadoFiiTransacoes {
  const novo = registrarCompra(estado, ativoId, entrada, ids);
  const ativo = novo.ativosFii.find((a) => a.id === ativoId)!;
  const compra = ativo.compras[ativo.compras.length - 1];
  if (entrada.precoCota === null || entrada.precoCota <= 0) return { ...novo, transacoes: estado.transacoes };
  const despesa: Transacao = { ...montarDespesaCompra(ativo, compra, opcoes), id: ids.novoId(), criadoEm: ids.agora };
  return { ...novo, transacoes: [...estado.transacoes, despesa] };
}

/** Mantém a compra e a despesa ligada (mesmo id), recalculando valor, data e conta; some a despesa se o preço ficou desconhecido. */
export function editarCompraComDespesa(
  estado: EstadoFiiTransacoes,
  ativoId: string,
  compraId: string,
  entrada: EntradaCompraFii,
  opcoes: OpcoesTransacaoFii,
  ids: Ids
): EstadoFiiTransacoes {
  const novo = editarCompra(estado, ativoId, compraId, entrada);
  const ativo = novo.ativosFii.find((a) => a.id === ativoId)!;
  const compra = ativo.compras.find((c) => c.id === compraId)!;
  const antiga = estado.transacoes.find((t) => t.compraFiiId === compraId);
  const semDespesa = estado.transacoes.filter((t) => t.compraFiiId !== compraId);
  if (entrada.precoCota === null || entrada.precoCota <= 0) return { ...novo, transacoes: semDespesa };
  const despesa: Transacao = {
    ...montarDespesaCompra(ativo, compra, opcoes),
    id: antiga?.id ?? ids.novoId(),
    criadoEm: antiga?.criadoEm ?? ids.agora,
  };
  return { ...novo, transacoes: antiga ? estado.transacoes.map((t) => (t.id === antiga.id ? despesa : t)) : [...semDespesa, despesa] };
}

export function removerCompraComDespesa(estado: EstadoFiiTransacoes, ativoId: string, compraId: string): EstadoFiiTransacoes {
  const novo = removerCompra(estado, ativoId, compraId);
  return { ...novo, transacoes: estado.transacoes.filter((t) => t.compraFiiId !== compraId) };
}

/** Upsert por competência: refaz a Receita ligada daquele mês em vez de duplicar. */
export function registrarDividendoComReceita(
  estado: EstadoFiiTransacoes,
  ativoId: string,
  entrada: EntradaDividendoFii,
  opcoes: OpcoesTransacaoFii,
  ids: Ids
): EstadoFiiTransacoes {
  const novo = registrarDividendo(estado, ativoId, entrada, ids);
  const ativo = novo.ativosFii.find((a) => a.id === ativoId)!;
  const dividendo = ativo.dividendos.find((d) => d.competencia === entrada.competencia)!;
  const previsto = idPrevisto(ativoId, entrada.competencia);
  const semReceitaAntiga = estado.transacoes.filter((t) => t.dividendoFiiId !== dividendo.id && t.dividendoFiiId !== previsto);
  const receita: Transacao = { ...montarReceitaDividendo(ativo, dividendo, opcoes), id: ids.novoId(), criadoEm: ids.agora };
  const geradas = [...new Set([...(ativo.receitasGeradas ?? []), entrada.competencia])];
  const ativosFii = novo.ativosFii.map((a) => (a.id === ativoId ? { ...a, receitasGeradas: geradas } : a));
  return { ativosFii, transacoes: [...semReceitaAntiga, receita] };
}

export function removerDividendoComReceita(estado: EstadoFiiTransacoes, ativoId: string, dividendoId: string): EstadoFiiTransacoes {
  const novo = removerDividendo(estado, ativoId, dividendoId);
  return { ...novo, transacoes: estado.transacoes.filter((t) => t.dividendoFiiId !== dividendoId) };
}

export function opcoesPadraoFii(dados: Pick<DadosApp, "transacoes" | "contas">): OpcoesTransacaoFii {
  return { contaId: contaPadrao(dados.transacoes, dados.contas), confirmada: true };
}
