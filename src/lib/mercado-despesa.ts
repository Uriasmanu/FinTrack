import type { Categoria, CompraMercado, Conta, DadosApp, EntradaCompraMercado, Transacao } from "@/types";
import { CATEGORIA_ALIMENTACAO, SUBTIPO_IDS } from "@/lib/categorias-ids";
import { ROTULO_ORIGEM_COMPRA } from "@/lib/mercado-formato";
import { registrarCompra, removerCompra, substituirCompra } from "@/lib/mercado-compras";
import { calcularTotalCompra } from "@/lib/mercado-precos";

export type EstadoCompraDespesa = Pick<DadosApp, "produtosMercado" | "comprasMercado" | "transacoes">;

export interface OpcoesDespesaCompra {
  contaId: string;
  cartaoId: string | null;
  categoriaId: string;
  confirmada: boolean;
}

export function montarDespesaDaCompra(compra: CompraMercado, opcoes: OpcoesDespesaCompra): Omit<Transacao, "id" | "criadoEm"> {
  return {
    tipo: "despesa",
    tipoRecorrencia: "unica",
    descricao: `Compra de mercado (${ROTULO_ORIGEM_COMPRA[compra.origem]})`,
    valor: calcularTotalCompra(compra),
    data: compra.data,
    categoriaId: opcoes.categoriaId,
    subtipoId: null,
    contaId: opcoes.contaId,
    cartaoId: opcoes.cartaoId,
    parcelaAtual: 1,
    totalParcelas: 1,
    grupoParcelaId: null,
    intervaloDias: null,
    confirmada: opcoes.confirmada,
    compraMercadoId: compra.id,
  };
}

/** Atualiza só valor e data da despesa; conta, categoria e descrição continuam como estão. */
export function sincronizarDespesa(t: Transacao, compra: CompraMercado): Transacao {
  return { ...t, valor: calcularTotalCompra(compra), data: compra.data };
}

export function registrarCompraComDespesa(
  estado: EstadoCompraDespesa,
  entrada: EntradaCompraMercado,
  opcoes: OpcoesDespesaCompra,
  ids: { novoId: () => string; agora: string }
): EstadoCompraDespesa {
  const mercado = registrarCompra(estado, entrada, ids);
  const compra = mercado.comprasMercado[mercado.comprasMercado.length - 1];
  const despesa: Transacao = { ...montarDespesaDaCompra(compra, opcoes), id: ids.novoId(), criadoEm: ids.agora };
  return { ...mercado, transacoes: [...estado.transacoes, despesa] };
}

export function substituirCompraComDespesa(
  estado: EstadoCompraDespesa,
  compraId: string,
  entrada: EntradaCompraMercado,
  novoId: () => string
): EstadoCompraDespesa {
  const mercado = substituirCompra(estado, compraId, entrada, novoId);
  const compra = mercado.comprasMercado.find((c) => c.id === compraId);
  const transacoes = compra
    ? estado.transacoes.map((t) => (t.compraMercadoId === compraId ? sincronizarDespesa(t, compra) : t))
    : estado.transacoes;
  return { ...mercado, transacoes };
}

export function removerCompraComDespesa(estado: EstadoCompraDespesa, compraId: string): EstadoCompraDespesa {
  return {
    ...removerCompra(estado, compraId),
    transacoes: estado.transacoes.filter((t) => t.compraMercadoId !== compraId),
  };
}

/** Apaga a despesa; com `excluirCompra`, apaga também a compra ligada a ela. */
export function removerDespesaDaCompra(estado: EstadoCompraDespesa, transacaoId: string, excluirCompra: boolean): EstadoCompraDespesa {
  const alvo = estado.transacoes.find((t) => t.id === transacaoId);
  const transacoes = estado.transacoes.filter((t) => t.id !== transacaoId);
  if (!excluirCompra || !alvo?.compraMercadoId) return { produtosMercado: estado.produtosMercado, comprasMercado: estado.comprasMercado, transacoes };
  return { ...removerCompra(estado, alvo.compraMercadoId), transacoes };
}

/** A compra acompanha a data da despesa ligada; devolve a mesma lista quando nada muda. */
export function alinharDatasDasCompras(transacoes: Transacao[], compras: CompraMercado[]): CompraMercado[] {
  const dataPorCompra = new Map(
    transacoes.flatMap((t): [string, string][] => (t.compraMercadoId ? [[t.compraMercadoId, t.data]] : []))
  );
  let mudou = false;
  const alinhadas = compras.map((c) => {
    const data = dataPorCompra.get(c.id);
    if (!data || data === c.data) return c;
    mudou = true;
    return { ...c, data };
  });
  return mudou ? alinhadas : compras;
}

export function categoriasDeDespesa(categorias: Categoria[]): Categoria[] {
  return categorias.filter((c) => (c.tipo === "despesa" || c.tipo === "ambos") && !SUBTIPO_IDS.includes(c.id));
}

/** Conta mais recente, categoria Alimentação (ou a primeira de despesa) e Confirmada ligada. */
export function opcoesPadraoDespesa(dados: Pick<DadosApp, "transacoes" | "contas" | "categorias">): OpcoesDespesaCompra {
  const categorias = categoriasDeDespesa(dados.categorias);
  const categoria = categorias.find((c) => c.id === CATEGORIA_ALIMENTACAO) ?? categorias[0];
  return {
    contaId: contaPadrao(dados.transacoes, dados.contas),
    cartaoId: null,
    categoriaId: categoria?.id ?? "",
    confirmada: true,
  };
}

/** Conta da transação mais recente que ainda existe; senão a primeira conta. */
export function contaPadrao(transacoes: Transacao[], contas: Conta[]): string {
  const existentes = new Set(contas.map((c) => c.id));
  const ultima = [...transacoes]
    .filter((t) => existentes.has(t.contaId))
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))[0];
  return ultima?.contaId ?? contas[0]?.id ?? "";
}
