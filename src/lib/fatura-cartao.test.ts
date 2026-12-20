import { describe, it, expect } from "vitest";
import {
  cicloDoCartao,
  vencimentoDoCiclo,
  totalComprasNoCiclo,
  faturaAberta,
  montarPagamentoFatura,
  gerarPagamentosFaturas,
} from "@/lib/fatura-cartao";
import { CATEGORIA_TRANSFERENCIA } from "@/lib/categorias-ids";
import type { Cartao, Transacao } from "@/types";

const cartao: Cartao = {
  id: "cartao-1",
  nome: "Nubank",
  bandeira: "Mastercard",
  limite: 2000,
  diaFechamento: 1,
  diaVencimento: 10,
  contaId: "conta-1",
};

function tx(p: Partial<Transacao>): Transacao {
  return {
    id: "t", tipo: "despesa", tipoRecorrencia: "unica", descricao: "", valor: 0,
    data: "2026-11-10", categoriaId: "x", subtipoId: null, contaId: "conta-1", cartaoId: "cartao-1",
    parcelaAtual: 1, totalParcelas: 1, grupoParcelaId: null, intervaloDias: null,
    criadoEm: "", confirmada: true, ...p,
  };
}

describe("cicloDoCartao", () => {
  it("fechamento dia 1: ciclo vai do dia 2 ao dia 1 do mês seguinte", () => {
    expect(cicloDoCartao(cartao, "2026-11-15")).toEqual({ inicio: "2026-11-02", fim: "2026-12-01" });
  });
  it("data igual ao dia de fechamento entra no ciclo que termina nela", () => {
    expect(cicloDoCartao(cartao, "2026-11-01")).toEqual({ inicio: "2026-10-02", fim: "2026-11-01" });
  });
  it("atravessa o ano", () => {
    expect(cicloDoCartao(cartao, "2026-12-15")).toEqual({ inicio: "2026-12-02", fim: "2027-01-01" });
  });
  it("fechamento dia 31 é limitado ao fim de meses curtos", () => {
    const c: Cartao = { ...cartao, diaFechamento: 31 };
    expect(cicloDoCartao(c, "2026-02-10")).toEqual({ inicio: "2026-02-01", fim: "2026-02-28" });
  });
});

describe("vencimentoDoCiclo", () => {
  it("vencimento depois do fechamento: mesmo mês do fim do ciclo", () => {
    expect(vencimentoDoCiclo(cartao, "2026-12-01")).toBe("2026-12-10");
  });
  it("vencimento antes ou igual ao fechamento: mês seguinte ao fim do ciclo", () => {
    const c: Cartao = { ...cartao, diaFechamento: 25, diaVencimento: 5 };
    expect(vencimentoDoCiclo(c, "2026-11-25")).toBe("2026-12-05");
  });
});

describe("totalComprasNoCiclo", () => {
  it("soma só despesas do cartão dentro do ciclo, efetivadas ou não", () => {
    const ciclo = { inicio: "2026-11-02", fim: "2026-12-01" };
    const ts = [
      tx({ valor: 100, data: "2026-11-10" }),
      tx({ valor: 200, data: "2026-12-01" }),
      tx({ valor: 999, data: "2026-12-02" }),
      tx({ valor: 50, confirmada: false, data: "2026-11-15" }),
      tx({ valor: 999, cartaoId: "outro-cartao", data: "2026-11-15" }),
      tx({ valor: 999, tipo: "receita", data: "2026-11-15" }),
    ];
    expect(totalComprasNoCiclo(cartao.id, ts, ciclo)).toBe(350);
  });
});

describe("faturaAberta", () => {
  it("soma as compras do ciclo que contém hoje", () => {
    const ts = [tx({ valor: 150, data: "2026-11-20" }), tx({ valor: 999, data: "2026-10-20" })];
    expect(faturaAberta(cartao, ts, "2026-11-25")).toBe(150);
  });
});

describe("montarPagamentoFatura", () => {
  it("monta uma despesa não confirmada na conta do cartão, categoria Transferência", () => {
    const pagamento = montarPagamentoFatura(cartao, 300, "2026-12-10");
    expect(pagamento).toMatchObject({
      tipo: "despesa",
      valor: 300,
      data: "2026-12-10",
      contaId: "conta-1",
      cartaoId: null,
      categoriaId: CATEGORIA_TRANSFERENCIA,
      confirmada: false,
      pagamentoFaturaCartaoId: "cartao-1",
    });
  });
});

describe("gerarPagamentosFaturas", () => {
  const ids = { novoId: () => "novo-id", agora: "2026-12-05T00:00:00.000Z" };

  it("gera o pagamento do ciclo fechado cujo vencimento já chegou", () => {
    const transacoes = [tx({ valor: 100, data: "2026-11-10" })];
    const novas = gerarPagamentosFaturas({ cartoes: [cartao], transacoes }, "2026-12-10", ids);
    expect(novas).toEqual([
      expect.objectContaining({ valor: 100, data: "2026-12-10", pagamentoFaturaCartaoId: "cartao-1" }),
    ]);
  });

  it("não gera antes do vencimento chegar", () => {
    const transacoes = [tx({ valor: 100, data: "2026-11-10" })];
    const novas = gerarPagamentosFaturas({ cartoes: [cartao], transacoes }, "2026-12-09", ids);
    expect(novas).toEqual([]);
  });

  it("não duplica um pagamento já gerado", () => {
    const transacoes = [
      tx({ valor: 100, data: "2026-11-10" }),
      tx({ valor: 100, data: "2026-12-10", cartaoId: null, pagamentoFaturaCartaoId: "cartao-1", tipo: "despesa" }),
    ];
    const novas = gerarPagamentosFaturas({ cartoes: [cartao], transacoes }, "2026-12-15", ids);
    expect(novas).toEqual([]);
  });

  it("não gera fatura de ciclo fechado sem compras", () => {
    const novas = gerarPagamentosFaturas({ cartoes: [cartao], transacoes: [] }, "2026-12-10", ids);
    expect(novas).toEqual([]);
  });
});
