import type { OrigemCompra, ProdutoMercado, UnidadeMedida } from "@/types";
import { formatarMoeda } from "@/lib/calculos";
import type { PontoPreco, VariacaoPreco } from "@/lib/mercado-consulta";
import { unidadeBaseDaDimensao } from "@/lib/mercado-precos";

export const ROTULO_ORIGEM_COMPRA: Record<OrigemCompra, string> = {
  ifood: "iFood",
  presencial: "Presencial",
  outra: "Outra",
};

export function textoPrecoBase(valor: number, unidadeBase: UnidadeMedida): string {
  return `${formatarMoeda(valor)}/${unidadeBase}`;
}

function numeroArredondado(valor: number, casas: number): string {
  const fator = 10 ** casas;
  return String(Math.round(valor * fator) / fator).replace(".", ",");
}

/** Quantidade comprada num Ponto de Preço: "2,114 kg" por peso, "3 × 200 g" por unidade. */
export function textoQuantidadeComprada(
  produto: Pick<ProdutoMercado, "vendidoPorPeso">,
  ponto: Pick<PontoPreco, "dimensao" | "quantidadeBase" | "itensOrigem">
): string {
  const unidadeBase = unidadeBaseDaDimensao(ponto.dimensao);
  if (!produto.vendidoPorPeso && ponto.itensOrigem.length === 1) {
    const { embalagem, quantidade } = ponto.itensOrigem[0];
    const valor = String(embalagem.valor).replace(".", ",");
    return quantidade === 1 ? `${valor} ${embalagem.unidade}` : `${quantidade} × ${valor} ${embalagem.unidade}`;
  }
  const casas = unidadeBase === "un" ? 0 : 3;
  return `${numeroArredondado(ponto.quantidadeBase, casas)} ${unidadeBase}`;
}

export function textoVariacao(v: VariacaoPreco): string {
  if (v.tipo === "primeira") return "primeira compra";
  if (v.tipo === "estavel") return "= estável";
  const percentual = Math.abs(v.percentual).toFixed(1).replace(".", ",");
  return `${v.tipo === "subiu" ? "▲" : "▼"} ${percentual}%`;
}

export function classeVariacao(v: VariacaoPreco): string {
  if (v.tipo === "subiu") return "text-despesa";
  if (v.tipo === "desceu") return "text-receita";
  return "text-suave";
}
