import { describe, it, expect } from "vitest";
import { completarSeriesMensais, criarTransacoesRecorrentes } from "@/lib/transacoes";
import type { Transacao } from "@/types";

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
    expect(r.map((t) => t.descricao)).toEqual(["Sofá", "Sofá", "Sofá", "Sofá"]);
    expect(new Set(r.map((t) => t.grupoParcelaId)).size).toBe(1);
    expect(r[0].grupoParcelaId).not.toBeNull();
    expect(r.every((t) => t.valor === 100 && t.confirmada === false)).toBe(true);
  });
  it("parcelado começando na parcela 3 de 5 gera 3 itens numerados", () => {
    const r = criarTransacoesRecorrentes({
      ...base, dataInicio: "2026-11-10", tipoRecorrencia: "parcelado", parcelaAtual: 3, totalParcelas: 5,
    });
    expect(r.map((t) => t.parcelaAtual)).toEqual([3, 4, 5]);
    expect(r.map((t) => t.descricao)).toEqual(["Sofá", "Sofá", "Sofá"]);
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

let n = 0;
function tx(campos: Partial<Transacao>): Transacao {
  n += 1;
  return {
    id: `t${n}`, tipo: "despesa", tipoRecorrencia: "recorrente", descricao: "Aluguel", valor: 1500,
    data: "2026-11-01", categoriaId: "cat", subtipoId: null, contaId: "c1", cartaoId: null,
    parcelaAtual: 1, totalParcelas: 1, grupoParcelaId: "g", intervaloDias: null,
    criadoEm: `2026-11-01T10:00:${String(n).padStart(2, "0")}Z`, confirmada: false, ...campos,
  };
}

describe("completarSeriesMensais", () => {
  it("estende a série até 12 meses depois de hoje", () => {
    const r = completarSeriesMensais([tx({ data: "2026-11-01" })], "2026-11-01");
    expect(r).toHaveLength(13);
    expect(r[0].data).toBe("2026-11-01");
    expect(r[12].data).toBe("2027-11-01");
    expect(r.slice(1).every((t) => !t.confirmada && t.grupoParcelaId === "g")).toBe(true);
  });
  it("ocorrências de série no cartão nascem efetivadas", () => {
    const r = completarSeriesMensais([tx({ data: "2026-11-01", cartaoId: "k", confirmada: true })], "2026-11-01");
    expect(r.length).toBeGreaterThan(1);
    expect(r.every((t) => t.confirmada)).toBe(true);
  });
  it("não mexe em série sem pendente quando não foi pedida", () => {
    const lista = [tx({ confirmada: true })];
    expect(completarSeriesMensais(lista, "2026-11-01")).toEqual(lista);
  });
  it("continua a série pedida mesmo sem pendente e não repete o que já existe", () => {
    const lista = [tx({ confirmada: true })];
    const r = completarSeriesMensais(lista, "2026-11-01", ["g"]);
    expect(r.length).toBe(13);
    expect(completarSeriesMensais(r, "2026-11-01").length).toBe(13);
  });
  it("não leva campos do abastecimento para as novas", () => {
    const r = completarSeriesMensais([tx({ confirmada: true, litros: 40, kmRodados: 400, precoPorLitro: 5, foraDaReserva: true })], "2026-11-01", ["g"]);
    expect(r[1]).not.toHaveProperty("litros");
    expect(r[1]).not.toHaveProperty("foraDaReserva");
  });
  it("ignora recorrências que não são mensais", () => {
    const lista = [tx({ tipoRecorrencia: "recorrente_personalizado", intervaloDias: 30 })];
    expect(completarSeriesMensais(lista, "2026-11-01")).toEqual(lista);
  });
});
