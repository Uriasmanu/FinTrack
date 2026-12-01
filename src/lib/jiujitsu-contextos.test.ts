import { describe, it, expect } from "vitest";
import {
  dominioPorTipo,
  eixosDoTipo,
  ehDominada,
  incluirTecnica,
  limparContextos,
  notaNoContexto,
  serieGeralNoContexto,
} from "@/lib/jiujitsu";
import type { Tecnica } from "@/types";

const t = (id: string, tipo: Tecnica["tipo"], confianca: number, contextos?: Tecnica["contextos"]): Tecnica => ({
  id, nome: id, tipo, confianca, ...(contextos ? { contextos } : {}),
});

describe("limparContextos", () => {
  it("mantém só contextos conhecidos com nota válida", () => {
    expect(limparContextos({ pesado: 7, azul: 0, roxa: 11, marrom: 2.5, preta: -1 })).toEqual({ pesado: 7, azul: 0 });
    expect(limparContextos({ verde: 5 } as never)).toBeUndefined();
    expect(limparContextos(undefined)).toBeUndefined();
  });
});

describe("notaNoContexto e ehDominada", () => {
  it("base usa a confiança; contexto usa a nota própria ou nada", () => {
    const a = t("a", "guarda", 8, { pesado: 6 });
    expect(notaNoContexto(a, "base")).toBe(8);
    expect(notaNoContexto(a, "pesado")).toBe(6);
    expect(notaNoContexto(a, "azul")).toBeUndefined();
  });
  it("dominada é nota contra pesados de 6 ou mais", () => {
    expect(ehDominada(t("a", "guarda", 9, { pesado: 6 }))).toBe(true);
    expect(ehDominada(t("a", "guarda", 9, { pesado: 5 }))).toBe(false);
    expect(ehDominada(t("a", "guarda", 9))).toBe(false);
  });
});

describe("dominioPorTipo", () => {
  it("é dominadas sobre o total do tipo, de 0 a 10", () => {
    const lista = [t("a", "guarda", 3, { pesado: 7 }), t("b", "guarda", 3), t("c", "guarda", 3), t("d", "guarda", 3, { pesado: 2 })];
    const r = dominioPorTipo(lista);
    expect(r.guarda).toBe(2.5);
    expect(r.queda).toBe(0);
  });
});

describe("serieGeralNoContexto", () => {
  const lista = [
    t("a", "guarda", 8, { pesado: 6 }),
    t("b", "guarda", 4),
    t("c", "queda", 6, { pesado: 2 }),
  ];
  it("média só das avaliadas no contexto e contagem avaliadas/total", () => {
    const r = serieGeralNoContexto(lista, "pesado");
    const i = r.eixos.findIndex((e) => e.id === "guarda");
    expect(r.valores[i]).toBe(6);
    expect(r.valores[r.eixos.findIndex((e) => e.id === "queda")]).toBe(2);
    expect(r.valores[r.eixos.findIndex((e) => e.id === "passagem")]).toBe(0);
    expect(r.avaliadas).toBe(2);
    expect(r.total).toBe(3);
  });
  it("base inclui todas as técnicas", () => {
    const r = serieGeralNoContexto(lista, "base");
    expect(r.valores[r.eixos.findIndex((e) => e.id === "guarda")]).toBe(6);
    expect(r.avaliadas).toBe(3);
  });
});

describe("eixosDoTipo com contexto", () => {
  const lista = [
    t("a", "guarda", 8, { pesado: 6 }),
    t("b", "guarda", 4, { pesado: 3 }),
    t("c", "guarda", 5, { pesado: 9 }),
    t("d", "guarda", 7),
  ];
  it("usa só as avaliadas no contexto, com mínimo de 3", () => {
    const r = eixosDoTipo(lista, "guarda", "pesado")!;
    expect(r.eixos.map((e) => e.valor).sort()).toEqual([3, 6, 9]);
    expect(r.avaliadas).toBe(3);
    expect(r.total).toBe(4);
    expect(eixosDoTipo(lista, "guarda", "azul")).toBeNull();
  });
  it("sem contexto mantém o comportamento da base", () => {
    expect(eixosDoTipo(lista, "guarda")!.eixos).toHaveLength(4);
  });
});

describe("incluirTecnica guarda os contextos limpos", () => {
  it("salva só notas válidas", () => {
    const r = incluirTecnica([], { nome: "X", tipo: "guarda", confianca: 5, contextos: { pesado: 4, azul: 99 } as never }, "1");
    expect(r).toEqual([{ id: "1", nome: "X", tipo: "guarda", confianca: 5, contextos: { pesado: 4 } }]);
  });
  it("sem contextos não cria o campo", () => {
    const r = incluirTecnica([], { nome: "X", tipo: "guarda", confianca: 5, contextos: {} }, "1");
    expect(r).toEqual([{ id: "1", nome: "X", tipo: "guarda", confianca: 5 }]);
  });
});
