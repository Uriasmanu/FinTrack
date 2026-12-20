import { describe, it, expect } from "vitest";
import {
  calcularDividendoEsperadoCarteira,
  calcularDyMedioCarteira,
  calcularTotalDividendosAnual,
  calcularTotalDividendosMensal,
  calcularValorCarteiraFii,
  dividendoEsperadoPorCota,
  dividendoEsperadoTotal,
  dividendoMensalAtual,
  dyAnualAtual,
  dyMensalAtual,
  precoAtualCota,
  precoMedioCota,
  quantidadeCotasAtual,
  rankingPorDy,
  ultimoDividendoPorCota,
  valorPosicao,
  variacaoDividendo,
  variacaoPrecoCota,
} from "@/lib/calculos-fii";
import type { AtivoFii, CompraFii, DividendoFii } from "@/types";

function compra(p: Partial<CompraFii>): CompraFii {
  return { id: "c", data: "2026-01-10", quantidadeCotas: 10, precoCota: 100, criadoEm: "2026-01-10T00:00:00Z", ...p };
}

function dividendo(p: Partial<DividendoFii>): DividendoFii {
  return { id: "d", competencia: "2026-10", dataRecebimento: "2026-10-15", valorPorCota: 1, criadoEm: "2026-10-15T00:00:00Z", ...p };
}

function ativo(p: Partial<AtivoFii>): AtivoFii {
  return { id: "a", ticker: "XPTO11", segmento: "tijolo", diaDividendo: 15, compras: [], dividendos: [], ativo: true, criadoEm: "", ...p };
}

describe("quantidadeCotasAtual e precoMedioCota", () => {
  it("soma as cotas e pondera só as compras com preço conhecido", () => {
    const a = ativo({
      compras: [
        compra({ id: "c1", quantidadeCotas: 10, precoCota: 100 }),
        compra({ id: "c2", quantidadeCotas: 5, precoCota: null }),
      ],
    });
    expect(quantidadeCotasAtual(a)).toBe(15);
    expect(precoMedioCota(a)).toBe(100);
  });
  it("devolve null quando nenhuma compra tem preço conhecido (cota antiga)", () => {
    const a = ativo({ compras: [compra({ id: "c1", quantidadeCotas: 5, precoCota: null })] });
    expect(precoMedioCota(a)).toBeNull();
    expect(valorPosicao(a)).toBeNull();
  });
  it("pondera corretamente duas compras com preços diferentes", () => {
    const a = ativo({
      compras: [compra({ id: "c1", quantidadeCotas: 10, precoCota: 100 }), compra({ id: "c2", quantidadeCotas: 10, precoCota: 120 })],
    });
    expect(precoMedioCota(a)).toBe(110);
    expect(valorPosicao(a)).toBe(20 * 110);
  });
});

describe("precoAtualCota e valorPosicao com preço atual editado", () => {
  it("usa o preço atual editado em vez do preço médio de compra", () => {
    const a = ativo({
      compras: [compra({ quantidadeCotas: 10, precoCota: 100 })],
      precoAtualCota: 130,
    });
    expect(precoAtualCota(a)).toBe(130);
    expect(valorPosicao(a)).toBe(1300);
  });
  it("cai pro preço médio de compra quando não há preço atual editado", () => {
    const a = ativo({ compras: [compra({ quantidadeCotas: 10, precoCota: 100 })] });
    expect(precoAtualCota(a)).toBe(100);
    expect(valorPosicao(a)).toBe(1000);
  });
  it("conhece a posição mesmo sem preço de compra conhecido (cota antiga), se o preço atual for informado", () => {
    const a = ativo({ compras: [compra({ quantidadeCotas: 5, precoCota: null })], precoAtualCota: 90 });
    expect(precoMedioCota(a)).toBeNull();
    expect(precoAtualCota(a)).toBe(90);
    expect(valorPosicao(a)).toBe(450);
  });
});

describe("dividendoEsperadoPorCota e dividendoEsperadoTotal", () => {
  it("usa o valor editado quando informado, mesmo que diferente do último dividendo", () => {
    const a = ativo({
      compras: [compra({ quantidadeCotas: 10, precoCota: 100 })],
      dividendos: [dividendo({ valorPorCota: 1 })],
      dividendoEsperadoPorCota: 1.5,
    });
    expect(dividendoEsperadoPorCota(a)).toBe(1.5);
    expect(dividendoEsperadoTotal(a)).toBe(15);
  });
  it("cai pro último dividendo registrado quando não há valor editado", () => {
    const a = ativo({
      compras: [compra({ quantidadeCotas: 10, precoCota: 100 })],
      dividendos: [dividendo({ valorPorCota: 0.8 })],
    });
    expect(dividendoEsperadoPorCota(a)).toBe(0.8);
    expect(dividendoEsperadoTotal(a)).toBe(8);
  });
  it("é 0 quando não há valor editado nem dividendo registrado", () => {
    expect(dividendoEsperadoPorCota(ativo({}))).toBe(0);
    expect(dividendoEsperadoTotal(ativo({}))).toBe(0);
  });
});

