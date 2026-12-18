import { describe, it, expect } from "vitest";
import { sugerirDescricoes, ultimaCategoriaPorDescricao } from "@/lib/sugestao-descricao";
import type { Transacao } from "@/types";

function transacao(campos: Partial<Transacao>): Transacao {
  return {
    id: campos.id ?? "t1",
    tipo: "despesa",
    tipoRecorrencia: "unica",
    descricao: "",
    valor: 10,
    data: "2026-01-01",
    categoriaId: "c1",
    subtipoId: null,
    contaId: "a1",
    cartaoId: null,
    parcelaAtual: 1,
    totalParcelas: 1,
    grupoParcelaId: null,
    intervaloDias: null,
    criadoEm: "2026-01-01T00:00:00Z",
    confirmada: true,
    ...campos,
  };
}

describe("sugerirDescricoes", () => {
  it("ignora texto vazio", () => {
    expect(sugerirDescricoes([transacao({ descricao: "Mercado" })], "despesa", "")).toEqual([]);
  });

  it("sugere descrições de despesas que contêm o texto digitado, ignorando acentos e caixa", () => {
    const transacoes = [transacao({ id: "1", descricao: "Mercado do bairro" }), transacao({ id: "2", descricao: "Aluguel" })];
    expect(sugerirDescricoes(transacoes, "despesa", "merc")).toEqual(["Mercado do bairro"]);
  });

  it("não mistura descrições de receita ao sugerir despesa", () => {
    const transacoes = [transacao({ id: "1", tipo: "receita", descricao: "Salário" })];
    expect(sugerirDescricoes(transacoes, "despesa", "sal")).toEqual([]);
  });

  it("não repete a mesma descrição e prioriza a mais usada", () => {
    const transacoes = [
      transacao({ id: "1", descricao: "Uber", data: "2026-01-01" }),
      transacao({ id: "2", descricao: "Uber", data: "2026-02-01" }),
      transacao({ id: "3", descricao: "Ultra farma", data: "2026-01-15" }),
    ];
    expect(sugerirDescricoes(transacoes, "despesa", "u")).toEqual(["Uber", "Ultra farma"]);
  });

  it("prioriza quem começa com o texto digitado sobre quem só contém", () => {
    const transacoes = [transacao({ id: "1", descricao: "Supermercado" }), transacao({ id: "2", descricao: "Mercado" })];
    expect(sugerirDescricoes(transacoes, "despesa", "merc")).toEqual(["Mercado", "Supermercado"]);
  });

  it("respeita o limite informado", () => {
    const transacoes = ["Uber A", "Uber B", "Uber C"].map((descricao, i) => transacao({ id: String(i), descricao }));
    expect(sugerirDescricoes(transacoes, "despesa", "uber", 2)).toHaveLength(2);
  });
});

describe("ultimaCategoriaPorDescricao", () => {
  it("retorna null quando a descrição nunca foi usada", () => {
    expect(ultimaCategoriaPorDescricao([], "despesa", "Uber")).toBeNull();
  });

  it("retorna a categoria da ocorrência mais recente", () => {
    const transacoes = [
      transacao({ id: "1", descricao: "Uber", data: "2026-01-01", categoriaId: "transporte" }),
      transacao({ id: "2", descricao: "uber", data: "2026-03-01", categoriaId: "lazer" }),
    ];
    expect(ultimaCategoriaPorDescricao(transacoes, "despesa", "Uber")).toBe("lazer");
  });
});
