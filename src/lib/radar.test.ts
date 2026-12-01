import { describe, it, expect } from "vitest";
import { pontosDoRadar, quebrarRotulo } from "@/lib/radar";

describe("quebrarRotulo", () => {
  it("quebra em duas linhas no espaço", () => {
    expect(quebrarRotulo("Guarda fechada", 10)).toEqual(["Guarda", "fechada"]);
  });
  it("mantém uma linha quando cabe", () => {
    expect(quebrarRotulo("Passagem", 10)).toEqual(["Passagem"]);
  });
  it("limita a duas linhas com reticências", () => {
    const linhas = quebrarRotulo("Armlock de costas invertido", 10);
    expect(linhas).toHaveLength(2);
    expect(linhas[1].endsWith("…")).toBe(true);
  });
  it("palavra maior que a linha é cortada", () => {
    const linhas = quebrarRotulo("Supercalifragilistico", 10);
    expect(linhas[0].length).toBeLessThanOrEqual(10);
  });
});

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
