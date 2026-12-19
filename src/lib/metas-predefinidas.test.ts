import { describe, it, expect } from "vitest";
import { calcularSalarioMensal, calcularValorMeta } from "@/lib/metas-predefinidas";
import { CATEGORIA_GUARDAR, CATEGORIA_LAZER } from "@/lib/categorias-ids";
import type { Categoria, DadosApp, Meta, Transacao } from "@/types";

const CAT_SAL = "cat-salario";
const categorias: Categoria[] = [
  { id: CAT_SAL, nome: "Salário", cor: "#000", icone: "x", tipo: "receita" },
  { id: CATEGORIA_GUARDAR, nome: "Guardar", cor: "#000", icone: "x", tipo: "ambos" },
  { id: CATEGORIA_LAZER, nome: "Lazer", cor: "#000", icone: "x", tipo: "despesa" },
];

function tx(p: Partial<Transacao>): Transacao {
  return {
    id: "t", tipo: "receita", tipoRecorrencia: "unica", descricao: "", valor: 0,
    data: "2026-01-05", categoriaId: CAT_SAL, subtipoId: null, contaId: "p1", cartaoId: null,
    parcelaAtual: 1, totalParcelas: 1, grupoParcelaId: null, intervaloDias: null,
    criadoEm: "", confirmada: true, ...p,
  };
}

function meta(nome: string): Meta {
  return {
    id: "m", nome, tipo: "padrao", ativo: true, valorAlvo: 0, valorAtual: 0, meses: 0,
    parcelaMensal: 0, dataInicio: "", dataFim: "", status: "em_andamento", receitasBase: [],
  };
}

function dados(transacoes: Transacao[], multiplicadores?: DadosApp["config"]["multiplicadores"]): DadosApp {
  return {
    transacoes, categorias,
    contas: [{ id: "p1", banco: "Poup", saldoInicial: 1000, tipo: "poupanca" }],
    cartoes: [], metas: [], ativosFii: [], produtosMercado: [], comprasMercado: [], calibragens: [], tecnicas: [],
    sessoesJiujitsu: [], treinosAcademia: [], seriesAcademia: [], execucoesTreino: [],
    config: { salario: 0, tema: "claro", moeda: "BRL", multiplicadores: multiplicadores as never },
  };
}

const salarios = [tx({ valor: 3000, data: "2026-01-05" }), tx({ valor: 5000, data: "2026-02-05" })];

describe("calcularSalarioMensal", () => {
  it("é a média das receitas por mês", () => {
    expect(calcularSalarioMensal(dados(salarios))).toBe(4000);
  });
  it("sem receitas devolve 0", () => {
    expect(calcularSalarioMensal(dados([]))).toBe(0);
  });
  it("com receitasBase vazio, ignora a categoria Guardar", () => {
    const d = dados([...salarios, tx({ valor: 9999, categoriaId: CATEGORIA_GUARDAR })]);
    expect(calcularSalarioMensal(d, [])).toBe(4000);
  });
  it("receitasBase nulo cai no padrão de categorias", () => {
    expect(calcularSalarioMensal(dados(salarios), null)).toBe(4000);
  });
  it("com receitasBase informado, usa só essas categorias", () => {
    const d = dados([...salarios, tx({ valor: 1000, categoriaId: "outra", data: "2026-01-06" })]);
    expect(calcularSalarioMensal(d, ["outra"])).toBe(1000);
  });
});

