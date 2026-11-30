import { describe, it, expect } from "vitest";
import { contarTransacoesDaCategoria, categoriaEmUso, ehCategoriaPadrao } from "@/lib/categorias-uso";
import { CATEGORIA_LAZER } from "@/lib/categorias-ids";
import type { Transacao } from "@/types";

function tx(p: Partial<Transacao>): Transacao {
  return {
    id: "t", tipo: "despesa", tipoRecorrencia: "unica", descricao: "", valor: 1,
    data: "2026-11-05", categoriaId: "x", subtipoId: null, contaId: "c1", cartaoId: null,
    parcelaAtual: 1, totalParcelas: 1, grupoParcelaId: null, intervaloDias: null,
    criadoEm: "", confirmada: true, ...p,
  };
}

describe("uso de categorias", () => {
  const ts = [tx({ categoriaId: "a" }), tx({ categoriaId: "a" }), tx({ categoriaId: "b", subtipoId: "s" })];

  it("conta só pelo categoriaId, ignorando subtipoId", () => {
    expect(contarTransacoesDaCategoria(ts, "a")).toBe(2);
    expect(contarTransacoesDaCategoria(ts, "s")).toBe(0);
  });
  it("está em uso se aparece como categoria ou como subtipo", () => {
    expect(categoriaEmUso(ts, "a")).toBe(true);
    expect(categoriaEmUso(ts, "s")).toBe(true);
    expect(categoriaEmUso(ts, "nenhuma")).toBe(false);
  });
  it("reconhece as categorias padrão pelo id", () => {
    expect(ehCategoriaPadrao(CATEGORIA_LAZER)).toBe(true);
    expect(ehCategoriaPadrao("id-criado-pelo-usuario")).toBe(false);
  });
});
