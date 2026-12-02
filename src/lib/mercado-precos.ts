import type { CompraMercado, ItemMercado, UnidadeMedida } from "@/types";

export type Dimensao = "contagem" | "massa" | "volume";

const DIMENSAO_POR_UNIDADE: Record<UnidadeMedida, Dimensao> = {
  un: "contagem",
  g: "massa",
  kg: "massa",
  ml: "volume",
  L: "volume",
};

const FATOR_PARA_BASE: Record<UnidadeMedida, number> = {
  un: 1,
  g: 0.001,
  kg: 1,
  ml: 0.001,
  L: 1,
};

const UNIDADE_BASE: Record<Dimensao, UnidadeMedida> = {
  contagem: "un",
  massa: "kg",
  volume: "L",
};

export function dimensaoDaUnidade(unidade: UnidadeMedida): Dimensao {
  return DIMENSAO_POR_UNIDADE[unidade];
}

export function fatorParaBase(unidade: UnidadeMedida): number {
  return FATOR_PARA_BASE[unidade];
}

export function unidadeBaseDaDimensao(dimensao: Dimensao): UnidadeMedida {
  return UNIDADE_BASE[dimensao];
}

export function quantidadeNaBase(item: Pick<ItemMercado, "embalagem" | "quantidade">): number {
  return item.embalagem.valor * FATOR_PARA_BASE[item.embalagem.unidade] * item.quantidade;
}

export function calcularSubtotalItem(item: Pick<ItemMercado, "quantidade" | "precoPorEmbalagem">): number {
  return item.quantidade * item.precoPorEmbalagem;
}

export function calcularPrecoPorUnidadeBase(
  item: Pick<ItemMercado, "embalagem" | "precoPorEmbalagem">
): number | null {
  const base = quantidadeNaBase({ embalagem: item.embalagem, quantidade: 1 });
  if (!(base > 0)) return null;
  return item.precoPorEmbalagem / base;
}

export function calcularTotalCompra(compra: Pick<CompraMercado, "itens" | "taxas" | "descontos">): number {
  const itens = compra.itens.reduce((soma, i) => soma + calcularSubtotalItem(i), 0);
  const taxas = compra.taxas.reduce((soma, t) => soma + t.valor, 0);
  const descontos = compra.descontos.reduce((soma, d) => soma + d.valor, 0);
  return itens + taxas - descontos;
}
