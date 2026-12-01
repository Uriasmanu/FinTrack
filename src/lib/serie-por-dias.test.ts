import { describe, it, expect } from "vitest";
import {
  aplicarIntervalo,
  completarSeriesPorDias,
  datasPorDias,
  intervaloSugerido,
  reagendarPendentesDeCombustivel,
} from "@/lib/serie-por-dias";
import { CATEGORIA_COMBUSTIVEL } from "@/lib/categorias-ids";
import type { Transacao } from "@/types";

let n = 0;
function tx(campos: Partial<Transacao>): Transacao {
  n += 1;
  return {
    id: `t${n}`, tipo: "despesa", tipoRecorrencia: "recorrente_personalizado", descricao: "Gasolina", valor: 200,
    data: "2026-12-01", categoriaId: CATEGORIA_COMBUSTIVEL, subtipoId: null, contaId: "c1", cartaoId: null,
    parcelaAtual: 1, totalParcelas: 1, grupoParcelaId: "g", intervaloDias: 14,
    criadoEm: `2026-12-01T10:00:${String(n).padStart(2, "0")}Z`, confirmada: false, ...campos,
  };
}

describe("datasPorDias", () => {
  it("vai de N em N dias até o limite, inclusive", () => {
    expect(datasPorDias("2026-12-01", 14, "2027-01-01")).toEqual(["2026-12-01", "2026-12-15", "2026-12-29"]);
    expect(datasPorDias("2026-12-01", 30, "2026-12-31")).toEqual(["2026-12-01", "2026-12-31"]);
  });
  it("sempre devolve ao menos a data inicial", () => {
    expect(datasPorDias("2026-12-01", 14, "2026-11-01")).toEqual(["2026-12-01"]);
  });
});

describe("completarSeriesPorDias", () => {
  it("estende a série até 3 meses depois de hoje", () => {
    const r = completarSeriesPorDias([tx({ data: "2026-12-01" })], "2026-12-01");
    expect(r.map((t) => t.data)).toEqual(["2026-12-01", "2026-12-15", "2026-12-29", "2027-01-12", "2027-01-26", "2027-02-09", "2027-02-23"]);
    expect(r.slice(1).every((t) => !t.confirmada && t.grupoParcelaId === "g" && t.intervaloDias === 14)).toBe(true);
  });
  it("não mexe em série sem pendente quando não foi pedida", () => {
    const lista = [tx({ confirmada: true })];
    expect(completarSeriesPorDias(lista, "2026-12-01")).toEqual(lista);
  });
  it("continua a série pedida mesmo sem pendente e não repete o que já existe", () => {
    const lista = [tx({ confirmada: true })];
    const r = completarSeriesPorDias(lista, "2026-12-01", ["g"]);
    expect(r.length).toBe(7);
    expect(completarSeriesPorDias(r, "2026-12-01").length).toBe(7);
  });
  it("não leva campos do abastecimento para as novas", () => {
    const r = completarSeriesPorDias([tx({ confirmada: true, litros: 40, kmRodados: 400, precoPorLitro: 5, foraDaReserva: true })], "2026-12-01", ["g"]);
    expect(r[1]).not.toHaveProperty("litros");
    expect(r[1]).not.toHaveProperty("foraDaReserva");
  });
  it("ignora recorrências que não são por dias", () => {
    const lista = [tx({ tipoRecorrencia: "recorrente" })];
    expect(completarSeriesPorDias(lista, "2026-12-01")).toEqual(lista);
  });
});

