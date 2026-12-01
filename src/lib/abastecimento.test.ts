import { describe, it, expect } from "vitest";
import { deduzirAbastecimento } from "@/lib/abastecimento";

describe("deduzirAbastecimento", () => {
  it("valor e litros dão o preço por litro", () => {
    expect(deduzirAbastecimento({ valor: 200, litros: 40 })).toEqual({ valor: 200, litros: 40, precoPorLitro: 5 });
  });
  it("valor e preço dão os litros", () => {
    expect(deduzirAbastecimento({ valor: 200, precoPorLitro: 5 })).toEqual({ valor: 200, litros: 40, precoPorLitro: 5 });
  });
  it("litros e preço dão o valor", () => {
    expect(deduzirAbastecimento({ litros: 40, precoPorLitro: 5 })).toEqual({ valor: 200, litros: 40, precoPorLitro: 5 });
  });
  it("com os três, o valor pago prevalece e o preço é recalculado", () => {
    expect(deduzirAbastecimento({ valor: 200, litros: 40, precoPorLitro: 6 })).toEqual({ valor: 200, litros: 40, precoPorLitro: 5 });
  });
  it("arredonda litros e valor em duas casas e o preço em três", () => {
    expect(deduzirAbastecimento({ valor: 100, precoPorLitro: 5.499 })?.litros).toBe(18.19);
    expect(deduzirAbastecimento({ litros: 30, precoPorLitro: 5.499 })?.valor).toBe(164.97);
    expect(deduzirAbastecimento({ valor: 100, litros: 18.18 })?.precoPorLitro).toBe(5.501);
  });
  it("devolve null com menos de dois valores positivos", () => {
    expect(deduzirAbastecimento({})).toBeNull();
    expect(deduzirAbastecimento({ valor: 200 })).toBeNull();
    expect(deduzirAbastecimento({ valor: 200, litros: 0 })).toBeNull();
    expect(deduzirAbastecimento({ valor: 200, litros: NaN, precoPorLitro: -1 })).toBeNull();
  });
  it("litros ou preço zero não geram divisão por zero", () => {
    expect(deduzirAbastecimento({ valor: 200, precoPorLitro: 0 })).toBeNull();
    expect(deduzirAbastecimento({ valor: 0, litros: 0, precoPorLitro: 5 })).toBeNull();
  });
});
