import type { CompraMercado, ProdutoMercado } from "@/types";
import { ROTULO_SEM_DEPARTAMENTO, rotuloDepartamento } from "@/lib/departamentos-mercado";
import { calcularSubtotalItem, calcularTotalCompra } from "@/lib/mercado-precos";
import { diasNoMes, doMes, type Periodo } from "@/lib/periodo";

export interface GastoDia {
  dia: number;
  valor: number;
}

export interface GastoDepartamento {
  departamentoId: string | null;
  rotulo: string;
  valor: number;
  percentual: number;
}

/** Total das compras de cada dia do mês (itens + taxas − descontos); dias sem compra valem 0. */
export function gastoPorDia(compras: CompraMercado[], p: Periodo): GastoDia[] {
  const dias: GastoDia[] = Array.from({ length: diasNoMes(p) }, (_, i) => ({ dia: i + 1, valor: 0 }));
  for (const c of compras) {
    if (!doMes(c.data, p)) continue;
    dias[Number(c.data.slice(8, 10)) - 1].valor += calcularTotalCompra(c);
  }
  return dias;
}

/** Soma dos itens por departamento do produto no mês; taxas e descontos ficam de fora. */
export function gastoPorDepartamento(compras: CompraMercado[], produtos: ProdutoMercado[], p: Periodo): GastoDepartamento[] {
  const departamentoDe = new Map(produtos.map((x) => [x.id, x.departamentoId ?? null]));
  const soma = new Map<string | null, number>();
  for (const c of compras) {
    if (!doMes(c.data, p)) continue;
    for (const item of c.itens) {
      const chave = departamentoDe.get(item.produtoId) ?? null;
      soma.set(chave, (soma.get(chave) ?? 0) + calcularSubtotalItem(item));
    }
  }
  const total = [...soma.values()].reduce((a, b) => a + b, 0);
  if (total <= 0) return [];
  return [...soma]
    .map(([departamentoId, valor]) => ({
      departamentoId,
      rotulo: departamentoId ? rotuloDepartamento(departamentoId) : ROTULO_SEM_DEPARTAMENTO,
      valor,
      percentual: (valor / total) * 100,
    }))
    .sort((a, b) => b.valor - a.valor);
}

export interface ResumoMercadoMes {
  gasto: number;
  compras: number;
  maisComprado: string | null;
}

/** "Mais comprado" é o Produto presente no maior número de Compras do mês, não o de maior quantidade. */
export function resumoMercadoDoMes(compras: CompraMercado[], produtos: ProdutoMercado[], p: Periodo): ResumoMercadoMes {
  const doPeriodo = compras.filter((c) => doMes(c.data, p));
  const presencas = new Map<string, number>();
  for (const c of doPeriodo) {
    for (const produtoId of new Set(c.itens.map((i) => i.produtoId))) {
      presencas.set(produtoId, (presencas.get(produtoId) ?? 0) + 1);
    }
  }
  const [topoId] = [...presencas].sort((a, b) => b[1] - a[1])[0] ?? [];
  return {
    gasto: doPeriodo.reduce((soma, c) => soma + calcularTotalCompra(c), 0),
    compras: doPeriodo.length,
    maisComprado: topoId ? (produtos.find((x) => x.id === topoId)?.nome ?? null) : null,
  };
}
