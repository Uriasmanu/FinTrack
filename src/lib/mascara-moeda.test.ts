import { describe, expect, it } from "vitest";
import { mascararMoeda } from "@/lib/mascara-moeda";
import { valorDigitado } from "@/lib/validacao";

describe("mascararMoeda", () => {
  it("preenche a partir dos centavos", () => {
    expect(mascararMoeda("1")).toBe("0,01");
    expect(mascararMoeda("0,012")).toBe("0,12");
    expect(mascararMoeda("12,345")).toBe("123,45");
    expect(mascararMoeda("1.234,567")).toBe("12.345,67");
  });

  it("apagar tudo deixa o campo vazio", () => {
    expect(mascararMoeda("0,0")).toBe("");
  });

  it("o texto formatado volta ao mesmo número", () => {
    expect(valorDigitado(mascararMoeda("123456789"))).toBe(1234567.89);
  });
});
