import { describe, it, expect } from "vitest";
import {
  ciclosDoProduto,
  dataDoAvisoReposicao,
  devePedirReposicao,
  estoqueEstimado,
  sugerirQuantidade,
} from "@/lib/mercado-estoque";
import type { CompraMercado } from "@/types";

function compra(
  id: string,
  data: string,
  itens: { produtoId: string; quantidade: number; sobra?: number }[],
  criadoEm = "2026-01-01T00:00:00Z"
): CompraMercado {
  return {
    id,
    data,
    origem: "presencial",
    itens: itens.map((i, n) => ({
      id: `${id}-${n}`,
      produtoId: i.produtoId,
      embalagem: { valor: 1, unidade: "un" },
      quantidade: i.quantidade,
      precoPorEmbalagem: 1,
      ...(i.sobra !== undefined ? { sobra: i.sobra } : {}),
    })),
    taxas: [],
    descontos: [],
    criadoEm,
  };
}

const TAPIOCA = [
  compra("a", "2026-11-01", [{ produtoId: "tap", quantidade: 8 }]),
  compra("b", "2026-11-27", [{ produtoId: "tap", quantidade: 7, sobra: 2 }]),
];

describe("ciclosDoProduto", () => {
  it("calcula o consumo do ciclo entre duas compras (exemplo da tapioca)", () => {
    const [c] = ciclosDoProduto(TAPIOCA, "tap");
    expect(c).toMatchObject({
      inicio: "2026-11-01",
      fim: "2026-11-27",
      comprado: 8,
      sobraInicial: 0,
      sobraFinal: 2,
      dias: 26,
      consumido: 6,
    });
    expect(c.consumoPorDia).toBeCloseTo(6 / 26, 6);
    expect(c.duracaoDias).toBeCloseTo(8 / (6 / 26), 4);
  });
  it("não depende da ordem em que as compras vêm", () => {
    expect(ciclosDoProduto([...TAPIOCA].reverse(), "tap")).toEqual(ciclosDoProduto(TAPIOCA, "tap"));
  });
  it("com uma compra só não há ciclo", () => {
    expect(ciclosDoProduto([TAPIOCA[0]], "tap")).toEqual([]);
    expect(ciclosDoProduto([], "tap")).toEqual([]);
  });
  it("ignora ciclo de zero dias e ciclo sem consumo", () => {
    const mesmoDia = [TAPIOCA[0], compra("c", "2026-11-01", [{ produtoId: "tap", quantidade: 1 }], "2026-01-02T00:00:00Z")];
    expect(ciclosDoProduto(mesmoDia, "tap")).toEqual([]);
    const semConsumo = [TAPIOCA[0], compra("d", "2026-11-10", [{ produtoId: "tap", quantidade: 1, sobra: 9 }])];
    expect(ciclosDoProduto(semConsumo, "tap")).toEqual([]);
  });
  it("só olha compras que têm o produto e soma itens repetidos na mesma compra", () => {
    const compras = [
      compra("a", "2026-11-01", [{ produtoId: "tap", quantidade: 5 }, { produtoId: "tap", quantidade: 3 }]),
      compra("x", "2026-11-10", [{ produtoId: "outro", quantidade: 1 }]),
      compra("b", "2026-11-27", [{ produtoId: "tap", quantidade: 7, sobra: 2 }]),
    ];
    const ciclos = ciclosDoProduto(compras, "tap");
    expect(ciclos).toHaveLength(1);
    expect(ciclos[0].comprado).toBe(8);
  });
});

describe("sugerirQuantidade", () => {
  const [ciclo] = ciclosDoProduto(TAPIOCA, "tap");
  it("sugere o consumido menos o que já tem em casa", () => {
    expect(sugerirQuantidade(ciclo, 2)).toBe(4);
    expect(sugerirQuantidade(ciclo, 0)).toBe(6);
  });
  it("nunca sugere negativo e arredonda para cima", () => {
    expect(sugerirQuantidade(ciclo, 10)).toBe(0);
    expect(sugerirQuantidade({ ...ciclo, consumido: 6.2 }, 0)).toBe(7);
  });
});

describe("estoqueEstimado e aviso", () => {
  it("estima o que resta a partir da última compra e do consumo do último ciclo", () => {
    const e = estoqueEstimado(TAPIOCA, "tap", "2026-12-22")!;
    expect(e.consumoPorDia).toBeCloseTo(6 / 26, 6);
    expect(e.estoqueAtual).toBeCloseTo(9 - (6 / 26) * 25, 4);
    expect(e.diasRestantes).toBeCloseTo(14, 3);
    expect(e.duracaoDias).toBeCloseTo(39, 3);
    expect(devePedirReposicao(e)).toBe(false);
  });
  it("pede reposição quando restar 10% do ciclo ou menos", () => {
    const e = estoqueEstimado(TAPIOCA, "tap", "2027-01-02")!;
    expect(e.diasRestantes).toBeCloseTo(3, 3);
    expect(devePedirReposicao(e)).toBe(true);
  });
  it("estoque nunca fica negativo, e data antes da compra conta como zero dia", () => {
    expect(estoqueEstimado(TAPIOCA, "tap", "2027-06-01")!.estoqueAtual).toBe(0);
    expect(estoqueEstimado(TAPIOCA, "tap", "2026-11-01")!.diasRestantes).toBeCloseTo(39, 3);
  });
  it("sem ciclo completo não há estimativa nem aviso", () => {
    expect(estoqueEstimado([TAPIOCA[0]], "tap", "2026-12-01")).toBeNull();
  });
  it("a data do aviso é 90% da duração depois da última compra", () => {
    expect(dataDoAvisoReposicao(TAPIOCA, "tap")).toBe("2027-01-02");
    expect(dataDoAvisoReposicao([TAPIOCA[0]], "tap")).toBeNull();
  });
});
