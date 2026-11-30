import { describe, it, expect } from "vitest";
import {
  calcularPrecoPorUnidadeBase,
  calcularSubtotalItem,
  calcularTotalCompra,
  dimensaoDaUnidade,
  unidadeBaseDaDimensao,
} from "@/lib/mercado-precos";
import type { ItemMercado } from "@/types";

function item(parcial: Partial<ItemMercado>): ItemMercado {
  return {
    id: "i",
    produtoId: "p",
    embalagem: { valor: 1, unidade: "un" },
    quantidade: 1,
    precoPorEmbalagem: 1,
    ...parcial,
  };
}

describe("mercado-precos", () => {
  it("preço por unidade base de 200 g a 4,50 é 22,50 por kg", () => {
    expect(calcularPrecoPorUnidadeBase({ embalagem: { valor: 200, unidade: "g" }, precoPorEmbalagem: 4.5 })).toBeCloseTo(22.5, 6);
  });
  it("pesado: 1,234 kg a 8,17 dá 6,6207 por kg", () => {
    expect(calcularPrecoPorUnidadeBase({ embalagem: { valor: 1.234, unidade: "kg" }, precoPorEmbalagem: 8.17 })).toBeCloseTo(6.6207, 3);
  });
  it("350 ml a 7 dá 20 por L", () => {
    expect(calcularPrecoPorUnidadeBase({ embalagem: { valor: 350, unidade: "ml" }, precoPorEmbalagem: 7 })).toBeCloseTo(20, 6);
  });
  it("12 un a 18 dá 1,5 por un", () => {
    expect(calcularPrecoPorUnidadeBase({ embalagem: { valor: 12, unidade: "un" }, precoPorEmbalagem: 18 })).toBeCloseTo(1.5, 6);
  });
  it("embalagem de valor 0 devolve null", () => {
    expect(calcularPrecoPorUnidadeBase({ embalagem: { valor: 0, unidade: "kg" }, precoPorEmbalagem: 5 })).toBeNull();
  });
  it("subtotal de 2 embalagens a 4,50 é 9", () => {
    expect(calcularSubtotalItem({ quantidade: 2, precoPorEmbalagem: 4.5 })).toBe(9);
  });
  it("total soma itens e taxas e subtrai descontos", () => {
    const total = calcularTotalCompra({
      itens: [item({ quantidade: 2, precoPorEmbalagem: 4.5 }), item({ quantidade: 1, precoPorEmbalagem: 8.17 })],
      taxas: [{ descricao: "Entrega", valor: 6.99 }],
      descontos: [{ descricao: "Cupom", valor: 5 }],
    });
    expect(total).toBeCloseTo(19.16, 2);
  });
  it("dimensões: ml é volume com base L, g é massa com base kg, un é contagem", () => {
    expect(dimensaoDaUnidade("ml")).toBe("volume");
    expect(unidadeBaseDaDimensao("volume")).toBe("L");
    expect(dimensaoDaUnidade("g")).toBe("massa");
    expect(unidadeBaseDaDimensao("massa")).toBe("kg");
    expect(dimensaoDaUnidade("un")).toBe("contagem");
    expect(unidadeBaseDaDimensao("contagem")).toBe("un");
  });
});
