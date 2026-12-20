import { describe, it, expect } from "vitest";
import { gastoPorDepartamento, gastoPorDia, resumoMercadoDoMes } from "@/lib/mercado-graficos";
import type { CompraMercado, ProdutoMercado } from "@/types";

const NOV = { mes: 10, ano: 2026 };

const produtos: ProdutoMercado[] = [
  { id: "sabao", nome: "Sabão", departamentoId: "limpeza" },
  { id: "bala", nome: "Bala", departamentoId: "doces-besteiras" },
  { id: "avulso", nome: "Avulso" },
];

function compra(id: string, data: string, itens: [string, number, number][], extras: Partial<CompraMercado> = {}): CompraMercado {
  return {
    id,
    data,
    origem: "presencial",
    itens: itens.map(([produtoId, quantidade, precoPorEmbalagem], i) => ({
      id: `${id}-${i}`,
      produtoId,
      embalagem: { valor: 1, unidade: "un" },
      quantidade,
      precoPorEmbalagem,
    })),
    taxas: [],
    descontos: [],
    criadoEm: "",
    ...extras,
  };
}

describe("gastoPorDia", () => {
  it("devolve todos os dias do mês, com zero onde não houve compra", () => {
    const r = gastoPorDia([], NOV);
    expect(r).toHaveLength(30);
    expect(r[0]).toEqual({ dia: 1, valor: 0 });
    expect(r[29]).toEqual({ dia: 30, valor: 0 });
  });
  it("soma compras do mesmo dia e usa o total com taxas e descontos", () => {
    const compras = [
      compra("a", "2026-11-05", [["sabao", 2, 10]], { taxas: [{ descricao: "Entrega", valor: 5 }] }),
      compra("b", "2026-11-05", [["bala", 1, 3]], { descontos: [{ descricao: "Cupom", valor: 1 }] }),
    ];
    expect(gastoPorDia(compras, NOV)[4]).toEqual({ dia: 5, valor: 25 + 2 });
  });
  it("ignora compras de outro mês", () => {
    const r = gastoPorDia([compra("x", "2026-10-31", [["sabao", 1, 50]]), compra("y", "2026-12-01", [["sabao", 1, 50]])], NOV);
    expect(r.every((d) => d.valor === 0)).toBe(true);
  });
  it("respeita meses de 28 e 31 dias", () => {
    expect(gastoPorDia([], { mes: 1, ano: 2026 })).toHaveLength(28);
    expect(gastoPorDia([], { mes: 0, ano: 2026 })).toHaveLength(31);
  });
});

describe("gastoPorDepartamento", () => {
  it("agrupa pelo departamento do produto, ordena por valor e calcula percentual", () => {
    const compras = [compra("a", "2026-11-05", [["sabao", 1, 30], ["bala", 1, 10], ["avulso", 1, 10]])];
    const r = gastoPorDepartamento(compras, produtos, NOV);
    expect(r.map((d) => [d.departamentoId, d.rotulo, d.valor])).toEqual([
      ["limpeza", "Limpeza", 30],
      ["doces-besteiras", "Doces e Besteiras", 10],
      [null, "Sem categoria", 10],
    ]);
    expect(r[0].percentual).toBeCloseTo(60, 2);
    expect(r.reduce((s, d) => s + d.percentual, 0)).toBeCloseTo(100, 2);
  });
  it("não inclui taxas nem descontos no departamento", () => {
    const compras = [compra("a", "2026-11-05", [["sabao", 1, 30]], { taxas: [{ descricao: "Entrega", valor: 9 }] })];
    expect(gastoPorDepartamento(compras, produtos, NOV)[0].valor).toBe(30);
  });
  it("ignora outro mês, item de produto desconhecido vai para sem categoria, e mês vazio dá lista vazia", () => {
    expect(gastoPorDepartamento([compra("x", "2026-10-05", [["sabao", 1, 30]])], produtos, NOV)).toEqual([]);
    const r = gastoPorDepartamento([compra("a", "2026-11-05", [["fantasma", 1, 7]])], produtos, NOV);
    expect(r).toHaveLength(1);
    expect(r[0].departamentoId).toBeNull();
  });
});

describe("resumoMercadoDoMes", () => {
  it("soma o gasto, conta as compras do mês e acha o produto presente em mais compras", () => {
    const r = resumoMercadoDoMes(
      [
        compra("a", "2026-11-02", [["sabao", 1, 10], ["bala", 5, 1]]),
        compra("b", "2026-11-09", [["bala", 1, 2]]),
        compra("c", "2026-10-30", [["sabao", 1, 10]]),
      ],
      produtos,
      NOV
    );
    expect(r).toEqual({ gasto: 17, compras: 2, maisComprado: "Bala" });
  });
  it("mês sem compras não tem mais comprado", () => {
    expect(resumoMercadoDoMes([], produtos, NOV)).toEqual({ gasto: 0, compras: 0, maisComprado: null });
  });
});