describe("calcularValorMeta", () => {
  it("Reserva de Emergencia: salário x multiplicador, atual = saldo da poupança", () => {
    const d = dados(
      [...salarios, tx({ valor: 500, data: "2026-02-10", categoriaId: "outra" })],
      { viverDeRenda: 200, reservaEmergencia: 6, guardarPorMes: 0.1, contaFixa: 0.6, lazer: 0.3 }
    );
    const r = calcularValorMeta(meta("Reserva de Emergencia"), d, "2026-11-29");
    expect(r).toEqual({ valorAlvo: 24000, valorAtualCalculado: 9500 });
  });
  it("sem multiplicadores usa os defaults", () => {
    const d = dados(salarios);
    expect(calcularValorMeta(meta("Viver de Renda"), d, "2026-11-29").valorAlvo).toBe(800000);
    expect(calcularValorMeta(meta("Guardar por Mes"), d, "2026-11-29").valorAlvo).toBe(400);
    expect(calcularValorMeta(meta("Conta Fixa"), d, "2026-11-29").valorAlvo).toBe(2400);
    expect(calcularValorMeta(meta("Lazer"), d, "2026-11-29").valorAlvo).toBe(1200);
  });
  it("salário 0 devolve valorAlvo 0 e atual null", () => {
    const r = calcularValorMeta(meta("Lazer"), dados([]), "2026-11-29");
    expect(r).toEqual({ valorAlvo: 0, valorAtualCalculado: null });
  });
  it("Lazer: soma despesas recorrentes/parceladas de lazer no mês de hoje, incluindo o dia 1º", () => {
    const d = dados([
      ...salarios,
      tx({ tipo: "despesa", tipoRecorrencia: "recorrente", categoriaId: CATEGORIA_LAZER, valor: 100, data: "2026-11-01" }),
      tx({ tipo: "despesa", tipoRecorrencia: "parcelado", categoriaId: CATEGORIA_LAZER, valor: 50, data: "2026-11-20" }),
      tx({ tipo: "despesa", tipoRecorrencia: "unica", categoriaId: CATEGORIA_LAZER, valor: 999, data: "2026-11-21" }),
      tx({ tipo: "despesa", tipoRecorrencia: "recorrente", categoriaId: CATEGORIA_LAZER, valor: 777, data: "2026-10-31" }),
    ]);
    expect(calcularValorMeta(meta("Lazer"), d, "2026-11-29").valorAtualCalculado).toBe(150);
  });
  it("Conta Fixa: soma todas as despesas recorrentes/parceladas do mês", () => {
    const d = dados([
      ...salarios,
      tx({ tipo: "despesa", tipoRecorrencia: "recorrente", categoriaId: "x", valor: 300, data: "2026-11-05" }),
    ]);
    expect(calcularValorMeta(meta("Conta Fixa"), d, "2026-11-29").valorAtualCalculado).toBe(300);
  });
  it("Guardar por Mes: soma transações da categoria Guardar no mês", () => {
    const d = dados([
      ...salarios,
      tx({ categoriaId: CATEGORIA_GUARDAR, valor: 250, data: "2026-11-03" }),
      tx({ categoriaId: CATEGORIA_GUARDAR, valor: 100, data: "2026-10-30" }),
    ]);
    expect(calcularValorMeta(meta("Guardar por Mes"), d, "2026-11-29").valorAtualCalculado).toBe(250);
  });
});

describe("metas personalizadas", () => {
  it("não calcula pelo nome: usa valorAlvo e valorAtual da própria meta", () => {
    const m = { ...meta("Lazer"), tipo: "personalizado" as const, valorAlvo: 500, valorAtual: 120 };
    expect(calcularValorMeta(m, dados(salarios), "2026-11-29")).toEqual({ valorAlvo: 500, valorAtualCalculado: 120 });
  });
  it("com conta vinculada, o atual é o saldo da conta", () => {
    const m = { ...meta("Viagem"), tipo: "personalizado" as const, valorAlvo: 5000, valorAtual: 1, contaId: "p1" };
    expect(calcularValorMeta(m, dados(salarios), "2026-11-29")).toEqual({ valorAlvo: 5000, valorAtualCalculado: 9000 });
  });
  it("conta vinculada que não existe mais cai no valorAtual da meta", () => {
    const m = { ...meta("Viagem"), tipo: "personalizado" as const, valorAlvo: 5000, valorAtual: 120, contaId: "sumiu" };
    expect(calcularValorMeta(m, dados(salarios), "2026-11-29").valorAtualCalculado).toBe(120);
  });
});
