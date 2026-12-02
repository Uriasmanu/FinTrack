import type { UnidadeMedida } from "@/types";
import { dimensaoDaUnidade, fatorParaBase } from "@/lib/mercado-precos";

export interface VendaPorPeso {
  peso: number;
  precoPorBase: number;
  total: number;
}

export function podeVenderPorPeso(unidade: UnidadeMedida): boolean {
  return dimensaoDaUnidade(unidade) !== "contagem";
}

function positivo(n: number | undefined): n is number {
  return n !== undefined && Number.isFinite(n) && n > 0;
}

function arredondar(n: number, casas: number): number {
  const fator = 10 ** casas;
  return Math.round(n * fator) / fator;
}

/** Peso na unidade da embalagem e preço por kg (ou L); com os três, o total pago prevalece. */
export function deduzirPorPeso(e: Partial<VendaPorPeso>, unidade: UnidadeMedida): VendaPorPeso | null {
  const f = fatorParaBase(unidade);
  const { peso, precoPorBase, total } = e;
  if (positivo(peso) && positivo(total)) {
    return { peso, total, precoPorBase: arredondar(total / (peso * f), 2) };
  }
  if (positivo(peso) && positivo(precoPorBase)) {
    return { peso, precoPorBase, total: arredondar(peso * f * precoPorBase, 2) };
  }
  if (positivo(total) && positivo(precoPorBase)) {
    return { peso: arredondar(total / precoPorBase / f, 3), precoPorBase, total };
  }
  return null;
}
