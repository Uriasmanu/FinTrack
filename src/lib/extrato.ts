import type { Categoria, Conta, DadosApp, Transacao } from "@/types";

export type FiltrosTransacao = {
  busca: string;
  tipo: "todos" | "receita" | "despesa";
  categoriaId: string;
  contaId: string;
  dataInicio: string;
  dataFim: string;
};

export type DiaExtrato = {
  data: string;
  saldoInicio: number;
  saldoFim: number;
  saldoConfirmadoFim: number;
  temPendente: boolean;
  itens: { transacao: Transacao; saldoAcumulado: number }[];
};

export type Extrato = {
  dias: DiaExtrato[];
  saldoFinal: number;
  saldoConfirmadoFinal: number;
  total: number;
};

function efeito(t: Transacao): number {
  return t.tipo === "receita" ? t.valor : -t.valor;
}

function passaNoFiltro(t: Transacao, f: FiltrosTransacao): boolean {
  if (f.busca && !t.descricao.toLowerCase().includes(f.busca.toLowerCase())) return false;
  if (f.tipo !== "todos" && t.tipo !== f.tipo) return false;
  if (f.categoriaId !== "todas" && t.categoriaId !== f.categoriaId) return false;
  if (f.contaId !== "todas" && t.contaId !== f.contaId) return false;
  return t.data >= f.dataInicio && t.data <= f.dataFim;
}

/** Só contas correntes movem o saldo, e compra no cartão não move; busca, tipo e categoria filtram a lista, não o saldo inicial. */
export function montarExtrato(
  dados: Pick<DadosApp, "contas" | "transacoes">,
  filtros: FiltrosTransacao
): Extrato {
  const correntes = dados.contas.filter(
    (c) => c.tipo === "corrente" && (filtros.contaId === "todas" || c.id === filtros.contaId)
  );
  const idsCorrentes = new Set(correntes.map((c) => c.id));

  const saldoInicialContas = correntes
    .filter((c) => !(c.dataCriacao && c.dataCriacao.slice(0, 10) > filtros.dataInicio))
    .reduce((acc, c) => acc + (c.saldoInicial ?? 0), 0);

  const anteriores = dados.transacoes.filter(
    (t) => idsCorrentes.has(t.contaId) && !t.cartaoId && t.data < filtros.dataInicio
  );
  let acumulado = saldoInicialContas + anteriores.reduce((acc, t) => acc + efeito(t), 0);
  let confirmado =
    saldoInicialContas +
    anteriores.filter((t) => t.confirmada).reduce((acc, t) => acc + efeito(t), 0);

  const lista = dados.transacoes
    .filter((t) => passaNoFiltro(t, filtros))
    .sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));

  const dias: DiaExtrato[] = [];
  for (const transacao of lista) {
    let dia = dias[dias.length - 1];
    if (!dia || dia.data !== transacao.data) {
      dia = {
        data: transacao.data,
        saldoInicio: acumulado,
        saldoFim: acumulado,
        saldoConfirmadoFim: confirmado,
        temPendente: false,
        itens: [],
      };
      dias.push(dia);
    }
    if (idsCorrentes.has(transacao.contaId) && !transacao.cartaoId) {
      acumulado += efeito(transacao);
      if (transacao.confirmada) confirmado += efeito(transacao);
    }
    dia.itens.push({ transacao, saldoAcumulado: acumulado });
    dia.saldoFim = acumulado;
    dia.saldoConfirmadoFim = confirmado;
    if (!transacao.confirmada) dia.temPendente = true;
  }

  return { dias, saldoFinal: acumulado, saldoConfirmadoFinal: confirmado, total: lista.length };
}

export function filtrosValidos(
  filtros: FiltrosTransacao,
  contas: Conta[],
  categorias: Categoria[]
): FiltrosTransacao {
  const contaExiste = filtros.contaId === "todas" || contas.some((c) => c.id === filtros.contaId);
  const categoriaExiste =
    filtros.categoriaId === "todas" || categorias.some((c) => c.id === filtros.categoriaId);
  return {
    ...filtros,
    contaId: contaExiste ? filtros.contaId : "todas",
    categoriaId: categoriaExiste ? filtros.categoriaId : "todas",
  };
}

export type GrupoCategoria = { categoriaId: string; total: number; transacoes: Transacao[] };

/** Total com sinal (receita soma, despesa subtrai); grupos com maior movimento primeiro. */
export function agruparPorCategoria(transacoes: Transacao[]): GrupoCategoria[] {
  const grupos = new Map<string, GrupoCategoria>();
  for (const t of transacoes) {
    const grupo = grupos.get(t.categoriaId) ?? { categoriaId: t.categoriaId, total: 0, transacoes: [] };
    grupo.total += efeito(t);
    grupo.transacoes.push(t);
    grupos.set(t.categoriaId, grupo);
  }
  return [...grupos.values()]
    .map((g) => ({ ...g, transacoes: [...g.transacoes].sort((a, b) => a.data.localeCompare(b.data)) }))
    .sort((a, b) => Math.abs(b.total) - Math.abs(a.total));
}
