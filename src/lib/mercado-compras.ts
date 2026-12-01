import type { CompraMercado, DadosApp, EntradaCompraMercado, ProdutoMercado } from "@/types";
import { removerProdutosSemCompra, resolverProdutos } from "@/lib/mercado-produtos";

export type EstadoMercado = Pick<DadosApp, "produtosMercado" | "comprasMercado">;

function montarCompra(
  estado: EstadoMercado,
  entrada: EntradaCompraMercado,
  novoId: () => string
): { produtosMercado: ProdutoMercado[]; itens: CompraMercado["itens"] } {
  const { produtos, itens } = resolverProdutos(estado.produtosMercado, entrada.linhas, novoId);
  return { produtosMercado: produtos, itens };
}

export function registrarCompra(
  estado: EstadoMercado,
  entrada: EntradaCompraMercado,
  ids: { novoId: () => string; agora: string }
): EstadoMercado {
  const { produtosMercado, itens } = montarCompra(estado, entrada, ids.novoId);
  const compra: CompraMercado = {
    id: ids.novoId(),
    data: entrada.data,
    origem: entrada.origem,
    itens,
    taxas: entrada.taxas,
    descontos: entrada.descontos,
    observacoes: entrada.observacoes,
    criadoEm: ids.agora,
  };
  return { produtosMercado, comprasMercado: [...estado.comprasMercado, compra] };
}

export function substituirCompra(
  estado: EstadoMercado,
  compraId: string,
  entrada: EntradaCompraMercado,
  novoId: () => string
): EstadoMercado {
  const { produtosMercado, itens } = montarCompra(estado, entrada, novoId);
  const comprasMercado = estado.comprasMercado.map((c) =>
    c.id === compraId
      ? {
          ...c,
          data: entrada.data,
          origem: entrada.origem,
          itens,
          taxas: entrada.taxas,
          descontos: entrada.descontos,
          observacoes: entrada.observacoes,
        }
      : c
  );
  return { produtosMercado: removerProdutosSemCompra(produtosMercado, comprasMercado), comprasMercado };
}

export function removerCompra(estado: EstadoMercado, compraId: string): EstadoMercado {
  const comprasMercado = estado.comprasMercado.filter((c) => c.id !== compraId);
  return { produtosMercado: removerProdutosSemCompra(estado.produtosMercado, comprasMercado), comprasMercado };
}

export function compraParaEntrada(compra: CompraMercado, produtos: ProdutoMercado[]): EntradaCompraMercado {
  const porId = new Map(produtos.map((p) => [p.id, p]));
  return {
    data: compra.data,
    origem: compra.origem,
    linhas: compra.itens.flatMap((i) => {
      const produto = porId.get(i.produtoId);
      if (!produto) return [];
      return [
        {
          nome: produto.nome,
          marca: produto.marca,
          embalagem: i.embalagem,
          quantidade: i.quantidade,
          precoPorEmbalagem: i.precoPorEmbalagem,
          ...(i.sobra ? { sobra: i.sobra } : {}),
        },
      ];
    }),
    taxas: compra.taxas,
    descontos: compra.descontos,
    observacoes: compra.observacoes,
  };
}