describe("dividendoMensalAtual, dyMensalAtual e dyAnualAtual", () => {
  it("usa o último dividendo por competência multiplicado pelas cotas atuais", () => {
    const a = ativo({
      compras: [compra({ quantidadeCotas: 10, precoCota: 100 })],
      dividendos: [dividendo({ id: "d1", competencia: "2026-09", valorPorCota: 0.8 }), dividendo({ id: "d2", competencia: "2026-10", valorPorCota: 1 })],
    });
    expect(ultimoDividendoPorCota(a)?.id).toBe("d2");
    expect(dividendoMensalAtual(a)).toBe(10);
    expect(dyMensalAtual(a)).toBeCloseTo(1, 5);
    expect(dyAnualAtual(a)).toBeCloseTo(12, 5);
  });
  it("sem dividendo ou sem preço conhecido, DY é null e dividendo mensal é 0", () => {
    expect(dividendoMensalAtual(ativo({}))).toBe(0);
    expect(dyMensalAtual(ativo({}))).toBeNull();
    const semPreco = ativo({ compras: [compra({ precoCota: null })], dividendos: [dividendo({})] });
    expect(dyMensalAtual(semPreco)).toBeNull();
  });
  it("usa o preço atual editado em vez do preço médio de compra", () => {
    const a = ativo({
      compras: [compra({ quantidadeCotas: 10, precoCota: 100 })],
      dividendos: [dividendo({ valorPorCota: 1 })],
      precoAtualCota: 50,
    });
    expect(dyMensalAtual(a)).toBeCloseTo(2, 5);
  });
});

describe("variacaoDividendo", () => {
  it("indisponível sem nenhum dividendo e primeira com só um", () => {
    expect(variacaoDividendo(ativo({}))).toEqual({ tipo: "indisponivel" });
    expect(variacaoDividendo(ativo({ dividendos: [dividendo({})] }))).toEqual({ tipo: "primeira" });
  });
  it("compara os dois últimos por competência e aponta subida", () => {
    const a = ativo({
      dividendos: [dividendo({ id: "d1", competencia: "2026-09", valorPorCota: 1 }), dividendo({ id: "d2", competencia: "2026-10", valorPorCota: 1.1 })],
    });
    const v = variacaoDividendo(a);
    expect(v.tipo).toBe("subiu");
  });
  it("queda de dividendo mês a mês", () => {
    const a = ativo({
      dividendos: [dividendo({ id: "d1", competencia: "2026-09", valorPorCota: 1 }), dividendo({ id: "d2", competencia: "2026-10", valorPorCota: 0.8 })],
    });
    expect(variacaoDividendo(a).tipo).toBe("desceu");
  });
});

describe("variacaoPrecoCota", () => {
  it("indisponível sem compra com preço e primeira com só uma", () => {
    expect(variacaoPrecoCota(ativo({ compras: [compra({ precoCota: null })] }))).toEqual({ tipo: "indisponivel" });
    expect(variacaoPrecoCota(ativo({ compras: [compra({})] }))).toEqual({ tipo: "primeira" });
  });
  it("ignora compras sem preço ao comparar as duas mais recentes", () => {
    const a = ativo({
      compras: [
        compra({ id: "c1", data: "2026-01-01", precoCota: 100 }),
        compra({ id: "c2", data: "2026-02-01", precoCota: null }),
        compra({ id: "c3", data: "2026-03-01", precoCota: 110 }),
      ],
    });
    expect(variacaoPrecoCota(a).tipo).toBe("subiu");
  });
  it("cota antiga sem preço (20 cotas) não entra na comparação; compara só as duas compras seguintes com preço (8 e 7)", () => {
    const a = ativo({
      compras: [
        compra({ id: "antiga", data: "2020-01-01", quantidadeCotas: 20, precoCota: null }),
        compra({ id: "c1", data: "2026-11-01", quantidadeCotas: 1, precoCota: 8 }),
        compra({ id: "c2", data: "2026-12-01", quantidadeCotas: 1, precoCota: 7 }),
      ],
    });
    expect(quantidadeCotasAtual(a)).toBe(22);
    const v = variacaoPrecoCota(a);
    expect(v).toMatchObject({ tipo: "desceu", anterior: 8, atual: 7 });
  });
});

describe("carteira", () => {
  it("soma só a posição conhecida e ignora ativo sem preço no DY médio", () => {
    const comPreco = ativo({
      id: "a1",
      compras: [compra({ quantidadeCotas: 10, precoCota: 100 })],
      dividendos: [dividendo({ valorPorCota: 1 })],
    });
    const semPreco = ativo({ id: "a2", compras: [compra({ quantidadeCotas: 5, precoCota: null })] });
    const ativos = [comPreco, semPreco];
    expect(calcularValorCarteiraFii(ativos)).toBe(1000);
    expect(calcularTotalDividendosMensal(ativos)).toBe(10);
    expect(calcularTotalDividendosAnual(ativos)).toBe(120);
    expect(calcularDyMedioCarteira(ativos)).toBeCloseTo(12, 5);
  });
  it("carteira vazia não quebra e devolve zero", () => {
    expect(calcularValorCarteiraFii([])).toBe(0);
    expect(calcularDyMedioCarteira([])).toBe(0);
  });
});

describe("rankingPorDy e calcularDividendoEsperadoCarteira", () => {
  const alto = ativo({ id: "alto", compras: [compra({ precoCota: 10 })], dividendos: [dividendo({ valorPorCota: 0.2 })] });
  const baixo = ativo({ id: "baixo", compras: [compra({ precoCota: 100 })], dividendos: [dividendo({ valorPorCota: 0.5 })] });
  const semDividendo = ativo({ id: "sem", compras: [compra({ precoCota: 50 })] });

  it("ordena pelo DY anual e descarta quem não tem DY", () => {
    expect(rankingPorDy([baixo, semDividendo, alto]).map((r) => r.ativo.id)).toEqual(["alto", "baixo"]);
  });
  it("soma o dividendo esperado de toda a carteira", () => {
    expect(calcularDividendoEsperadoCarteira([alto, baixo, semDividendo])).toBeCloseTo(7);
  });
});
