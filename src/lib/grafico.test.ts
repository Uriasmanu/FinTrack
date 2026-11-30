import { describe, it, expect } from "vitest";
import { escalarGrafico } from "@/lib/grafico";

describe("escalarGrafico", () => {
  it("espalha os pontos no x e inverte o y com 10% de folga", () => {
    const r = escalarGrafico([10, 12, 14], 12, 300, 100);
    expect(r.pontos.map((p) => p.x)).toEqual([0, 150, 300]);
    expect(r.pontos[0].y).toBeCloseTo(91.667, 2);
    expect(r.pontos[1].y).toBeCloseTo(50, 6);
    expect(r.pontos[2].y).toBeCloseTo(8.333, 2);
    expect(r.yMedia).toBeCloseTo(50, 6);
  });
  it("um ponto só fica no meio", () => {
    const r = escalarGrafico([12], null, 300, 100);
    expect(r.pontos).toEqual([{ x: 150, y: 50 }]);
    expect(r.yMedia).toBeNull();
  });
  it("valores iguais ficam na altura do meio", () => {
    const r = escalarGrafico([11, 11], 11, 200, 100);
    expect(r.pontos.map((p) => p.y)).toEqual([50, 50]);
    expect(r.yMedia).toBe(50);
  });
  it("sem valores devolve listas vazias", () => {
    expect(escalarGrafico([], null, 300, 100)).toEqual({ pontos: [], yMedia: null });
  });
});
