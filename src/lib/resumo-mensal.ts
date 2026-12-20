import type { Categoria, Transacao } from "@/types";
import { CATEGORIA_GUARDAR, CATEGORIA_TRANSFERENCIA } from "@/lib/categorias-ids";
import { diasNoMes, doMes, ultimoDia, type Periodo } from "@/lib/periodo";

const COR_SEM_CATEGORIA = "#6B7280";

function soma(transacoes: Transacao[]): number {
  return transacoes.reduce((total, t) => total + t.valor, 0);
}

function semTransferencia(t: Transacao): boolean {
  return t.categoriaId !== CATEGORIA_TRANSFERENCIA;
}

export function totaisDoMes(
  transacoes: Transacao[],
  p: Periodo
): { receitas: number; despesas: number; guardado: number } {
  const doPeriodo = transacoes.filter((t) => doMes(t.data, p));
  return {
    receitas: soma(doPeriodo.filter((t) => t.tipo === "receita" && semTransferencia(t))),
    despesas: soma(doPeriodo.filter((t) => t.tipo === "despesa" && semTransferencia(t))),
    guardado: soma(doPeriodo.filter((t) => t.categoriaId === CATEGORIA_GUARDAR)),
  };
}

export function variacaoPercentual(atual: number, anterior: number): number {
  if (anterior === 0) return 0;
  return ((atual - anterior) / anterior) * 100;
}

export function resumoMensal(
  transacoes: Transacao[],
  p: Periodo,
  hoje: string
): {
  receitas: number;
  despesas: number;
  quantidade: number;
  mediaGastoDiario: number;
  maiorTransacao: number;
  percentualEconomia: number;
} {
  const confirmadas = transacoes.filter((t) => t.confirmada && doMes(t.data, p));
  const receitas = soma(confirmadas.filter((t) => t.tipo === "receita" && semTransferencia(t)));
  const despesas = soma(confirmadas.filter((t) => t.tipo === "despesa" && semTransferencia(t)));
  const diasPassados = doMes(hoje, p) ? Number(hoje.slice(8, 10)) : diasNoMes(p);

  return {
    receitas,
    despesas,
    quantidade: confirmadas.length,
    mediaGastoDiario: despesas / diasPassados,
    maiorTransacao: confirmadas.reduce((maior, t) => Math.max(maior, t.valor), 0),
    percentualEconomia: receitas > 0 ? ((receitas - despesas) / receitas) * 100 : 0,
  };
}

export function proximasTransacoes(
  transacoes: Transacao[],
  p: Periodo,
  hoje: string,
  limite = 3
): Transacao[] {
  const mesAtual = doMes(hoje, p);
  return transacoes
    .filter((t) => !t.confirmada && doMes(t.data, p) && (!mesAtual || t.data >= hoje))
    .sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0))
    .slice(0, limite);
}

export function topCategoriasDespesa(
  transacoes: Transacao[],
  categorias: Categoria[],
  p: Periodo,
  limite = 3
): { categoriaId: string; nome: string; cor: string; valor: number; percentual: number }[] {
  const despesas = transacoes.filter(
    (t) => t.tipo === "despesa" && semTransferencia(t) && doMes(t.data, p)
  );
  const total = soma(despesas);
  const porCategoria = new Map<string, number>();
  for (const t of despesas) {
    porCategoria.set(t.categoriaId, (porCategoria.get(t.categoriaId) ?? 0) + t.valor);
  }

  return [...porCategoria.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limite)
    .map(([categoriaId, valor]) => {
      const categoria = categorias.find((c) => c.id === categoriaId);
      return {
        categoriaId,
        nome: categoria?.nome ?? "Sem categoria",
        cor: categoria?.cor ?? COR_SEM_CATEGORIA,
        valor,
        percentual: total > 0 ? (valor / total) * 100 : 0,
      };
    });
}

export type StatusRitmo = "acima" | "no_ritmo" | "abaixo" | "sem_receita";

export type RitmoDoMes = {
  diaAtual: number;
  diasTotais: number;
  fracaoMes: number;
  fracaoGasta: number | null;
  status: StatusRitmo;
};

const TOLERANCIA_RITMO = 0.05;

/** Compara quanto da receita do mês já virou despesa com quanto do mês já passou. */
export function ritmoDoMes(totais: { receitas: number; despesas: number }, p: Periodo, hoje: string): RitmoDoMes {
  const diasTotais = diasNoMes(p);
  const diaAtual = doMes(hoje, p) ? Number(hoje.slice(8, 10)) : ultimoDia(p) < hoje ? diasTotais : 0;
  const fracaoMes = diaAtual / diasTotais;
  const fracaoGasta = totais.receitas > 0 ? totais.despesas / totais.receitas : null;

  let status: StatusRitmo = "sem_receita";
  if (fracaoGasta !== null) {
    if (fracaoGasta > fracaoMes + TOLERANCIA_RITMO) status = "acima";
    else if (fracaoGasta < fracaoMes - TOLERANCIA_RITMO) status = "abaixo";
    else status = "no_ritmo";
  }
  return { diaAtual, diasTotais, fracaoMes, fracaoGasta, status };
}
