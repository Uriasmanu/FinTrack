import { describe, it, expect } from "vitest";
import { calcularParcelaMensal, parseValorMoeda } from "@/lib/calculos";

describe("parseValorMoeda", () => {
  it("vírgula e ponto valem o mesmo separador decimal", () => {
    expect(parseValorMoeda("4,5")).toBe(4.5);
    expect(parseValorMoeda("4.5")).toBe(4.5);
    expect(parseValorMoeda("1,234")).toBe(1.234);
    expect(parseValorMoeda("1.234")).toBe(1.234);
    expect(parseValorMoeda(",5")).toBe(0.5);
    expect(parseValorMoeda("7")).toBe(7);
  });
  it("com os dois, o último é o decimal e o outro é milhar", () => {
    expect(parseValorMoeda("1.234,56")).toBe(1234.56);
    expect(parseValorMoeda("1,234.56")).toBe(1234.56);
  });
  it("separador repetido só vale como milhar em grupos de três", () => {
    expect(parseValorMoeda("1.234.567")).toBe(1234567);
    expect(parseValorMoeda("1.23.4")).toBeNaN();
    expect(parseValorMoeda("1,5,3")).toBeNaN();
  });
  it("aceita espaços e R$, e rejeita texto", () => {
    expect(parseValorMoeda(" R$ 12,50 ")).toBe(12.5);
    expect(parseValorMoeda("12abc")).toBeNaN();
    expect(parseValorMoeda("")).toBeNaN();
  });
});

describe("calcularParcelaMensal", () => {
  it("divide o valor alvo pelos meses", () => {
    expect(calcularParcelaMensal(1200, 12)).toBe(100);
  });
  it("devolve 0 para meses <= 0", () => {
    expect(calcularParcelaMensal(1200, 0)).toBe(0);
  });
});
