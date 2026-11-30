import { describe, it, expect } from "vitest";
import {
  autonomiaEstimada,
  CAPACIDADE_TANQUE_LITROS,
  configCarro,
  ehDespesaDeCombustivel,
  formatarConsumo,
  listarAbastecimentos,
  mediaPonderada,
  resumirCarro,
  statusCalibragem,
  tendenciaConsumo,
  type Abastecimento,
} from "@/lib/carro";
import { CATEGORIA_COMBUSTIVEL, CAT_TRANSPORTE as CATEGORIA_TRANSPORTE } from "@/lib/categorias-ids";
import type { Config, Transacao } from "@/types";

function abast(id: string, data: string, campos: Partial<Transacao> = {}): Transacao {
  return {
    id,
    tipo: "despesa",
    tipoRecorrencia: "unica",
    descricao: "Gasolina",
    valor: 200,
    data,
    categoriaId: CATEGORIA_COMBUSTIVEL,
    subtipoId: null,
    contaId: "c1",
    cartaoId: null,
    parcelaAtual: 1,
    totalParcelas: 1,
    grupoParcelaId: null,
    intervaloDias: null,
    criadoEm: `${data}T00:00:00Z`,
    confirmada: true,
    litros: 40,
    kmRodados: 480,
    ...campos,
  };
}

function ponto(consumoKm: number, litros = 40): Abastecimento {
  return {
    transacaoId: "x",
    data: "2026-01-01",
    valor: 200,
    litros,
    kmRodados: consumoKm * litros,
    consumo: consumoKm,
    precoPorLitro: 5,
    custoPorKm: 0.4,
  };
}

describe("carro", () => {
  it("só Despesa Confirmada de Combustível com Litros e Km é abastecimento", () => {
    const transacoes = [
      abast("a", "2026-11-01"),
      abast("b", "2026-11-16", { valor: 220, kmRodados: 440 }),
      abast("naoConfirmada", "2026-11-20", { confirmada: false }),
      abast("semKm", "2026-11-21", { kmRodados: undefined }),
      abast("outraCategoria", "2026-11-22", { categoriaId: CATEGORIA_TRANSPORTE }),
      abast("receita", "2026-11-23", { tipo: "receita" }),
    ];
    const lista = listarAbastecimentos(transacoes);
    expect(lista.map((a) => a.transacaoId)).toEqual(["a", "b"]);
    expect(lista.map((a) => a.consumo)).toEqual([12, 11]);
    expect(lista.map((a) => a.precoPorLitro)).toEqual([5, 5.5]);
    expect(lista[0].custoPorKm).toBeCloseTo(200 / 480, 6);
  });
  it("ehDespesaDeCombustivel exige despesa e a categoria Combustível", () => {
    expect(ehDespesaDeCombustivel({ tipo: "despesa", categoriaId: CATEGORIA_COMBUSTIVEL })).toBe(true);
    expect(ehDespesaDeCombustivel({ tipo: "receita", categoriaId: CATEGORIA_COMBUSTIVEL })).toBe(false);
    expect(ehDespesaDeCombustivel({ tipo: "despesa", categoriaId: CATEGORIA_TRANSPORTE })).toBe(false);
  });
  it("média ponderada é soma de Km sobre soma de Litros", () => {
    const lista = listarAbastecimentos([abast("a", "2026-11-01"), abast("b", "2026-11-16", { kmRodados: 440 })]);
    expect(mediaPonderada(lista)).toBeCloseTo(11.5, 6);
    expect(mediaPonderada([])).toBeNull();
  });
  it("tendência compara a média dos últimos 5 com a de todos os anteriores", () => {
    const base = [ponto(10)];
    const cincoMais = (c: number) => [...base, ...Array.from({ length: 5 }, () => ponto(c))];
    const subiu = tendenciaConsumo(cincoMais(12));
    expect(subiu).toMatchObject({ tipo: "subiu", atual: 12, anterior: 10 });
    if (subiu.tipo === "sem-base") throw new Error("inesperado");
    expect(subiu.percentual).toBeCloseTo(20, 6);
    expect(tendenciaConsumo(cincoMais(10.05)).tipo).toBe("estavel");
    expect(tendenciaConsumo(cincoMais(9)).tipo).toBe("desceu");
    expect(tendenciaConsumo([ponto(10), ponto(11), ponto(12), ponto(12), ponto(12)]).tipo).toBe("sem-base");
  });
  it("resumo: gráfico com os últimos 12 em ordem de data e média sobre todos", () => {
    const transacoes = Array.from({ length: 14 }, (_, i) =>
      abast(`t${i}`, `2026-10-${String(i + 1).padStart(2, "0")}`)
    );
    const r = resumirCarro(transacoes);
    expect(r.grafico).toHaveLength(12);
    expect(r.grafico[0].transacaoId).toBe("t2");
    expect(r.grafico[11].transacaoId).toBe("t13");
    expect(r.ultimo?.transacaoId).toBe("t13");
    expect(r.mediaGeral).toBeCloseTo(12, 6);
    expect(r.mediaUltimos).toBeCloseTo(12, 6);
  });
  it("resumo sem abastecimentos vem vazio", () => {
    const r = resumirCarro([]);
    expect(r.ultimo).toBeNull();
    expect(r.mediaUltimos).toBeNull();
    expect(r.mediaGeral).toBeNull();
    expect(r.grafico).toEqual([]);
    expect(r.tendencia).toEqual({ tipo: "sem-base" });
  });
  it("calibragem: conta da última registrada, em dia, vencendo hoje e atrasada", () => {
    const calibragens = [
      { id: "1", data: "2026-11-10" },
      { id: "2", data: "2026-11-20" },
    ];
    expect(statusCalibragem(calibragens, 15, "2026-11-30")).toEqual({ tipo: "em-dia", diasRestantes: 5, vence: "2026-12-05" });
    expect(statusCalibragem(calibragens, 15, "2026-12-05")).toEqual({ tipo: "em-dia", diasRestantes: 0, vence: "2026-12-05" });
    expect(statusCalibragem(calibragens, 15, "2026-12-10")).toEqual({ tipo: "atrasada", diasAtraso: 5, vence: "2026-12-05" });
    expect(statusCalibragem([], 15, "2026-12-10")).toEqual({ tipo: "sem-registro" });
  });
  it("autonomia com o tanque cheio é a capacidade vezes o consumo médio", () => {
    expect(CAPACIDADE_TANQUE_LITROS).toBe(47);
    expect(autonomiaEstimada(12)).toBe(564);
    expect(autonomiaEstimada(11.5)).toBe(541);
    expect(autonomiaEstimada(null)).toBeNull();
  });
  it("formata o consumo com uma casa e vírgula", () => {
    expect(formatarConsumo(11.5)).toBe("11,5 km/L");
    expect(formatarConsumo(12)).toBe("12,0 km/L");
  });
  it("config do carro aplica os padrões", () => {
    expect(configCarro({} as Config)).toEqual({ intervaloCalibragemDias: 15, horaLembrete: "09:00", lembretesAtivos: true });
    expect(configCarro({ intervaloCalibragemDias: 20, horaLembrete: "07:30", lembretesAtivos: false } as Config)).toEqual({
      intervaloCalibragemDias: 20,
      horaLembrete: "07:30",
      lembretesAtivos: false,
    });
  });
});
