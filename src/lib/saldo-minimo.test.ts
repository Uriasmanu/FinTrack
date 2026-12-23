import { describe, expect, it } from "vitest";
import { avisoSaldoMinimo, saldoProjetado } from "@/lib/saldo-minimo";
import type { Conta, Transacao } from "@/types";

const conta: Conta = { id: "c1", banco: "Banco", saldoInicial: 700, tipo: "corrente", saldoMinimo: 500 };

function despesa(valor: number, data = "2026-12-10", extra: Partial<Transacao> = {}) {
  return { tipo: "despesa" as const, valor, data, contaId: "c1", cartaoId: null, ...extra };
}

describe("saldoProjetado", () => {
  it("conta o mês inteiro e os meses anteriores, mas não os seguintes", () => {
    const movimentos = [despesa(50, "2026-11-10"), despesa(100, "2026-12-31"), despesa(400, "2027-01-01")];
    expect(saldoProjetado(conta, movimentos, "2026-12-05")).toBe(550);
  });
});

describe("avisoSaldoMinimo", () => {
  it("avisa quando o projetado cai abaixo do mínimo", () => {
    expect(avisoSaldoMinimo(conta, [despesa(220)], "2026-12-10")).toContain("faltam");
  });

  it("não avisa quando fica exatamente no mínimo", () => {
    expect(avisoSaldoMinimo(conta, [despesa(200)], "2026-12-10")).toBeNull();
  });

  it("ignora conta sem mínimo e compra no cartão", () => {
    expect(avisoSaldoMinimo(conta, [despesa(300, "2026-12-10", { cartaoId: "k" })], "2026-12-10")).toBeNull();
    expect(avisoSaldoMinimo({ ...conta, saldoMinimo: undefined }, [despesa(900)], "2026-12-10")).toBeNull();
  });
});
