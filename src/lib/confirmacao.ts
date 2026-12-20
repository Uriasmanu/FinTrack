import type { Transacao } from "@/types";
import { deduzirAbastecimento } from "@/lib/abastecimento";
import { ehDespesaDeCombustivel } from "@/lib/carro";
import { dataExiste } from "@/lib/datas";

export type EntradaConfirmacao = {
  valor: number;
  data: string;
  litros?: number;
  kmHodometro?: number;
  precoPorLitro?: number;
  foraDaReserva?: boolean;
};

export function entradaConfirmacaoValida(e: Pick<EntradaConfirmacao, "valor" | "data">): boolean {
  return Number.isFinite(e.valor) && e.valor > 0 && dataExiste(e.data);
}

/** Campos a gravar ao confirmar uma Transação; litros e km só entram em Despesa de Combustível. */
export function montarConfirmacao(t: Transacao, e: EntradaConfirmacao): Partial<Transacao> {
  const combustivel = ehDespesaDeCombustivel(t);
  const abastecimento = combustivel
    ? deduzirAbastecimento({ valor: e.valor, litros: e.litros, precoPorLitro: e.precoPorLitro })
    : null;
  return {
    confirmada: true,
    valor: e.valor,
    data: e.data,
    ...(abastecimento ? { litros: abastecimento.litros, precoPorLitro: abastecimento.precoPorLitro } : {}),
    ...(combustivel && e.kmHodometro && e.kmHodometro > 0 ? { kmHodometro: e.kmHodometro } : {}),
    ...(combustivel && e.foraDaReserva !== undefined ? { foraDaReserva: e.foraDaReserva || undefined } : {}),
  };
}
