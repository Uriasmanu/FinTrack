import { describe, it, expect } from "vitest";
import { classeVariacao, ROTULO_ORIGEM_COMPRA, textoPrecoBase, textoVariacao } from "@/lib/mercado-formato";
import { formatarMoeda } from "@/lib/calculos";
import type { VariacaoPreco } from "@/lib/mercado-consulta";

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
});
