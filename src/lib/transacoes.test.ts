import { describe, it, expect } from "vitest";
import { criarTransacoesRecorrentes } from "@/lib/transacoes";

const base = {
  tipo: "despesa" as const,
  descricao: "Sofá",
  valor: 100,
  categoriaId: "cat",
  contaId: "c1",
  cartaoId: null,
};

describe("criarTransacoesRecorrentes", () => {
  it("parcelado a partir de 31/01 não pula nem repete mês", () => {
    const r = criarTransacoesRecorrentes({
      ...base, dataInicio: "2026-01-31", tipoRecorrencia: "parcelado", parcelaAtual: 1, totalParcelas: 4,
    });
    expect(r.map((t) => t.data)).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
    expect(r.map((t) => t.descricao)).toEqual(["Sofá 1/4", "Sofá 2/4", "Sofá 3/4", "Sofá 4/4"]);
    expect(new Set(r.map((t) => t.grupoParcelaId)).size).toBe(1);
    expect(r[0].grupoParcelaId).not.toBeNull();
    expect(r.every((t) => t.valor === 100 && t.confirmada === false)).toBe(true);
  });
  it("parcelado começando na parcela 3 de 5 gera 3 itens numerados", () => {
    const r = criarTransacoesRecorrentes({
      ...base, dataInicio: "2026-11-10", tipoRecorrencia: "parcelado", parcelaAtual: 3, totalParcelas: 5,
    });
    expect(r.map((t) => t.parcelaAtual)).toEqual([3, 4, 5]);
    expect(r.map((t) => t.descricao)).toEqual(["Sofá 3/5", "Sofá 4/5", "Sofá 5/5"]);
  });
  it("parcela atual maior que o total gera lista vazia", () => {
    const r = criarTransacoesRecorrentes({
      ...base, dataInicio: "2026-11-10", tipoRecorrencia: "parcelado", parcelaAtual: 6, totalParcelas: 5,
    });
    expect(r).toEqual([]);
  });
  it("recorrente a partir do dia 1º gera 12 meses sem escorregar o dia", () => {
    const r = criarTransacoesRecorrentes({ ...base, dataInicio: "2026-11-01", tipoRecorrencia: "recorrente" });
    expect(r).toHaveLength(12);
    expect(r[0].data).toBe("2026-11-01");
    expect(r[1].data).toBe("2026-12-01");
    expect(r[11].data).toBe("2027-10-01");
    expect(r.every((t) => t.descricao === "Sofá")).toBe(true);
  });
  it("personalizado a cada 30 dias gera 3 meses à frente", () => {
    const r = criarTransacoesRecorrentes({
      ...base, dataInicio: "2026-01-10", tipoRecorrencia: "recorrente_personalizado", intervaloDias: 30,
    });
    expect(r).toHaveLength(4);
    expect(r[1].data).toBe("2026-02-09");
    expect(r[0].intervaloDias).toBe(30);
  });
  it("personalizado sem intervalo válido usa 30 dias", () => {
    const nulo = criarTransacoesRecorrentes({
      ...base, dataInicio: "2026-01-10", tipoRecorrencia: "recorrente_personalizado", intervaloDias: null,
    });
    const zero = criarTransacoesRecorrentes({
      ...base, dataInicio: "2026-01-10", tipoRecorrencia: "recorrente_personalizado", intervaloDias: 0,
    });
    expect(nulo).toHaveLength(4);
    expect(zero[1].data).toBe("2026-02-09");
  });
  it("única gera um item com a data informada e sem grupo", () => {
    const r = criarTransacoesRecorrentes({ ...base, dataInicio: "2026-11-05", tipoRecorrencia: "unica" });
    expect(r).toHaveLength(1);
    expect(r[0].data).toBe("2026-11-05");
    expect(r[0].grupoParcelaId).toBeNull();
  });
});
