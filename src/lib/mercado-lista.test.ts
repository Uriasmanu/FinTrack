import { describe, it, expect } from "vitest";
import { agruparPorDepartamento, textoDiasRestantes } from "@/lib/mercado-lista";
import { estimarRodada } from "@/lib/mercado-linha";
import {
  ajustarQuantidadeDaLinha,
  definirLinhaPega,
  definirPrecoDaLinha,
  linhaRascunhoVazia,
  rascunhoVazio,
  type LinhaRascunho
} from "@/lib/mercado-rascunho";

const BATATA = { nome: "Batata", marca: undefined };

function rascunhoCom(...linhas: Partial<LinhaRascunho>[]) {
  return {
    ...rascunhoVazio("2026-12-20"),
    linhas: linhas.map((l) => ({ ...linhaRascunhoVazia(), ...l }))
  };
}

describe("mercado-lista", () => {
  it("agrupa por departamento e deixa Sem categoria por último", () => {
    const g = agruparPorDepartamento([
      { departamentoId: undefined },
      { departamentoId: "hortifruti" },
      { departamentoId: "mercearia" }
    ]);
    expect(g.map((x) => x.rotulo)).toEqual(["Mercearia", "Hortifrúti", "Sem categoria"]);
  });
  it("textoDiasRestantes cobre acabado, 1 dia e vários", () => {
    expect(textoDiasRestantes(0)).toBe("provavelmente já acabou");
    expect(textoDiasRestantes(0.4)).toBe("deve acabar em 1 dia");
    expect(textoDiasRestantes(2.2)).toBe("deve acabar em 3 dias");
  });
  it("definirLinhaPega marca e desmarca só a linha do produto", () => {
    const r = rascunhoCom({ nome: "Batata" }, { nome: "Ovos" });
    const pego = definirLinhaPega(r, BATATA, true);
    expect(pego.linhas.map((l) => l.pego)).toEqual([true, undefined]);
    expect(definirLinhaPega(pego, BATATA, false).linhas[0].pego).toBeUndefined();
  });
  it("definirPrecoDaLinha grava o preço anotado", () => {
    const r = definirPrecoDaLinha(rascunhoCom({ nome: "Batata" }), BATATA, "9,95");
    expect(r.linhas[0].preco).toBe("9,95");
  });
  it("ajustarQuantidadeDaLinha soma e nunca passa de 1 para baixo", () => {
    const r = rascunhoCom({ nome: "Batata", quantidade: "2" });
    expect(ajustarQuantidadeDaLinha(r, BATATA, 1).linhas[0].quantidade).toBe("3");
    expect(ajustarQuantidadeDaLinha(r, BATATA, -5).linhas[0].quantidade).toBe("1");
  });
  it("estimarRodada soma quem tem preço e conta quem não tem", () => {
    const linhas = rascunhoCom(
      {
        nome: "A",
        embalagemValor: "1",
        unidade: "kg",
        quantidade: "2",
        preco: "5"
      },
      { nome: "B", embalagemValor: "1", unidade: "kg" }
    ).linhas;
    expect(estimarRodada(linhas, [], [], "presencial")).toEqual({
      total: 10,
      itens: 2,
      semHistorico: 1
    });
  });
});
