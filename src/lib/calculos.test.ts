import { describe, it, expect } from "vitest";
import { calcularParcelaMensal } from "@/lib/calculos";

describe("calcularParcelaMensal", () => {
  it("divide o valor alvo pelos meses", () => {
    expect(calcularParcelaMensal(1200, 12)).toBe(100);
  });
  it("devolve 0 para meses <= 0", () => {
    expect(calcularParcelaMensal(1200, 0)).toBe(0);
  });
});
