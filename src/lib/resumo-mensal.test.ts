import { describe, it, expect } from "vitest";
import {
  totaisDoMes, variacaoPercentual, resumoMensal, proximasTransacoes, topCategoriasDespesa, ritmoDoMes,
} from "@/lib/resumo-mensal";
import { CATEGORIA_GUARDAR, CATEGORIA_TRANSFERENCIA } from "@/lib/categorias-ids";
import type { Categoria, Transacao } from "@/types";

const NOV = { mes: 10, ano: 2026 };

function tx(p: Partial<Transacao>): Transacao {
  return {
    id: "t", tipo: "despesa", tipoRecorrencia: "unica", descricao: "", valor: 0,
    data: "2026-11-05", categoriaId: "catA", subtipoId: null, contaId: "c1", cartaoId: null,
    parcelaAtual: 1, totalParcelas: 1, grupoParcelaId: null, intervaloDias: null,
    criadoEm: "", confirmada: true, ...p,
  };
}

const novembro: Transacao[] = [
  tx({ tipo: "receita", valor: 5000, data: "2026-11-05", categoriaId: "sal" }),
  tx({ tipo: "receita", valor: 300, data: "2026-11-20", categoriaId: "sal", confirmada: false }),
  tx({ valor: 1000, data: "2026-11-03", categoriaId: "catA" }),
  tx({ valor: 500, data: "2026-11-04", categoriaId: "catB" }),
  tx({ valor: 200, data: "2026-11-25", categoriaId: "catA", confirmada: false }),
  tx({ valor: 250, data: "2026-11-06", categoriaId: CATEGORIA_GUARDAR }),
  tx({ valor: 900, data: "2026-11-07", categoriaId: CATEGORIA_TRANSFERENCIA }),
  tx({ tipo: "receita", valor: 900, data: "2026-11-07", categoriaId: CATEGORIA_TRANSFERENCIA }),
];

describe("totaisDoMes", () => {
  it("soma qualquer confirmada, sem transferência, e separa o guardado", () => {
    expect(totaisDoMes(novembro, NOV)).toEqual({ receitas: 5300, despesas: 1950, guardado: 250 });
  });
  it("ignora transações de outros meses", () => {
    const out = [tx({ valor: 777, data: "2026-10-31" }), tx({ valor: 555, data: "2026-12-01" })];
    expect(totaisDoMes(out, NOV)).toEqual({ receitas: 0, despesas: 0, guardado: 0 });
  });
});

describe("variacaoPercentual", () => {
  it("calcula a variação relativa ao mês anterior", () => {
    expect(variacaoPercentual(150, 100)).toBe(50);
  });
  it("anterior zero dá 0", () => {
    expect(variacaoPercentual(100, 0)).toBe(0);
  });
  it("divisor sem módulo, como no web", () => {
    expect(variacaoPercentual(50, -100)).toBe(-150);
  });
});

describe("resumoMensal", () => {
  it("usa só confirmadas; quantidade e maior incluem transferências", () => {
    const r = resumoMensal(novembro, NOV, "2026-11-10");
    expect(r.receitas).toBe(5000);
    expect(r.despesas).toBe(1750);
    expect(r.quantidade).toBe(6);
    expect(r.maiorTransacao).toBe(5000);
    expect(r.percentualEconomia).toBe(65);
  });
  it("média diária divide pelo dia de hoje no mês atual", () => {
    expect(resumoMensal(novembro, NOV, "2026-11-10").mediaGastoDiario).toBe(175);
  });
  it("média diária divide pelos dias do mês em outro mês", () => {
    expect(resumoMensal(novembro, NOV, "2026-12-05").mediaGastoDiario).toBeCloseTo(1750 / 30, 6);
  });
  it("mês sem transações zera tudo, sem NaN", () => {
    const r = resumoMensal(novembro, { mes: 0, ano: 2030 }, "2026-11-10");
    expect(r).toEqual({
      receitas: 0, despesas: 0, quantidade: 0, mediaGastoDiario: 0, maiorTransacao: 0, percentualEconomia: 0,
    });
  });
});

