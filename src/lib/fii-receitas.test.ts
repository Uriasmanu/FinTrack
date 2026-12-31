import { describe, expect, it } from "vitest";
import { sincronizarReceitasDividendos } from "@/lib/fii-receitas";
import type { AtivoFii, Conta, Transacao } from "@/types";

const contas: Conta[] = [{ id: "c1", banco: "Banco", saldoInicial: 0, tipo: "investimento" }];

function ativo(extra: Partial<AtivoFii> = {}): AtivoFii {
  return {
    id: "f1", ticker: "XPML11", segmento: "tijolo", diaDividendo: 23, ativo: true, criadoEm: "",
    compras: [{ id: "cp", data: "2026-10-01", quantidadeCotas: 10, precoCota: 100, criadoEm: "" }],
    dividendos: [], dividendoEsperadoPorCota: 0.9, ...extra,
  };
}

let n = 0;
const ids = { novoId: () => `t${++n}`, agora: "2026-12-23T00:00:00Z" };
const rodar = (ativosFii: AtivoFii[], transacoes: Transacao[] = [], hoje = "2026-12-23") =>
  sincronizarReceitasDividendos({ ativosFii, transacoes, contas }, hoje, ids);

describe("sincronizarReceitasDividendos", () => {
  it("cria a receita pendente no dia do dividendo", () => {
    const [receita] = rodar([ativo()]).transacoes;
    expect(receita).toMatchObject({ tipo: "receita", valor: 9, data: "2026-12-23", contaId: "c1", confirmada: false });
  });

  it("não cria antes do dia", () => {
    expect(rodar([ativo()], [], "2026-12-22").transacoes).toEqual([]);
  });

  it("não duplica nem recria a receita apagada", () => {
    const primeira = rodar([ativo()]);
    expect(rodar(primeira.ativosFii, primeira.transacoes).transacoes).toHaveLength(1);
    expect(rodar(primeira.ativosFii, []).transacoes).toEqual([]);
  });

  it("atualiza a estimativa pendente com o dividendo real", () => {
    const primeira = rodar([ativo()]);
    const real = { id: "d1", competencia: "2026-12", dataRecebimento: "2026-12-23", valorPorCota: 1, criadoEm: "" };
    const depois = rodar([{ ...primeira.ativosFii[0], dividendos: [real] }], primeira.transacoes);
    expect(depois.transacoes).toHaveLength(1);
    expect(depois.transacoes[0]).toMatchObject({ valor: 10, dividendoFiiId: "d1" });
  });

  it("pega no começo do mês o dividendo do fim do mês anterior", () => {
    expect(rodar([ativo({ diaDividendo: 30 })], [], "2027-01-03").transacoes.map((t) => t.data)).toEqual(["2026-12-30"]);
  });
});
