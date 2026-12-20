import { describe, it, expect } from "vitest";
import { agruparPorCategoria, montarExtrato, filtrosValidos, type FiltrosTransacao } from "@/lib/extrato";
import type { Conta, Transacao } from "@/types";

const c1: Conta = { id: "c1", banco: "Itaú", saldoInicial: 1000, tipo: "corrente" };
const p1: Conta = { id: "p1", banco: "Poup", saldoInicial: 500, tipo: "poupanca" };
const t1: Conta = { id: "t1", banco: "VR", saldoInicial: 100, tipo: "ticket" };

function tx(p: Partial<Transacao>): Transacao {
  return {
    id: "t", tipo: "despesa", tipoRecorrencia: "unica", descricao: "", valor: 0,
    data: "2026-11-03", categoriaId: "catA", subtipoId: null, contaId: "c1", cartaoId: null,
    parcelaAtual: 1, totalParcelas: 1, grupoParcelaId: null, intervaloDias: null,
    criadoEm: "", confirmada: true, ...p,
  };
}

const transacoes: Transacao[] = [
  tx({ id: "a", tipo: "receita", valor: 200, data: "2026-10-20" }),
  tx({ id: "b", valor: 50, data: "2026-10-25", confirmada: false }),
  tx({ id: "n1", valor: 100, data: "2026-11-03", descricao: "Aluguel" }),
  tx({ id: "n2", tipo: "receita", valor: 500, data: "2026-11-03", descricao: "Salário", categoriaId: "catS", confirmada: false }),
  tx({ id: "n3", tipo: "receita", valor: 300, data: "2026-11-04", descricao: "Aporte", contaId: "p1" }),
  tx({ id: "n4", valor: 40, data: "2026-11-10", descricao: "Mercado", categoriaId: "catM" }),
];

const todos: FiltrosTransacao = {
  busca: "", tipo: "todos", categoriaId: "todas", contaId: "todas",
  dataInicio: "2026-11-01", dataFim: "2026-11-30",
};

const dados = { contas: [c1, p1, t1], transacoes };

describe("montarExtrato", () => {
  it("agrupa por dia, soma o saldo corrente e separa o confirmado", () => {
    const e = montarExtrato(dados, todos);
    expect(e.total).toBe(4);
    expect(e.dias.map((d) => d.data)).toEqual(["2026-11-03", "2026-11-04", "2026-11-10"]);
    const d3 = e.dias[0];
    expect(d3.saldoInicio).toBe(1150);
    expect(d3.itens.map((i) => i.saldoAcumulado)).toEqual([1050, 1550]);
    expect(d3.saldoFim).toBe(1550);
    expect(d3.saldoConfirmadoFim).toBe(1100);
    expect(d3.temPendente).toBe(true);
    expect(e.dias[2].temPendente).toBe(false);
    expect(e.saldoFinal).toBe(1510);
    expect(e.saldoConfirmadoFinal).toBe(1060);
  });
  it("transação de poupança aparece mas não altera o saldo", () => {
    const d4 = montarExtrato(dados, todos).dias[1];
    expect(d4.itens[0].transacao.id).toBe("n3");
    expect(d4.saldoInicio).toBe(1550);
    expect(d4.saldoFim).toBe(1550);
  });
  it("compra no cartão aparece no extrato mas não altera o saldo", () => {
    const comCartao = {
      contas: [c1],
      transacoes: [...transacoes, tx({ id: "n5", valor: 80, data: "2026-11-10", cartaoId: "cartao-1" })],
    };
    const e = montarExtrato(comCartao, todos);
    const dia = e.dias.find((d) => d.data === "2026-11-10")!;
    expect(dia.itens.map((i) => i.transacao.id)).toContain("n5");
    expect(e.saldoFinal).toBe(1510);
  });
  it("busca ignora maiúsculas e não muda o saldo inicial do período", () => {
    const e = montarExtrato(dados, { ...todos, busca: "ALUG" });
    expect(e.total).toBe(1);
    expect(e.dias[0].saldoInicio).toBe(1150);
    expect(e.dias[0].saldoFim).toBe(1050);
  });
  it("filtra por tipo e por categoria", () => {
    expect(montarExtrato(dados, { ...todos, tipo: "receita" }).total).toBe(2);
    const porCat = montarExtrato(dados, { ...todos, categoriaId: "catM" });
    expect(porCat.total).toBe(1);
    expect(porCat.saldoFinal).toBe(1110);
  });
  it("filtra por conta; poupança não tem saldo corrente", () => {
    expect(montarExtrato(dados, { ...todos, contaId: "c1" }).total).toBe(3);
    const poup = montarExtrato(dados, { ...todos, contaId: "p1" });
    expect(poup.total).toBe(1);
    expect(poup.saldoFinal).toBe(0);
  });
  it("respeita o fim do período", () => {
    expect(montarExtrato(dados, { ...todos, dataFim: "2026-11-04" }).total).toBe(3);
  });
  it("conta criada depois do início do período não entra no saldo inicial", () => {
    const nova: Conta = { id: "c2", banco: "Nova", saldoInicial: 300, tipo: "corrente", dataCriacao: "2026-11-15" };
    const e = montarExtrato({ contas: [c1, nova], transacoes: [] }, todos);
    expect(e.saldoFinal).toBe(1000);
  });
  it("sem itens devolve dias vazios e o saldo inicial", () => {
    const e = montarExtrato(dados, { ...todos, busca: "zzz" });
    expect(e.dias).toEqual([]);
    expect(e.total).toBe(0);
    expect(e.saldoFinal).toBe(1150);
    expect(e.saldoConfirmadoFinal).toBe(1200);
  });
});

describe("filtrosValidos", () => {
  const categorias = [{ id: "catA", nome: "A", cor: "#000", icone: "x", tipo: "despesa" as const }];

  it("mantém filtros que ainda apontam para conta e categoria existentes", () => {
    const f = { ...todos, contaId: "c1", categoriaId: "catA" };
    expect(filtrosValidos(f, [c1], categorias)).toEqual(f);
  });
  it("volta para todas quando a conta ou a categoria foi excluída", () => {
    const f = { ...todos, contaId: "excluida", categoriaId: "sumiu", busca: "x" };
    expect(filtrosValidos(f, [c1], categorias)).toEqual({ ...todos, busca: "x" });
  });
});

describe("agruparPorCategoria", () => {
  it("soma com sinal por categoria e ordena pelo maior movimento", () => {
    const grupos = agruparPorCategoria([
      tx({ id: "x1", valor: 30, categoriaId: "catM", data: "2026-11-02" }),
      tx({ id: "x2", valor: 20, categoriaId: "catM", data: "2026-11-05" }),
      tx({ id: "x3", tipo: "receita", valor: 500, categoriaId: "catS" }),
      tx({ id: "x4", tipo: "receita", valor: 10, categoriaId: "catM" }),
    ]);
    expect(grupos.map((g) => g.categoriaId)).toEqual(["catS", "catM"]);
    expect(grupos[1].total).toBe(-40);
    expect(grupos[1].transacoes.map((t) => t.id)).toEqual(["x2", "x4", "x1"]);
  });
});