describe("proximasTransacoes", () => {
  const pendentes = [
    tx({ id: "p0", data: "2026-11-02", confirmada: false }),
    tx({ id: "p1", data: "2026-11-10", confirmada: false }),
    tx({ id: "p2", data: "2026-11-20", confirmada: false }),
    tx({ id: "ok", data: "2026-11-15", confirmada: true }),
  ];
  it("no mês atual exclui pendentes antes de hoje e inclui hoje", () => {
    const r = proximasTransacoes(pendentes, NOV, "2026-11-10");
    expect(r.map((t) => t.id)).toEqual(["p1", "p2"]);
  });
  it("em outro mês inclui todas as pendentes, em ordem de data", () => {
    const r = proximasTransacoes(pendentes, NOV, "2026-12-05");
    expect(r.map((t) => t.id)).toEqual(["p0", "p1", "p2"]);
  });
  it("devolve no máximo 3", () => {
    const muitas = Array.from({ length: 7 }, (_, i) =>
      tx({ id: `m${i}`, data: `2026-11-${String(10 + i).padStart(2, "0")}`, confirmada: false })
    );
    expect(proximasTransacoes(muitas, NOV, "2026-11-10").map((t) => t.id)).toEqual(["m0", "m1", "m2"]);
  });
});

describe("topCategoriasDespesa", () => {
  const cat = (id: string, nome: string, cor: string): Categoria => ({ id, nome, cor, icone: "x", tipo: "despesa" });
  const categorias = [cat("catA", "Alimentação", "#111111"), cat("catB", "Transporte", "#222222")];

  it("ordena por valor, ignora transferência e calcula percentual do total", () => {
    const r = topCategoriasDespesa(novembro, categorias, NOV);
    expect(r.map((c) => [c.categoriaId, c.valor])).toEqual([
      ["catA", 1200],
      ["catB", 500],
      [CATEGORIA_GUARDAR, 250],
    ]);
    expect(r[0].percentual).toBeCloseTo((1200 / 1950) * 100, 6);
    expect(r[0].nome).toBe("Alimentação");
    expect(r[0].cor).toBe("#111111");
  });
  it("categoria inexistente vira Sem categoria com cor cinza", () => {
    const r = topCategoriasDespesa(novembro, categorias, NOV);
    expect(r[2].nome).toBe("Sem categoria");
    expect(r[2].cor).toBe("#6B7280");
  });
  it("respeita o limite", () => {
    expect(topCategoriasDespesa(novembro, categorias, NOV, 1)).toHaveLength(1);
  });
  it("mês sem despesas devolve lista vazia", () => {
    expect(topCategoriasDespesa([], categorias, NOV)).toEqual([]);
  });
});

describe("ritmoDoMes", () => {
  it("no mês corrente usa o dia de hoje e marca gasto acima do ritmo", () => {
    const r = ritmoDoMes({ receitas: 1000, despesas: 800 }, NOV, "2026-11-15");
    expect(r.diaAtual).toBe(15);
    expect(r.diasTotais).toBe(30);
    expect(r.fracaoGasta).toBeCloseTo(0.8);
    expect(r.status).toBe("acima");
  });
  it("gasto perto da fração do mês fica no ritmo", () => {
    expect(ritmoDoMes({ receitas: 1000, despesas: 520 }, NOV, "2026-11-15").status).toBe("no_ritmo");
  });
  it("gasto bem menor que o mês decorrido fica abaixo", () => {
    expect(ritmoDoMes({ receitas: 1000, despesas: 100 }, NOV, "2026-11-15").status).toBe("abaixo");
  });
  it("mês passado conta como inteiro e mês futuro como zero", () => {
    expect(ritmoDoMes({ receitas: 0, despesas: 0 }, NOV, "2026-12-03").diaAtual).toBe(30);
    expect(ritmoDoMes({ receitas: 0, despesas: 0 }, NOV, "2026-10-03").diaAtual).toBe(0);
  });
  it("sem receita não calcula fração gasta", () => {
    const r = ritmoDoMes({ receitas: 0, despesas: 50 }, NOV, "2026-11-15");
    expect(r.fracaoGasta).toBeNull();
    expect(r.status).toBe("sem_receita");
  });
});
