import { describe, it, expect } from "vitest";
import {
  autonomiaEstimada,
  cicloAtualDoTanque,
  ciclosDoTanque,
  nivelDoTanque,
  referenciaDoTanque,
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

describe("preço por litro guardado", () => {
  it("o abastecimento usa o preço guardado e, sem ele, calcula", () => {
    const lista = listarAbastecimentos([
      abast("a", "2026-11-01", { valor: 200, litros: 40, precoPorLitro: 4.999 }),
      abast("b", "2026-11-16", { valor: 220, litros: 40 }),
    ]);
    expect(lista.map((a) => a.precoPorLitro)).toEqual([4.999, 5.5]);
  });
});

describe("ciclos do tanque", () => {
  const seq = (...partes: [string, number, Partial<Transacao>?][]) =>
    partes.map(([data, km, extras], i) => abast(`t${i}`, data, { kmRodados: km, ...extras }));

  it("cada abastecimento a partir do segundo fecha um ciclo com dias e km", () => {
    const c = ciclosDoTanque(seq(["2026-11-01", 100], ["2026-11-15", 120], ["2026-11-27", 100]));
    expect(c).toEqual([
      { data: "2026-11-15", dias: 14, km: 120, ignorado: false },
      { data: "2026-11-27", dias: 12, km: 100, ignorado: false },
    ]);
  });
  it("o primeiro abastecimento sozinho não gera ciclo", () => {
    expect(ciclosDoTanque(seq(["2026-11-01", 100]))).toEqual([]);
    expect(ciclosDoTanque([])).toEqual([]);
  });
  it("marca como ignorado o ciclo que termina num abastecimento fora da reserva", () => {
    const c = ciclosDoTanque(seq(["2026-11-01", 100], ["2026-11-08", 60, { foraDaReserva: true }]));
    expect(c[0].ignorado).toBe(true);
  });
  it("abastecimentos no mesmo dia não geram ciclo de zero dia", () => {
    expect(ciclosDoTanque(seq(["2026-11-01", 100], ["2026-11-01", 20]))).toEqual([]);
  });
});

describe("referenciaDoTanque", () => {
  const ciclo = (dias: number, km: number, ignorado = false) => ({ data: "2026-11-01", dias, km, ignorado });
  it("média simples dos três últimos ciclos não ignorados", () => {
    const r = referenciaDoTanque([ciclo(20, 200), ciclo(14, 120), ciclo(14, 120), ciclo(12, 100)])!;
    expect(r.dias).toBeCloseTo(40 / 3, 6);
    expect(r.km).toBeCloseTo(340 / 3, 6);
  });
  it("não conta os ignorados e usa menos de três quando não há mais", () => {
    expect(referenciaDoTanque([ciclo(14, 120), ciclo(3, 30, true)])).toEqual({ dias: 14, km: 120 });
  });
  it("sem ciclo válido devolve null", () => {
    expect(referenciaDoTanque([])).toBeNull();
    expect(referenciaDoTanque([ciclo(3, 30, true)])).toBeNull();
  });
});

describe("nivelDoTanque", () => {
  const ref = { dias: 14, km: 120 };
  it("o que chegar primeiro manda e a atenção começa em 80%", () => {
    const n = nivelDoTanque(ref, { dias: 12, km: 70 });
    expect(n.fracao).toBeCloseTo(12 / 14, 6);
    expect(n.estado).toBe("atencao");
  });
  it("reserva a partir de 100%, por dias ou por km", () => {
    expect(nivelDoTanque(ref, { dias: 15, km: 10 }).estado).toBe("reserva");
    expect(nivelDoTanque(ref, { dias: 2, km: 125 }).estado).toBe("reserva");
  });
  it("tanque recém-abastecido está normal e com fração zero", () => {
    expect(nivelDoTanque(ref, { dias: 0, km: 0 })).toEqual({ fracao: 0, estado: "normal" });
  });
  it("referência zerada não gera divisão por zero", () => {
    const n = nivelDoTanque({ dias: 0, km: 120 }, { dias: 5, km: 60 });
    expect(n.fracao).toBeCloseTo(0.5, 6);
    expect(nivelDoTanque({ dias: 0, km: 0 }, { dias: 5, km: 60 })).toEqual({ fracao: 0, estado: "normal" });
  });
});

describe("cicloAtualDoTanque", () => {
  it("conta os dias desde o último abastecimento", () => {
    expect(cicloAtualDoTanque("2026-11-20", "2026-11-30")).toEqual({ dias: 10 });
  });
  it("sem abastecimento devolve null", () => {
    expect(cicloAtualDoTanque(null, "2026-11-30")).toBeNull();
  });
});

describe("hodômetro no abastecimento", () => {
  const hod = (id: string, data: string, km: number, extras: Partial<Transacao> = {}) =>
    abast(id, data, { kmRodados: undefined, kmHodometro: km, ...extras });

  it("os km rodados são a diferença para o hodômetro do abastecimento anterior", () => {
    const lista = listarAbastecimentos([hod("a", "2026-11-01", 48000), hod("b", "2026-11-16", 48480), hod("c", "2026-12-01", 48920, { litros: 40 })]);
    expect(lista.map((a) => a.transacaoId)).toEqual(["b", "c"]);
    expect(lista.map((a) => a.kmRodados)).toEqual([480, 440]);
    expect(lista[0].consumo).toBe(12);
    expect(lista[1].consumo).toBe(11);
  });
  it("o primeiro abastecimento com hodômetro não tem consumo, mas fecha o ciclo do tanque seguinte", () => {
    const transacoes = [hod("a", "2026-11-01", 48000), hod("b", "2026-11-15", 48400)];
    expect(listarAbastecimentos(transacoes).map((a) => a.transacaoId)).toEqual(["b"]);
    expect(ciclosDoTanque(transacoes)).toEqual([{ data: "2026-11-15", dias: 14, km: 400, ignorado: false }]);
  });
  it("hodômetro menor que o anterior (erro de digitação) não gera km negativo", () => {
    const lista = listarAbastecimentos([hod("a", "2026-11-01", 48000), hod("b", "2026-11-16", 47000)]);
    expect(lista).toEqual([]);
  });
  it("abastecimento antigo com km rodados continua valendo", () => {
    const lista = listarAbastecimentos([abast("a", "2026-11-01"), hod("b", "2026-11-16", 48000)]);
    expect(lista.map((a) => a.transacaoId)).toEqual(["a"]);
  });
});