describe("reagendarPendentesDeCombustivel", () => {
  it("recontam as pendentes a partir da data real, sem mudar valor", () => {
    const a = tx({ id: "a", data: "2026-12-01", confirmada: true });
    const b = tx({ id: "b", data: "2026-12-15", valor: 210 });
    const c = tx({ id: "c", data: "2026-12-29" });
    const r = reagendarPendentesDeCombustivel([a, b, c], "a", "2026-12-04");
    expect(r.find((t) => t.id === "b")).toMatchObject({ data: "2026-12-18", valor: 210 });
    expect(r.find((t) => t.id === "c")?.data).toBe("2027-01-01");
    expect(r.find((t) => t.id === "a")?.data).toBe("2026-12-01");
  });
  it("não mexe em despesa que não é combustível", () => {
    const a = tx({ id: "a", categoriaId: "outra", confirmada: true });
    const b = tx({ id: "b", categoriaId: "outra", data: "2026-12-15" });
    expect(reagendarPendentesDeCombustivel([a, b], "a", "2026-12-04")).toEqual([a, b]);
  });
});

function abastecimento(data: string, extra: Partial<Transacao> = {}): Transacao {
  return tx({ tipoRecorrencia: "unica", grupoParcelaId: null, confirmada: true, data, litros: 40, kmRodados: 400, ...extra });
}

describe("intervaloSugerido", () => {
  const serie = tx({ id: "s", data: "2027-01-01", intervaloDias: 14, criadoEm: "2026-12-01T00:00:00Z" });
  const ciclos = [
    abastecimento("2026-10-01"), abastecimento("2026-10-14"), abastecimento("2026-10-28"), abastecimento("2026-11-10"),
  ];

  it("sugere a média arredondada de 3 ciclos quando difere do intervalo", () => {
    expect(intervaloSugerido([...ciclos, serie], undefined)).toEqual({ grupoId: "g", atual: 14, sugerido: 13 });
  });
  it("não sugere sem 3 ciclos válidos", () => {
    expect(intervaloSugerido([...ciclos.slice(0, 3), serie], undefined)).toBeNull();
  });
  it("ciclos fora da reserva não contam", () => {
    const lista = [...ciclos.slice(0, 3), abastecimento("2026-11-10", { foraDaReserva: true }), serie];
    expect(intervaloSugerido(lista, undefined)).toBeNull();
  });
  it("não sugere quando já é o intervalo", () => {
    expect(intervaloSugerido([...ciclos, { ...serie, intervaloDias: 13 }], undefined)).toBeNull();
  });
  it("respeita o 'agora não' até a média mudar", () => {
    expect(intervaloSugerido([...ciclos, serie], 13)).toBeNull();
    expect(intervaloSugerido([...ciclos, serie], 12)).toMatchObject({ sugerido: 13 });
  });
  it("sem série de combustível por dias não sugere", () => {
    expect(intervaloSugerido(ciclos, undefined)).toBeNull();
  });
});

describe("aplicarIntervalo", () => {
  it("troca as pendentes por 3 meses a partir do último abastecimento confirmado", () => {
    const conf = tx({ id: "c", data: "2026-12-01", confirmada: true, litros: 40, kmRodados: 400 });
    const pend = [tx({ id: "p1", data: "2026-12-15" }), tx({ id: "p2", data: "2026-12-29" })];
    const r = aplicarIntervalo([conf, ...pend], "g", 13, "2026-12-01", "2026-12-01");
    expect(r.find((t) => t.id === "c")).toEqual(conf);
    const novas = r.filter((t) => !t.confirmada);
    expect(novas.map((t) => t.data)).toEqual(["2026-12-14", "2026-12-27", "2027-01-09", "2027-01-22", "2027-02-04", "2027-02-17"]);
    expect(novas.every((t) => t.intervaloDias === 13 && t.valor === 200 && t.grupoParcelaId === "g")).toBe(true);
    expect(novas.some((t) => t.id === "p1")).toBe(false);
  });
  it("não mexe em outras séries", () => {
    const outra = tx({ id: "o", grupoParcelaId: "outro", data: "2026-12-20" });
    const r = aplicarIntervalo([tx({ confirmada: true }), outra], "g", 13, "2026-12-01", "2026-12-01");
    expect(r).toContainEqual(outra);
  });
});
