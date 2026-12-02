import { describe, it, expect } from "vitest";
import { classeVariacao, ROTULO_ORIGEM_COMPRA, textoPrecoBase, textoQuantidadeComprada, textoVariacao } from "@/lib/mercado-formato";
import { formatarMoeda } from "@/lib/calculos";
import type { PontoPreco, VariacaoPreco } from "@/lib/mercado-consulta";

const subiu: VariacaoPreco = { tipo: "subiu", atual: 44, anterior: 40, diferenca: 4, percentual: 10, dataAnterior: "2026-10-01" };

describe("mercado-formato", () => {
  it("preço por unidade base mostra moeda e unidade", () => {
    expect(textoPrecoBase(22.5, "kg")).toBe(`${formatarMoeda(22.5)}/kg`);
  });
  it("variação mostra seta e percentual com vírgula", () => {
    expect(textoVariacao(subiu)).toBe("▲ 10,0%");
    expect(textoVariacao({ ...subiu, tipo: "desceu", diferenca: -2, percentual: -4.6 })).toBe("▼ 4,6%");
    expect(textoVariacao({ ...subiu, tipo: "estavel", percentual: 0.4 })).toBe("= estável");
    expect(textoVariacao({ tipo: "primeira" })).toBe("primeira compra");
  });
  it("subiu é vermelho, desceu é verde e o resto é neutro", () => {
    expect(classeVariacao(subiu)).toBe("text-despesa");
    expect(classeVariacao({ ...subiu, tipo: "desceu" })).toBe("text-receita");
    expect(classeVariacao({ tipo: "primeira" })).toBe("text-suave");
  });
  it("rotula as origens", () => {
    expect(ROTULO_ORIGEM_COMPRA).toEqual({ ifood: "iFood", presencial: "Presencial", outra: "Outra" });
  });

  const pontoBase = {
    compraId: "a",
    data: "2026-10-01",
    origem: "presencial",
    precoPorUnidadeBase: 0,
  } as const;

  it("vendido por peso mostra o peso total da compra", () => {
    const ponto: PontoPreco = {
      ...pontoBase,
      dimensao: "massa",
      quantidadeBase: 2.114,
      valorPago: 57.04,
      itensOrigem: [{ embalagem: { valor: 2.114, unidade: "kg" }, quantidade: 1 }],
    };
    expect(textoQuantidadeComprada({ vendidoPorPeso: true }, ponto)).toBe("2,114 kg");
  });
  it("não vendido por peso com 1 item mostra a embalagem comprada", () => {
    const ponto: PontoPreco = {
      ...pontoBase,
      dimensao: "massa",
      quantidadeBase: 0.2,
      valorPago: 8,
      itensOrigem: [{ embalagem: { valor: 200, unidade: "g" }, quantidade: 1 }],
    };
    expect(textoQuantidadeComprada({}, ponto)).toBe("200 g");
  });
  it("não vendido por peso com quantidade > 1 mostra quantidade × embalagem", () => {
    const ponto: PontoPreco = {
      ...pontoBase,
      dimensao: "massa",
      quantidadeBase: 0.6,
      valorPago: 24,
      itensOrigem: [{ embalagem: { valor: 200, unidade: "g" }, quantidade: 3 }],
    };
    expect(textoQuantidadeComprada({}, ponto)).toBe("3 × 200 g");
  });
  it("mais de uma linha na compra cai para o total na unidade base", () => {
    const ponto: PontoPreco = {
      ...pontoBase,
      dimensao: "massa",
      quantidadeBase: 1.5,
      valorPago: 56,
      itensOrigem: [
        { embalagem: { valor: 500, unidade: "g" }, quantidade: 1 },
        { embalagem: { valor: 1, unidade: "kg" }, quantidade: 1 },
      ],
    };
    expect(textoQuantidadeComprada({}, ponto)).toBe("1,5 kg");
  });
});
