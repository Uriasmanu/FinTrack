import type { Cartao, Transacao } from "@/types";
import { adicionarDias } from "@/lib/datas-serie";
import { CATEGORIA_TRANSFERENCIA } from "@/lib/categorias-ids";

export type Ciclo = { inicio: string; fim: string };

function partes(data: string): [number, number, number] {
  const [ano, mes, dia] = data.split("-").map(Number);
  return [ano, mes - 1, dia];
}

function diaDoMes(ano: number, mes: number, dia: number): string {
  const ultimo = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const d = new Date(Date.UTC(ano, mes, Math.min(dia, ultimo)));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

/** Ciclo que contém `data`: começa no dia seguinte ao fechamento anterior e termina no fechamento deste. */
export function cicloDoCartao(cartao: Pick<Cartao, "diaFechamento">, data: string): Ciclo {
  const [ano, mes] = partes(data);
  let fim = diaDoMes(ano, mes, cartao.diaFechamento);
  if (data > fim) fim = diaDoMes(ano, mes + 1, cartao.diaFechamento);
  const [anoFim, mesFim] = partes(fim);
  const fimAnterior = diaDoMes(anoFim, mesFim - 1, cartao.diaFechamento);
  return { inicio: adicionarDias(fimAnterior, 1), fim };
}

/** Vencimento depois do fechamento cai no mesmo mês; antes ou igual, no mês seguinte. */
export function vencimentoDoCiclo(cartao: Pick<Cartao, "diaFechamento" | "diaVencimento">, fimCiclo: string): string {
  const [ano, mes] = partes(fimCiclo);
  return cartao.diaVencimento > cartao.diaFechamento
    ? diaDoMes(ano, mes, cartao.diaVencimento)
    : diaDoMes(ano, mes + 1, cartao.diaVencimento);
}

/** Compra no cartão já nasce efetivada no cartão: não passa pelo ciclo pendente/efetivado do extrato. */
export function compraNoCartaoEfetivada(t: Pick<Transacao, "cartaoId" | "confirmada">): boolean {
  return t.confirmada || !!t.cartaoId;
}

export function totalComprasNoCiclo(cartaoId: string, transacoes: Transacao[], ciclo: Ciclo): number {
  return transacoes
    .filter((t) => t.cartaoId === cartaoId && t.tipo === "despesa" && t.data >= ciclo.inicio && t.data <= ciclo.fim)
    .reduce((acc, t) => acc + t.valor, 0);
}

export function faturaAberta(cartao: Cartao, transacoes: Transacao[], hoje: string): number {
  return totalComprasNoCiclo(cartao.id, transacoes, cicloDoCartao(cartao, hoje));
}

/** Parcelas futuras consomem o limite até a fatura ser efetivada; contas de todo mês não consomem. */
export function limiteUtilizado(cartao: Cartao, transacoes: Transacao[]): number {
  const pagos = new Set(
    transacoes
      .filter((t) => t.pagamentoFaturaCartaoId === cartao.id && t.confirmada)
      .map((t) => t.vencimentoFatura ?? t.data)
  );
  return transacoes
    .filter((t) => t.cartaoId === cartao.id && t.tipo === "despesa" && t.tipoRecorrencia !== "recorrente")
    .filter((t) => !pagos.has(vencimentoDoCiclo(cartao, cicloDoCartao(cartao, t.data).fim)))
    .reduce((acc, t) => acc + t.valor, 0);
}

export function limiteDisponivel(cartao: Cartao, transacoes: Transacao[]): number {
  return cartao.limite - limiteUtilizado(cartao, transacoes);
}

export function montarPagamentoFatura(cartao: Cartao, valor: number, vencimento: string): Omit<Transacao, "id" | "criadoEm"> {
  return {
    tipo: "despesa",
    tipoRecorrencia: "unica",
    descricao: `Fatura ${cartao.nome}`,
    valor,
    data: vencimento,
    categoriaId: CATEGORIA_TRANSFERENCIA,
    subtipoId: null,
    contaId: cartao.contaId,
    cartaoId: null,
    parcelaAtual: 1,
    totalParcelas: 1,
    grupoParcelaId: null,
    intervaloDias: null,
    confirmada: false,
    pagamentoFaturaCartaoId: cartao.id,
    vencimentoFatura: vencimento,
  };
}

const arredondar = (v: number) => Math.round(v * 100) / 100;

function totaisPorVencimento(cartao: Cartao, transacoes: Transacao[]): Map<string, number> {
  const totais = new Map<string, number>();
  for (const t of transacoes) {
    if (t.cartaoId !== cartao.id || t.tipo !== "despesa") continue;
    const vencimento = vencimentoDoCiclo(cartao, cicloDoCartao(cartao, t.data).fim);
    totais.set(vencimento, (totais.get(vencimento) ?? 0) + t.valor);
  }
  return totais;
}

function vencimentoMaisProximo(vencimentos: string[], data: string): string {
  const alvo = Date.parse(data);
  return vencimentos.reduce((melhor, v) =>
    Math.abs(Date.parse(v) - alvo) < Math.abs(Date.parse(melhor) - alvo) ? v : melhor
  );
}

/** Faturas antigas não guardavam o vencimento; as pagas em outra data são ligadas ao vencimento mais próximo. */
function comVencimentoFatura(cartao: Cartao, transacoes: Transacao[], vencimentos: string[]): Transacao[] {
  const semCampo = (t: Transacao) => t.pagamentoFaturaCartaoId === cartao.id && !t.vencimentoFatura;
  if (!transacoes.some(semCampo)) return transacoes;
  return transacoes.map((t) =>
    semCampo(t)
      ? { ...t, vencimentoFatura: t.confirmada && vencimentos.length ? vencimentoMaisProximo(vencimentos, t.data) : t.data }
      : t
  );
}

/** Uma fatura por vencimento: se já foi paga, pendentes repetidas (geradas por versão anterior) são descartadas. */
function semFaturasRepetidas(cartao: Cartao, transacoes: Transacao[]): Transacao[] {
  const vistos = new Map<string, Transacao>();
  const descartar = new Set<string>();
  const doCartao = transacoes.filter((t) => t.pagamentoFaturaCartaoId === cartao.id);
  for (const t of [...doCartao.filter((x) => x.confirmada), ...doCartao.filter((x) => !x.confirmada)]) {
    const chave = t.vencimentoFatura ?? t.data;
    if (vistos.has(chave) && !t.confirmada) descartar.add(t.id);
    else if (!vistos.has(chave)) vistos.set(chave, t);
  }
  return descartar.size ? transacoes.filter((t) => !descartar.has(t.id)) : transacoes;
}

/** Mantém uma despesa de fatura por vencimento com compras; só mexe nas pendentes, nunca nas já pagas. */
export function sincronizarPagamentosFaturas(
  cartoes: Cartao[],
  transacoes: Transacao[],
  ids: { novoId: () => string; agora: string }
): Transacao[] {
  let resultado = transacoes;
  for (const cartao of cartoes) {
    const totais = totaisPorVencimento(cartao, resultado);
    resultado = semFaturasRepetidas(cartao, comVencimentoFatura(cartao, resultado, [...totais.keys()]));
    const ehDoCartao = (t: Transacao) => t.pagamentoFaturaCartaoId === cartao.id;
    const novas: Transacao[] = [];
    for (const [vencimento, total] of totais) {
      const valor = arredondar(total);
      const existente = resultado.find((t) => ehDoCartao(t) && t.vencimentoFatura === vencimento);
      if (!existente) {
        novas.push({ ...montarPagamentoFatura(cartao, valor, vencimento), id: ids.novoId(), criadoEm: ids.agora });
      } else if (!existente.confirmada && existente.valor !== valor) {
        resultado = resultado.map((t) => (t.id === existente.id ? { ...t, valor } : t));
      }
    }
    const obsoleta = (t: Transacao) => ehDoCartao(t) && !t.confirmada && !totais.has(t.vencimentoFatura ?? t.data);
    if (resultado.some(obsoleta)) resultado = resultado.filter((t) => !obsoleta(t));
    if (novas.length) resultado = [...resultado, ...novas];
  }
  return resultado;
}
