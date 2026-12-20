import type { CompraMercado, OrigemCompra, ProdutoMercado, UnidadeMedida } from "@/types";
import { parseValorMoeda } from "@/lib/calculos";
import { calcularVariacao, pontosDoProduto, type VariacaoPreco } from "@/lib/mercado-consulta";
import { podeVenderPorPeso } from "@/lib/mercado-peso";
import { calcularPrecoPorUnidadeBase, dimensaoDaUnidade, unidadeBaseDaDimensao } from "@/lib/mercado-precos";
import { chaveProduto } from "@/lib/mercado-produtos";
import { resolverLinhaPorPeso, type LinhaRascunho } from "@/lib/mercado-rascunho";

export interface ResumoLinha {
  porPeso: boolean;
  /** Total da linha; null enquanto faltar dado para calcular. */
  subtotal: number | null;
  precoBase: number | null;
  unidadeBase: UnidadeMedida;
  variacao: VariacaoPreco | null;
  deduzido: ReturnType<typeof resolverLinhaPorPeso>;
  produtoExistente: ProdutoMercado | undefined;
}

export function resumirLinha(
  linha: LinhaRascunho,
  produtos: ProdutoMercado[],
  compras: CompraMercado[],
  origem: OrigemCompra
): ResumoLinha {
  const porPeso = linha.porPeso === true && podeVenderPorPeso(linha.unidade);
  const deduzido = porPeso ? resolverLinhaPorPeso(linha) : null;
  const valor = deduzido ? deduzido.peso : parseValorMoeda(linha.embalagemValor);
  const preco = deduzido ? deduzido.total : parseValorMoeda(linha.preco);
  const quantidade = parseValorMoeda(linha.quantidade);
  const dimensao = dimensaoDaUnidade(linha.unidade);
  const precoBase =
    valor > 0 && preco > 0
      ? calcularPrecoPorUnidadeBase({
          embalagem: { valor, unidade: linha.unidade },
          precoPorEmbalagem: preco
        })
      : null;
  const produtoExistente = produtos.find(
    (p) => chaveProduto(p.nome, p.marca) === chaveProduto(linha.nome, linha.marca)
  );
  const variacao =
    precoBase && produtoExistente
      ? calcularVariacao([
          ...pontosDoProduto(produtoExistente.id, compras),
          {
            compraId: "atual",
            data: "9999-12-31",
            origem,
            dimensao,
            precoPorUnidadeBase: precoBase,
            quantidadeBase: 0,
            valorPago: 0,
            itensOrigem: []
          }
        ])
      : null;
  const subtotal = porPeso
    ? (deduzido?.total ?? null)
    : valor > 0 && quantidade > 0 && preco > 0
      ? quantidade * preco
      : null;
  return {
    porPeso,
    subtotal,
    precoBase,
    unidadeBase: unidadeBaseDaDimensao(dimensao),
    variacao,
    deduzido,
    produtoExistente
  };
}

export interface EstimativaRodada {
  total: number;
  itens: number;
  semHistorico: number;
}

/** Soma os subtotais conhecidos (último preço pré-preenchido); itens sem preço entram só na contagem. */
export function estimarRodada(
  linhas: LinhaRascunho[],
  produtos: ProdutoMercado[],
  compras: CompraMercado[],
  origem: OrigemCompra
): EstimativaRodada {
  let total = 0;
  let semHistorico = 0;
  for (const l of linhas) {
    const { subtotal } = resumirLinha(l, produtos, compras, origem);
    if (subtotal === null) semHistorico++;
    else total += subtotal;
  }
  return { total, itens: linhas.length, semHistorico };
}
