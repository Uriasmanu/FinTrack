import { describe, it, expect } from "vitest";
import { pontosDoRadar } from "@/lib/radar";

function perto(p: { x: number; y: number }, x: number, y: number) {
  expect(p.x).toBeCloseTo(x, 3);
  expect(p.y).toBeCloseTo(y, 3);
}

describe("pontosDoRadar", () => {
  it("quatro eixos no topo, sentido horário", () => {
    const p = pontosDoRadar([10, 10, 10, 10], 10, 100);
    [[0, -100], [100, 0], [0, 100], [-100, 0]].forEach(([x, y], i) => perto(p[i], x, y));
  });
  it("metade do valor, metade do raio", () => {
    const p = pontosDoRadar([5, 5, 5, 5], 10, 100);
    [[0, -50], [50, 0], [0, 50], [-50, 0]].forEach(([x, y], i) => perto(p[i], x, y));
  });
  it("três eixos", () => {
    const p = pontosDoRadar([10, 10, 10], 10, 100);
    perto(p[0], 0, -100);
    perto(p[1], 86.6025, 50);
    perto(p[2], -86.6025, 50);
  });
  it("limita acima do máximo e abaixo de zero", () => {
    perto(pontosDoRadar([15, 0, 0], 10, 100)[0], 0, -100);
    perto(pontosDoRadar([-3, 0, 0], 10, 100)[0], 0, 0);
  });
  it("tudo zero não gera NaN", () => {
    pontosDoRadar([0, 0, 0], 10, 100).forEach((p) => perto(p, 0, 0));
  });
});
