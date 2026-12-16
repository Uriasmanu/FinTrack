import { describe, it, expect } from "vitest";
import {
  saldoConta,
  saldoPorTipo,
  saldoCorrenteAte,
  saldoCorrenteAntesDoMes,
  variacaoSaldo,
  saldoContaAte,
  saldoPrevistoFimDoMes,
} from "@/lib/saldos";
import type { Conta, Transacao } from "@/types";

const corrente: Conta = { id: "c1", banco: "Banco", saldoInicial: 1000, tipo: "corrente" };
const poupanca: Conta = { id: "p1", banco: "Poup", saldoInicial: 500, tipo: "poupanca" };

function tx(p: Partial<Transacao>): Transacao {
  return {
    id: "t", tipo: "receita", tipoRecorrencia: "unica", descricao: "", valor: 0,
    data: "2026-11-10", categoriaId: "x", subtipoId: null, contaId: "c1", cartaoId: null,
    parcelaAtual: 1, totalParcelas: 1, grupoParcelaId: null, intervaloDias: null,
    criadoEm: "", confirmada: true, ...p,
  };
}

describe("saldoConta", () => {
  it("soma receitas e subtrai despesas confirmadas da conta", () => {
    const ts = [
      tx({ tipo: "receita", valor: 200 }),
      tx({ tipo: "despesa", valor: 50 }),
      tx({ tipo: "despesa", valor: 999, confirmada: false }),
    ];
    expect(saldoConta(corrente, ts)).toBe(1150);
  });
  it("ignora transações de outras contas", () => {
    expect(saldoConta(corrente, [tx({ contaId: "p1", valor: 300 })])).toBe(1000);
  });
  it("sem transações é o saldo inicial", () => {
    expect(saldoConta(corrente, [])).toBe(1000);
  });
  it("compra no cartão não move o saldo da conta vinculada", () => {
    expect(saldoConta(corrente, [tx({ tipo: "despesa", valor: 300, cartaoId: "cartao-1" })])).toBe(1000);
  });
});

describe("saldoPorTipo", () => {
  it("soma o saldo das contas do tipo", () => {
    const dados = { contas: [corrente, poupanca], transacoes: [tx({ contaId: "p1", valor: 100 })] };
    expect(saldoPorTipo(dados, "poupanca")).toBe(600);
  });
});

describe("saldoCorrenteAte", () => {
  it("considera só correntes, confirmadas e até a data limite", () => {
    const dados = {
      contas: [corrente, poupanca],
      transacoes: [
        tx({ valor: 100, data: "2026-11-15" }),
        tx({ valor: 777, data: "2026-11-16" }),
        tx({ valor: 555, confirmada: false }),
        tx({ valor: 333, contaId: "p1" }),
      ],
    };
    expect(saldoCorrenteAte(dados, "2026-11-15")).toBe(1100);
  });
});

describe("saldoCorrenteAntesDoMes", () => {
  it("inclui 31/out e exclui 01/nov quando o mês é novembro (índice 10)", () => {
    const dados = {
      contas: [corrente],
      transacoes: [tx({ valor: 10, data: "2026-10-31" }), tx({ valor: 20, data: "2026-11-01" })],
    };
    expect(saldoCorrenteAntesDoMes(dados, 10, 2026, "2026-11-29")).toBe(1010);
  });
  it("não considera transações futuras além de hoje", () => {
    const dados = { contas: [corrente], transacoes: [tx({ valor: 50, data: "2026-12-30" })] };
    expect(saldoCorrenteAntesDoMes(dados, 11, 2027, "2026-11-29")).toBe(1000);
  });
});

describe("variacaoSaldo", () => {
  it("calcula diferença e percentual", () => {
    expect(variacaoSaldo(1100, 1000)).toEqual({ diferenca: 100, percentual: 10 });
  });
  it("base próxima de zero dá percentual 0", () => {
    expect(variacaoSaldo(100, 0)).toEqual({ diferenca: 100, percentual: 0 });
  });
});

describe("saldoContaAte", () => {
  it("ignora não confirmadas e datas depois de hoje", () => {
    const ts = [
      tx({ valor: 100, data: "2026-11-29" }),
      tx({ tipo: "despesa", valor: 50, data: "2026-11-30" }),
      tx({ valor: 999, confirmada: false, data: "2026-11-01" }),
    ];
    expect(saldoContaAte(corrente, ts, "2026-11-29")).toBe(1100);
  });
  it("ignora compra no cartão", () => {
    const ts = [tx({ tipo: "despesa", valor: 500, data: "2026-11-20", cartaoId: "cartao-1" })];
    expect(saldoContaAte(corrente, ts, "2026-11-29")).toBe(1000);
  });
});

describe("saldoPrevistoFimDoMes", () => {
  const novembro = { mes: 10, ano: 2026 };
  it("soma confirmadas anteriores ao mês e todas as do mês, confirmadas ou não", () => {
    const ts = [
      tx({ tipo: "despesa", valor: 50, data: "2026-10-20" }),
      tx({ tipo: "despesa", valor: 10, data: "2026-10-25", confirmada: false }),
      tx({ valor: 200, data: "2026-11-05" }),
      tx({ tipo: "despesa", valor: 30, data: "2026-11-20", confirmada: false }),
    ];
    expect(saldoPrevistoFimDoMes(corrente, ts, novembro)).toBe(1120);
  });
  it("ignora meses posteriores e outras contas", () => {
    const ts = [
      tx({ valor: 999, data: "2026-12-01" }),
      tx({ valor: 777, data: "2026-11-05", contaId: "p1" }),
    ];
    expect(saldoPrevistoFimDoMes(corrente, ts, novembro)).toBe(1000);
  });
  it("ignora compra no cartão mesmo dentro do mês", () => {
    const ts = [tx({ tipo: "despesa", valor: 300, data: "2026-11-10", cartaoId: "cartao-1" })];
    expect(saldoPrevistoFimDoMes(corrente, ts, novembro)).toBe(1000);
  });
});
