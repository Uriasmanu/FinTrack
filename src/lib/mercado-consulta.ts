import type { CompraMercado, Embalagem, OrigemCompra, ProdutoMercado, UnidadeMedida } from "@/types";
import { chaveNome, normalizarTexto } from "@/lib/mercado-produtos";
import {
  dimensaoDaUnidade,
  quantidadeNaBase,
  unidadeBaseDaDimensao,
  calcularSubtotalItem,
  type Dimensao,
} from "@/lib/mercado-precos";

export const LIMITE_ESTAVEL_PERCENTUAL = 1;

export type FiltroOrigem = OrigemCompra | "todas";

export interface PontoPreco {
  compraId: string;
  data: string;
  origem: OrigemCompra;
  dimensao: Dimensao;
  precoPorUnidadeBase: number;
  /** Soma da quantidade comprada nessa compra, na unidade base da dimensão. */
  quantidadeBase: number;
  /** Total pago pelos itens que formam o ponto. */
  valorPago: number;
  /** Linhas que formaram o ponto; mais de uma quando o Produto aparece 2x na mesma Compra. */
  itensOrigem: { embalagem: Embalagem; quantidade: number }[];
}

export type VariacaoPreco =
  | { tipo: "primeira" }
  | {
      tipo: "subiu" | "desceu" | "estavel";
      atual: number;
      anterior: number;
      diferenca: number;
      percentual: number;
      dataAnterior: string;
    };

export interface ResumoProduto {
  produto: ProdutoMercado;
  unidadeBase: UnidadeMedida;
  ultimo: PontoPreco;
  variacao: VariacaoPreco;
  menor: number;
  maior: number;
  pontos: PontoPreco[];
  historico: PontoPreco[];
}

export interface ResumoNome {
  chave: string;
  nome: string;
  marcas: ResumoProduto[];
  maisBarata: ResumoProduto | null;
  ultimaData: string;
}

export function pontosDoProduto(produtoId: string, compras: CompraMercado[]): PontoPreco[] {
  const ordenadas = [...compras].sort((a, b) => a.data.localeCompare(b.data) || a.criadoEm.localeCompare(b.criadoEm));
  const pontos: PontoPreco[] = [];

  for (const compra of ordenadas) {
    const porDimensao = new Map<
      Dimensao,
      { valor: number; base: number; itens: { embalagem: Embalagem; quantidade: number }[] }
    >();
    for (const item of compra.itens) {
      if (item.produtoId !== produtoId || !(item.precoPorEmbalagem > 0)) continue;
      const dimensao = dimensaoDaUnidade(item.embalagem.unidade);
      const acumulado = porDimensao.get(dimensao) ?? { valor: 0, base: 0, itens: [] };
      acumulado.valor += calcularSubtotalItem(item);
      acumulado.base += quantidadeNaBase(item);
      acumulado.itens.push({ embalagem: item.embalagem, quantidade: item.quantidade });
      porDimensao.set(dimensao, acumulado);
    }
    for (const [dimensao, { valor, base, itens }] of porDimensao) {
      if (!(base > 0) || !(valor > 0)) continue;
      pontos.push({
        compraId: compra.id,
        data: compra.data,
        origem: compra.origem,
        dimensao,
        precoPorUnidadeBase: valor / base,
        quantidadeBase: base,
        valorPago: valor,
        itensOrigem: itens,
      });
    }
  }
  return pontos;
}

/** Compara o último ponto com o anterior da mesma origem e dimensão. */
export function calcularVariacao(pontos: PontoPreco[]): VariacaoPreco {
  const ultimo = pontos[pontos.length - 1];
  if (!ultimo) return { tipo: "primeira" };
  const anterior = [...pontos.slice(0, -1)]
    .reverse()
    .find((p) => p.origem === ultimo.origem && p.dimensao === ultimo.dimensao);
  if (!anterior) return { tipo: "primeira" };

  const diferenca = ultimo.precoPorUnidadeBase - anterior.precoPorUnidadeBase;
  const percentual = (diferenca / anterior.precoPorUnidadeBase) * 100;
  const tipo = Math.abs(percentual) < LIMITE_ESTAVEL_PERCENTUAL ? "estavel" : diferenca > 0 ? "subiu" : "desceu";
  return {
    tipo,
    atual: ultimo.precoPorUnidadeBase,
    anterior: anterior.precoPorUnidadeBase,
    diferenca,
    percentual,
    dataAnterior: anterior.data,
  };
}

export function resumirProduto(
  produto: ProdutoMercado,
  compras: CompraMercado[],
  filtro: FiltroOrigem
): ResumoProduto | null {
  const filtrados = pontosDoProduto(produto.id, compras).filter((p) => filtro === "todas" || p.origem === filtro);
  const ultimo = filtrados[filtrados.length - 1];
  if (!ultimo) return null;

  const mesmaDimensao = filtrados.filter((p) => p.dimensao === ultimo.dimensao);
  const precos = mesmaDimensao.map((p) => p.precoPorUnidadeBase);
  return {
    produto,
    unidadeBase: unidadeBaseDaDimensao(ultimo.dimensao),
    ultimo,
    variacao: calcularVariacao(filtrados),
    menor: Math.min(...precos),
    maior: Math.max(...precos),
    pontos: mesmaDimensao,
    historico: filtrados,
  };
}

export function consultarPrecos(
  produtos: ProdutoMercado[],
  compras: CompraMercado[],
  filtro: FiltroOrigem,
  busca: string
): ResumoNome[] {
  const termo = normalizarTexto(busca);
  const grupos = new Map<string, ResumoProduto[]>();

  for (const produto of produtos) {
    const chave = chaveNome(produto.nome);
    if (termo && !chave.includes(termo)) continue;
    const resumo = resumirProduto(produto, compras, filtro);
    if (!resumo) continue;
    grupos.set(chave, [...(grupos.get(chave) ?? []), resumo]);
  }

  const resultado: ResumoNome[] = [];
  for (const [chave, marcas] of grupos) {
    const maisRecente = marcas.reduce((a, b) => (b.ultimo.data >= a.ultimo.data ? b : a));
    const comparaveis = marcas.filter(
      (m) => m.ultimo.dimensao === maisRecente.ultimo.dimensao && m.ultimo.origem === maisRecente.ultimo.origem
    );
    const maisBarata =
      comparaveis.length >= 2
        ? comparaveis.reduce((a, b) => (b.ultimo.precoPorUnidadeBase < a.ultimo.precoPorUnidadeBase ? b : a))
        : null;
    resultado.push({
      chave,
      nome: maisRecente.produto.nome,
      marcas,
      maisBarata,
      ultimaData: maisRecente.ultimo.data,
    });
  }
  return resultado.sort((a, b) => b.ultimaData.localeCompare(a.ultimaData) || a.nome.localeCompare(b.nome, "pt-BR"));
}

export function ultimoPorOrigem(produtoId: string, compras: CompraMercado[]): Partial<Record<OrigemCompra, PontoPreco>> {
  const resultado: Partial<Record<OrigemCompra, PontoPreco>> = {};
  for (const ponto of pontosDoProduto(produtoId, compras)) resultado[ponto.origem] = ponto;
  return resultado;
}
