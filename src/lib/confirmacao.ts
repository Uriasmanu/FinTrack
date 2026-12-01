import type { Transacao } from "@/types";
import { ehDespesaDeCombustivel } from "@/lib/carro";
import { dataExiste } from "@/lib/datas";

export type EntradaConfirmacao = { valor: number; data: string; litros?: number; kmRodados?: number };

export function entradaConfirmacaoValida(e: Pick<EntradaConfirmacao, "valor" | "data">): boolean {
  return Number.isFinite(e.valor) && e.valor > 0 && dataExiste(e.data);
}

/** Campos a gravar ao confirmar uma Transação; litros e km só entram em Despesa de Combustível. */
export function montarConfirmacao(t: Transacao, e: EntradaConfirmacao): Partial<Transacao> {
  const combustivel = ehDespesaDeCombustivel(t);
  return {
    confirmada: true,
    valor: e.valor,
    data: e.data,
    ...(combustivel && e.litros && e.litros > 0 ? { litros: e.litros } : {}),
    ...(combustivel && e.kmRodados && e.kmRodados > 0 ? { kmRodados: e.kmRodados } : {}),
  };
}
