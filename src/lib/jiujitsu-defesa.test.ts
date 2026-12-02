import { describe, it, expect } from "vitest";
import {
  dominioPorTipo,
  eixosDoTipo,
  eixosGeral,
  incluirTecnica,
  mediaPorTipo,
  notaNoContexto,
  serieGeralNoContexto,
} from "@/lib/jiujitsu";
import type { Tecnica } from "@/types";

const t = (id: string, tipo: Tecnica["tipo"], confianca: number, extra: Partial<Tecnica> = {}): Tecnica => ({
  id, nome: id, tipo, confianca, ...extra,
});

describe("incluirTecnica com Defesa", () => {
  it("guarda a defesa válida e descarta a inválida", () => {
    expect(incluirTecnica([], { nome: "X", tipo: "guarda", confianca: 5, defesa: 4 }, "1")).toEqual([
      { id: "1", nome: "X", tipo: "guarda", confianca: 5, defesa: 4 },
    ]);
    expect(incluirTecnica([], { nome: "X", tipo: "guarda", confianca: 5, defesa: 11 }, "1")).toEqual([
      { id: "1", nome: "X", tipo: "guarda", confianca: 5 },
    ]);
  });
  it("só defesa zera a confiança, apaga contextos e mantém a defesa", () => {
    const r = incluirTecnica(
      [],
      { nome: "X", tipo: "finalizacao", confianca: 7, soDefesa: true, defesa: 6, contextos: { pesado: 8 } },
      "1"
    );
    expect(r).toEqual([{ id: "1", nome: "X", tipo: "finalizacao", confianca: 0, soDefesa: true, defesa: 6 }]);
  });
});

describe("técnicas só defesa saem das médias de execução", () => {
  const lista = [
    t("a", "guarda", 8, { contextos: { pesado: 7 } }),
    t("b", "guarda", 0, { soDefesa: true, defesa: 5 }),
    t("c", "guarda", 4),
  ];
  it("mediaPorTipo", () => {
    expect(mediaPorTipo(lista).guarda).toEqual({ media: 6, quantidade: 2 });
    expect(eixosGeral(lista)!.find((e) => e.id === "guarda")!.valor).toBe(6);
  });
  it("domínio usa só as técnicas executadas", () => {
    expect(dominioPorTipo(lista).guarda).toBe(5);
  });
  it("série da base e radar do tipo ignoram a só defesa", () => {
    const r = serieGeralNoContexto(lista, "base");
    expect(r.valores[r.eixos.findIndex((e) => e.id === "guarda")]).toBe(6);
    expect(r.avaliadas).toBe(2);
    expect(r.total).toBe(2);
    expect(eixosDoTipo(lista, "guarda")).toBeNull();
  });
});

describe("contexto defesa", () => {
  const lista = [
    t("a", "guarda", 8, { defesa: 6 }),
    t("b", "guarda", 0, { soDefesa: true, defesa: 2 }),
    t("c", "guarda", 4),
    t("d", "queda", 5, { defesa: 9 }),
  ];
  it("nota vem do campo defesa e só defesa não tem nota de execução", () => {
    expect(notaNoContexto(lista[0], "defesa")).toBe(6);
    expect(notaNoContexto(lista[2], "defesa")).toBeUndefined();
    expect(notaNoContexto(lista[1], "base")).toBeUndefined();
  });
  it("média por tipo só das avaliadas, contando todas as técnicas no total", () => {
    const r = serieGeralNoContexto(lista, "defesa");
    expect(r.valores[r.eixos.findIndex((e) => e.id === "guarda")]).toBe(4);
    expect(r.valores[r.eixos.findIndex((e) => e.id === "queda")]).toBe(9);
    expect(r.avaliadas).toBe(3);
    expect(r.total).toBe(4);
  });
  it("radar do tipo precisa de 3 avaliadas e conta a só defesa", () => {
    const mais = [...lista, t("e", "guarda", 3, { defesa: 1 })];
    const r = eixosDoTipo(mais, "guarda", "defesa")!;
    expect(r.eixos.map((e) => e.valor).sort()).toEqual([1, 2, 6]);
    expect(r.avaliadas).toBe(3);
    expect(r.total).toBe(4);
    expect(eixosDoTipo(lista, "guarda", "defesa")).toBeNull();
  });
});
