import { describe, it, expect } from "vitest";
import { CATEGORIA_COMBUSTIVEL } from "@/lib/categorias-ids";
import { entradaConfirmacaoValida, montarConfirmacao } from "@/lib/confirmacao";
import type { Transacao } from "@/types";

function tx(p: Partial<Transacao>): Transacao {
  return {
    id: "t", tipo: "despesa", tipoRecorrencia: "recorrente", descricao: "Aluguel", valor: 100,
    data: "2026-12-10", categoriaId: "moradia", subtipoId: null, contaId: "c1", cartaoId: null,
    parcelaAtual: 1, totalParcelas: 1, grupoParcelaId: "g1", intervaloDias: null,
    criadoEm: "", confirmada: false, ...p,
  };
}

describe("montarConfirmacao", () => {
  it("confirma com o valor e a data informados", () => {
    expect(montarConfirmacao(tx({}), { valor: 120, data: "2026-12-01" })).toEqual({
      confirmada: true, valor: 120, data: "2026-12-01",
    });
  });
  it("inclui litros e km só em despesa de combustível", () => {
    const comb = tx({ categoriaId: CATEGORIA_COMBUSTIVEL });
    expect(montarConfirmacao(comb, { valor: 200, data: "2026-12-01", litros: 30, kmRodados: 400 })).toEqual({
      confirmada: true, valor: 200, data: "2026-12-01", litros: 30, kmRodados: 400,
    });
    expect(montarConfirmacao(tx({}), { valor: 200, data: "2026-12-01", litros: 30, kmRodados: 400 })).not.toHaveProperty("litros");
  });
  it("combustível sem litros ou km não grava os campos", () => {
    const comb = tx({ categoriaId: CATEGORIA_COMBUSTIVEL });
    expect(montarConfirmacao(comb, { valor: 200, data: "2026-12-01" })).toEqual({
      confirmada: true, valor: 200, data: "2026-12-01",
    });
  });
});

describe("entradaConfirmacaoValida", () => {
  it("rejeita valor zero, negativo ou NaN", () => {
    expect(entradaConfirmacaoValida({ valor: 0, data: "2026-12-01" })).toBe(false);
    expect(entradaConfirmacaoValida({ valor: -5, data: "2026-12-01" })).toBe(false);
    expect(entradaConfirmacaoValida({ valor: NaN, data: "2026-12-01" })).toBe(false);
  });
  it("rejeita data inexistente", () => {
    expect(entradaConfirmacaoValida({ valor: 10, data: "2026-02-30" })).toBe(false);
  });
  it("aceita valor positivo e data existente", () => {
    expect(entradaConfirmacaoValida({ valor: 10, data: "2026-12-01" })).toBe(true);
  });
});
