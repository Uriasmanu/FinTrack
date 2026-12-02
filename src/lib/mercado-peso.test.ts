import { describe, it, expect } from "vitest";
import { deduzirPorPeso, podeVenderPorPeso } from "@/lib/mercado-peso";

describe("podeVenderPorPeso", () => {
  it("vale para massa e volume, não para unidade", () => {
    expect(podeVenderPorPeso("kg")).toBe(true);
    expect(podeVenderPorPeso("g")).toBe(true);
    expect(podeVenderPorPeso("L")).toBe(true);
    expect(podeVenderPorPeso("ml")).toBe(true);
    expect(podeVenderPorPeso("un")).toBe(false);
  });
});

describe("deduzirPorPeso", () => {
  it("peso e total dão o preço por kg", () => {
    expect(deduzirPorPeso({ peso: 1.234, total: 8.17 }, "kg")).toEqual({ peso: 1.234, total: 8.17, precoPorBase: 6.62 });
  });
  it("peso e preço por kg dão o total", () => {
    expect(deduzirPorPeso({ peso: 0.5, precoPorBase: 59.98 }, "kg")).toEqual({ peso: 0.5, precoPorBase: 59.98, total: 29.99 });
  });
  it("total e preço por kg dão o peso", () => {
    expect(deduzirPorPeso({ total: 49.24, precoPorBase: 39.9 }, "kg")).toEqual({ peso: 1.234, total: 49.24, precoPorBase: 39.9 });
  });
  it("em gramas converte o preço por kg", () => {
    expect(deduzirPorPeso({ peso: 500, precoPorBase: 59.98 }, "g")?.total).toBe(29.99);
    expect(deduzirPorPeso({ peso: 500, total: 29.99 }, "g")?.precoPorBase).toBe(59.98);
    expect(deduzirPorPeso({ total: 29.99, precoPorBase: 59.98 }, "g")?.peso).toBe(500);
  });
  it("com os três, o total pago prevalece", () => {
    expect(deduzirPorPeso({ peso: 1, total: 10, precoPorBase: 99 }, "kg")).toEqual({ peso: 1, total: 10, precoPorBase: 10 });
  });
  it("com menos de dois valores positivos devolve null", () => {
    expect(deduzirPorPeso({ peso: 1 }, "kg")).toBeNull();
    expect(deduzirPorPeso({ peso: 1, total: 0 }, "kg")).toBeNull();
    expect(deduzirPorPeso({ peso: Number.NaN, total: 5 }, "kg")).toBeNull();
  });
});
