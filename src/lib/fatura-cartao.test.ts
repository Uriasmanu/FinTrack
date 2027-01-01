import { describe, it, expect } from "vitest";
import {
  cicloDoCartao,
  vencimentoDoCiclo,
  totalComprasNoCiclo,
  faturaAberta,
  montarPagamentoFatura,
  sincronizarPagamentosFaturas,
  limiteUtilizado,
  limiteDisponivel,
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

describe("sincronizarPagamentosFaturas", () => {
  const ids = { novoId: () => "novo-id", agora: "2026-12-05T00:00:00.000Z" };
  const pagamento = (p: Partial<Transacao>) =>
    tx({ cartaoId: null, pagamentoFaturaCartaoId: "cartao-1", data: "2026-12-10", vencimentoFatura: "2026-12-10", valor: 100, confirmada: false, ...p });

  it("cria a despesa da fatura pendente no vencimento, mesmo antes dele chegar", () => {
    const r = sincronizarPagamentosFaturas([cartao], [tx({ valor: 100, data: "2026-11-10" })], ids);
    expect(r).toHaveLength(2);
    expect(r[1]).toEqual(
      expect.objectContaining({ valor: 100, data: "2026-12-10", confirmada: false, pagamentoFaturaCartaoId: "cartao-1" })
    );
  });

  it("cria uma fatura por vencimento, inclusive de parcelas futuras", () => {
    const compras = [tx({ id: "a", valor: 100, data: "2026-11-10" }), tx({ id: "b", valor: 100, data: "2026-12-10" })];
    const r = sincronizarPagamentosFaturas([cartao], compras, ids).filter((t) => t.pagamentoFaturaCartaoId);
    expect(r.map((t) => t.data)).toEqual(["2026-12-10", "2027-01-10"]);
  });

  it("atualiza o valor da fatura pendente quando entra outra compra no ciclo", () => {
    const compras = [tx({ id: "a", valor: 100, data: "2026-11-10" }), tx({ id: "b", valor: 50, data: "2026-11-20" })];
    const r = sincronizarPagamentosFaturas([cartao], [...compras, pagamento({ id: "p" })], ids);
    expect(r.find((t) => t.id === "p")!.valor).toBe(150);
    expect(r).toHaveLength(3);
  });

  it("não mexe na fatura já efetivada", () => {
    const r = sincronizarPagamentosFaturas(
      [cartao],
      [tx({ valor: 300, data: "2026-11-10" }), pagamento({ id: "p", confirmada: true })],
      ids
    );
    expect(r.find((t) => t.id === "p")!.valor).toBe(100);
    expect(r).toHaveLength(2);
  });

  it("efetivar em outra data não gera uma nova fatura pendente", () => {
    const lista = [tx({ valor: 100, data: "2026-11-10" }), pagamento({ id: "p", confirmada: true, data: "2026-12-20" })];
    expect(sincronizarPagamentosFaturas([cartao], lista, ids)).toBe(lista);
  });

  it("fatura antiga paga em outra data, sem vencimento gravado, também não duplica", () => {
    const antiga = pagamento({ id: "p", confirmada: true, data: "2026-12-20", vencimentoFatura: undefined });
    const r = sincronizarPagamentosFaturas([cartao], [tx({ valor: 100, data: "2026-11-10" }), antiga], ids);
    expect(r).toHaveLength(2);
    expect(r.find((t) => t.id === "p")!.vencimentoFatura).toBe("2026-12-10");
  });

  it("descarta fatura pendente repetida quando o vencimento já foi pago", () => {
    const paga = pagamento({ id: "paga", confirmada: true, data: "2026-12-20", vencimentoFatura: undefined });
    const repetida = pagamento({ id: "repetida" });
    const r = sincronizarPagamentosFaturas([cartao], [tx({ valor: 100, data: "2026-11-10" }), paga, repetida], ids);
    expect(r.map((x) => x.id)).not.toContain("repetida");
    expect(r.map((x) => x.id)).toContain("paga");
  });

  it("remove a fatura pendente quando não sobra compra no ciclo", () => {
    const r = sincronizarPagamentosFaturas([cartao], [pagamento({ id: "p" })], ids);
    expect(r).toEqual([]);
  });

  it("não altera nada quando já está em dia", () => {
    const lista = [tx({ valor: 100, data: "2026-11-10" }), pagamento({ id: "p" })];
    expect(sincronizarPagamentosFaturas([cartao], lista, ids)).toBe(lista);
  });
});

describe("limite do cartão", () => {
  const parcelas = [
    tx({ id: "a", valor: 100, data: "2026-11-10" }),
    tx({ id: "b", valor: 100, data: "2026-12-10" }),
    tx({ id: "c", valor: 100, data: "2027-01-10" }),
  ];

  it("desconta na hora o total da compra parcelada, inclusive as parcelas futuras", () => {
    expect(limiteUtilizado(cartao, parcelas)).toBe(300);
    expect(limiteDisponivel(cartao, parcelas)).toBe(1700);
  });

  it("devolve o limite das parcelas cuja fatura já foi efetivada", () => {
    const paga = tx({ id: "p", cartaoId: null, pagamentoFaturaCartaoId: "cartao-1", data: "2026-12-20", vencimentoFatura: "2026-12-10", valor: 100 });
    expect(limiteDisponivel(cartao, [...parcelas, paga])).toBe(1800);
  });

  it("não desconta as contas que se repetem todo mês, mas mantém na fatura", () => {
    const assinatura = tx({ id: "r", valor: 50, data: "2026-11-10", tipoRecorrencia: "recorrente" });
    expect(limiteUtilizado(cartao, [...parcelas, assinatura])).toBe(300);
    expect(faturaAberta(cartao, [assinatura], "2026-11-10")).toBe(50);
  });

  it("ignora compras de outro cartão", () => {
    expect(limiteUtilizado(cartao, [tx({ cartaoId: "outro", valor: 500 })])).toBe(0);
  });
});
