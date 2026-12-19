import { describe, expect, it } from "vitest";
import {
  CATALOGO_APARELHOS,
  criarTreino,
  editarTreino,
  fadigaPorGrupo,
  nivelPorQuantidade,
  nomeTreinoDuplicado,
  registrarSerie,
  removerSerie,
  removerTreino,
} from "@/lib/academia";
import type { SerieAcademia, TreinoAcademia } from "@/types";

const SUPINO = CATALOGO_APARELHOS.find((a) => a.id === "supino-reto")!;
const PUXADA = CATALOGO_APARELHOS.find((a) => a.id === "puxada-frente")!;

describe("treinos", () => {
  it("cria treino com aparelhos", () => {
    const r = criarTreino([], { nome: "Treino A", aparelhoIds: [SUPINO.id] }, "t1");
    expect(r).toEqual([{ id: "t1", nome: "Treino A", aparelhoIds: [SUPINO.id] }]);
  });

  it("recusa treino sem aparelhos", () => {
    expect(criarTreino([], { nome: "Treino A", aparelhoIds: [] }, "t1")).toBe("sem_aparelhos");
  });

  it("recusa nome duplicado, ignorando maiúsculas e espaços", () => {
    const treinos: TreinoAcademia[] = [{ id: "t1", nome: "Treino A", aparelhoIds: [SUPINO.id] }];
    expect(criarTreino(treinos, { nome: "  treino a  ", aparelhoIds: [PUXADA.id] }, "t2")).toBe("duplicado");
  });

  it("edita treino existente", () => {
    const treinos: TreinoAcademia[] = [{ id: "t1", nome: "Treino A", aparelhoIds: [SUPINO.id] }];
    const r = editarTreino(treinos, "t1", { nome: "Treino A — Peito", aparelhoIds: [SUPINO.id, PUXADA.id] });
    expect(r).toEqual([{ id: "t1", nome: "Treino A — Peito", aparelhoIds: [SUPINO.id, PUXADA.id] }]);
  });

  it("remove treino", () => {
    const treinos: TreinoAcademia[] = [{ id: "t1", nome: "Treino A", aparelhoIds: [SUPINO.id] }];
    expect(removerTreino(treinos, "t1")).toEqual([]);
  });

  it("nomeTreinoDuplicado ignora o próprio id ao editar", () => {
    const treinos: TreinoAcademia[] = [{ id: "t1", nome: "Treino A", aparelhoIds: [SUPINO.id] }];
    expect(nomeTreinoDuplicado(treinos, "Treino A", "t1")).toBe(false);
  });
});

describe("séries", () => {
  it("registra e remove série", () => {
    const comSerie = registrarSerie([], { treinoId: "t1", aparelhoId: SUPINO.id, data: "2026-12-19", carga: 40, reps: 10, serie: 1 }, "s1", "2026-12-19T10:00:00Z");
    expect(comSerie).toEqual([
      { id: "s1", treinoId: "t1", aparelhoId: SUPINO.id, data: "2026-12-19", carga: 40, reps: 10, serie: 1, criadoEm: "2026-12-19T10:00:00Z" },
    ]);
    expect(removerSerie(comSerie, "s1")).toEqual([]);
  });
});

describe("nivelPorQuantidade", () => {
  it("classifica as faixas de fadiga", () => {
    expect(nivelPorQuantidade(0)).toBe(0);
    expect(nivelPorQuantidade(1)).toBe(1);
    expect(nivelPorQuantidade(6)).toBe(1);
    expect(nivelPorQuantidade(7)).toBe(2);
    expect(nivelPorQuantidade(12)).toBe(2);
    expect(nivelPorQuantidade(13)).toBe(3);
  });
});

function serie(parcial: Partial<SerieAcademia>): SerieAcademia {
  return {
    id: "s", treinoId: "t1", aparelhoId: SUPINO.id, data: "2026-12-19", carga: 40, reps: 10, serie: 1, criadoEm: "2026-12-19T00:00:00Z",
    ...parcial,
  };
}

describe("fadigaPorGrupo", () => {
  it("conta séries dentro da janela de dias e ignora as de fora", () => {
    const series = [
      serie({ id: "a", data: "2026-12-19" }), // hoje
      serie({ id: "b", data: "2026-12-17" }), // 2 dias atrás, dentro
      serie({ id: "c", data: "2026-12-16" }), // 3 dias atrás, fora (janela de 3)
      serie({ id: "d", data: "2026-12-20" }), // data futura, fora
    ];
    const r = fadigaPorGrupo(series, "2026-12-19");
    expect(r.peito).toBe(1); // 2 séries dentro da janela -> nível baixa
  });

  it("ignora série de aparelho que não existe mais no catálogo", () => {
    const series = [serie({ aparelhoId: "nao-existe" })];
    const r = fadigaPorGrupo(series, "2026-12-19");
    expect(r.peito).toBe(0);
  });

  it("soma séries de aparelhos diferentes do mesmo grupo", () => {
    const series = Array.from({ length: 8 }, (_, i) => serie({ id: `s${i}`, aparelhoId: PUXADA.id, data: "2026-12-19" }));
    const r = fadigaPorGrupo(series, "2026-12-19");
    expect(r.costas).toBe(2); // 8 séries -> média
  });
});
