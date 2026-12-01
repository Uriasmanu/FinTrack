import type { CompraMercado } from "@/types";
import { adicionarDias, diasEntre } from "@/lib/datas-serie";

export const FRACAO_AVISO_REPOSICAO = 0.1;

export interface CicloProduto {
  inicio: string;
  fim: string;
  comprado: number;
  sobraInicial: number;
  sobraFinal: number;
  dias: number;
  consumido: number;
  consumoPorDia: number;
  duracaoDias: number;
}

export interface EstoqueEstimado {
  consumoPorDia: number;
  estoqueAtual: number;
  diasRestantes: number;
  duracaoDias: number;
}

interface PontoCompra {
  data: string;
  comprado: number;
  sobra: number;
}

/** Uma entrada por compra que tem o Produto; a Sobra é a do primeiro item que a informou. */
function pontosDoProduto(compras: CompraMercado[], produtoId: string): PontoCompra[] {
  return [...compras]
    .sort((a, b) => a.data.localeCompare(b.data) || a.criadoEm.localeCompare(b.criadoEm))
    .flatMap((c) => {
      const itens = c.itens.filter((i) => i.produtoId === produtoId);
      if (itens.length === 0) return [];
      return [
        {
          data: c.data,
          comprado: itens.reduce((soma, i) => soma + i.quantidade, 0),
          sobra: itens.find((i) => i.sobra !== undefined)?.sobra ?? 0,
        },
      ];
    });
}

/** Ciclos entre compras consecutivas do Produto; descarta os de zero dia ou sem consumo. */
export function ciclosDoProduto(compras: CompraMercado[], produtoId: string): CicloProduto[] {
  const pontos = pontosDoProduto(compras, produtoId);
  const ciclos: CicloProduto[] = [];
  for (let i = 0; i + 1 < pontos.length; i++) {
    const a = pontos[i];
    const b = pontos[i + 1];
    const dias = diasEntre(a.data, b.data);
    const total = a.sobra + a.comprado;
    const consumido = total - b.sobra;
    if (dias <= 0 || consumido <= 0) continue;
    const consumoPorDia = consumido / dias;
    ciclos.push({
      inicio: a.data,
      fim: b.data,
      comprado: a.comprado,
      sobraInicial: a.sobra,
      sobraFinal: b.sobra,
      dias,
      consumido,
      consumoPorDia,
      duracaoDias: total / consumoPorDia,
    });
  }
  return ciclos;
}

/** Quantidade para o próximo ciclo: o que foi consumido menos o que já há em casa. */
export function sugerirQuantidade(ciclo: CicloProduto, sobraAtual: number): number {
  return Math.max(0, Math.ceil(ciclo.consumido - sobraAtual));
}

/** Estima o que resta usando o consumo do último ciclo; null sem ciclo completo. */
export function estoqueEstimado(compras: CompraMercado[], produtoId: string, hoje: string): EstoqueEstimado | null {
  const ciclo = ciclosDoProduto(compras, produtoId).at(-1);
  const ultima = pontosDoProduto(compras, produtoId).at(-1);
  if (!ciclo || !ultima) return null;
  const inicial = ultima.sobra + ultima.comprado;
  const diasDesde = Math.max(0, diasEntre(ultima.data, hoje));
  const estoqueAtual = Math.max(0, inicial - ciclo.consumoPorDia * diasDesde);
  return {
    consumoPorDia: ciclo.consumoPorDia,
    estoqueAtual,
    diasRestantes: estoqueAtual / ciclo.consumoPorDia,
    duracaoDias: inicial / ciclo.consumoPorDia,
  };
}

export function devePedirReposicao(e: EstoqueEstimado): boolean {
  return e.diasRestantes <= e.duracaoDias * FRACAO_AVISO_REPOSICAO;
}

/** Dia em que o estoque estimado chega a 10% do ciclo; null sem ciclo completo. */
export function dataDoAvisoReposicao(compras: CompraMercado[], produtoId: string): string | null {
  const ciclo = ciclosDoProduto(compras, produtoId).at(-1);
  const ultima = pontosDoProduto(compras, produtoId).at(-1);
  if (!ciclo || !ultima) return null;
  const duracao = (ultima.sobra + ultima.comprado) / ciclo.consumoPorDia;
  return adicionarDias(ultima.data, Math.ceil(duracao * (1 - FRACAO_AVISO_REPOSICAO)));
}
