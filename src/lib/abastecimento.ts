export interface DadosAbastecimento {
  valor: number;
  litros: number;
  precoPorLitro: number;
}

function positivo(n: number | undefined): n is number {
  return n !== undefined && Number.isFinite(n) && n > 0;
}

function arredondar(n: number, casas: number): number {
  const fator = 10 ** casas;
  return Math.round(n * fator) / fator;
}

/** Completa o terceiro dado a partir de dois; com os três, o valor pago prevalece. */
export function deduzirAbastecimento(e: Partial<DadosAbastecimento>): DadosAbastecimento | null {
  const { valor, litros, precoPorLitro } = e;
  if (positivo(valor) && positivo(litros)) {
    return { valor, litros, precoPorLitro: arredondar(valor / litros, 3) };
  }
  if (positivo(valor) && positivo(precoPorLitro)) {
    return { valor, litros: arredondar(valor / precoPorLitro, 2), precoPorLitro };
  }
  if (positivo(litros) && positivo(precoPorLitro)) {
    return { valor: arredondar(litros * precoPorLitro, 2), litros, precoPorLitro };
  }
  return null;
}
