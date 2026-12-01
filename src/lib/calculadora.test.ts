import { describe, it, expect } from "vitest";
import { avaliarExpressao } from "@/lib/calculadora";

describe("avaliarExpressao", () => {
  it("respeita a precedência de × e ÷", () => {
    expect(avaliarExpressao("12,5+8×2")).toBe(28.5);
    expect(avaliarExpressao("100÷4-5")).toBe(20);
  });
  it("aceita * e / e ponto decimal", () => {
    expect(avaliarExpressao("2*3.5")).toBe(7);
    expect(avaliarExpressao("9/2")).toBe(4.5);
  });
  it("arredonda em centavos", () => {
    expect(avaliarExpressao("10÷3")).toBe(3.33);
    expect(avaliarExpressao("0,1+0,2")).toBe(0.3);
  });
  it("aceita número sozinho e sinal negativo inicial", () => {
    expect(avaliarExpressao("42")).toBe(42);
    expect(avaliarExpressao("-5+8")).toBe(3);
  });
  it("devolve null para entrada inválida", () => {
    expect(avaliarExpressao("10÷0")).toBeNull();
    expect(avaliarExpressao("")).toBeNull();
    expect(avaliarExpressao("2+")).toBeNull();
    expect(avaliarExpressao("2++3")).toBeNull();
    expect(avaliarExpressao("abc")).toBeNull();
  });
});
