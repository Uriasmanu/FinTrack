import { describe, expect, it } from "vitest";
import {
  adicionarAparelhoExecucao,
  CATALOGO_APARELHOS,
  criarTreino,
  descreverSerie,
  editarTreino,
  evolucaoPorAparelho,
  execucaoAtivaDoTreino,
  cargasAcademiaPorGrupo,
  fadigaPorGrupo,
  finalizarExecucao,
  formatarDuracao,
  formatarSeries,
  iniciarExecucao,
  nivelPorQuantidade,
  nomeTreinoDuplicado,
  proximaSerie,
  registrarSerie,
  removerAparelhoExecucao,
  removerSerie,
  removerTreino,
  resumoHistoricoAparelho,
  rotuloUltimoTreino,
  seriesPorGrupo,
  ultimaSerie,
} from "@/lib/academia";
import { cargasVazias, fadigaAcumulada, GRUPOS_MUSCULARES } from "@/lib/corpo";
import type { ExecucaoTreino, SerieAcademia, TreinoAcademia } from "@/types";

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
    expect(r.peitoral).toBe(1); // 2 séries dentro da janela -> nível baixa
  });

  it("ignora série de aparelho que não existe mais no catálogo", () => {
    const series = [serie({ aparelhoId: "nao-existe" })];
    const r = fadigaPorGrupo(series, "2026-12-19");
    expect(r.peitoral).toBe(0);
  });

  it("soma séries de aparelhos diferentes do mesmo grupo", () => {
    const series = Array.from({ length: 8 }, (_, i) => serie({ id: `s${i}`, aparelhoId: PUXADA.id, data: "2026-12-19" }));
    const r = fadigaPorGrupo(series, "2026-12-19");
    expect(r.costas).toBe(2); // 8 séries -> média
  });
});

describe("cardio", () => {
  const cardio = (parcial: Partial<SerieAcademia>) => serie({ aparelhoId: "bicicleta", carga: 0, reps: 0, minutos: 30, ...parcial });

  it("catálogo tem bicicleta e escada como cardio", () => {
    expect(CATALOGO_APARELHOS.filter((a) => a.cardio).map((a) => a.id)).toEqual(["bicicleta", "escada", "corda-pular"]);
  });

  it("30 minutos somam 3 pontos em quadríceps e posterior de coxa", () => {
    const cargas = cargasAcademiaPorGrupo([cardio({})]);
    expect(cargas.quadriceps).toEqual([{ data: "2026-12-19", pontos: 3 }]);
    expect(cargas["posterior-coxa"]).toEqual([{ data: "2026-12-19", pontos: 3 }]);
    expect(cargas.peitoral).toEqual([]);
  });

  it("minutos arredondam para cima e valem no mínimo 1 ponto", () => {
    expect(cargasAcademiaPorGrupo([cardio({ minutos: 5 })]).quadriceps[0].pontos).toBe(1);
    expect(cargasAcademiaPorGrupo([cardio({ minutos: 25 })]).quadriceps[0].pontos).toBe(3);
  });

  it("acumula com a musculação do mesmo grupo", () => {
    const leg = Array.from({ length: 5 }, (_, i) => serie({ id: `l${i}`, aparelhoId: "leg-press" }));
    expect(fadigaPorGrupo(leg, "2026-12-19").quadriceps).toBe(1);
    expect(fadigaPorGrupo([...leg, cardio({ id: "c" })], "2026-12-19").quadriceps).toBe(2);
  });

  it("não entra na contagem de séries por grupo", () => {
    expect(seriesPorGrupo([cardio({})], "2026-12-19").quadriceps).toBe(0);
  });

  it("supino soma 1 no peitoral e meia série em tríceps e ombros; bíceps não conta", () => {
    const r = seriesPorGrupo([serie({}), serie({ id: "b" })], "2026-12-19");
    expect(r.peitoral).toBe(2);
    expect(r.triceps).toBe(1);
    expect(r.ombros).toBe(1);
    expect(r.biceps).toBe(0);
  });

  it("remada soma meia série no bíceps e formata decimais", () => {
    const r = seriesPorGrupo([serie({ aparelhoId: PUXADA.id })], "2026-12-19");
    expect(r.costas).toBe(1);
    expect(r.biceps).toBe(0.5);
    expect(formatarSeries(0.5)).toBe("0,5");
    expect(formatarSeries(12)).toBe("12");
  });

  it("catálogo tem ids únicos e secundários válidos", () => {
    const ids = CATALOGO_APARELHOS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of CATALOGO_APARELHOS) {
      for (const g of [a.grupo, ...(a.secundarios ?? []), ...(a.gruposFadiga ?? [])]) expect(GRUPOS_MUSCULARES).toContain(g);
    }
  });

  it("agachamento livre soma 1 ponto de fadiga no quadríceps e 0,5 em glúteos e posterior", () => {
    const s = serie({ aparelhoId: "agachamento-livre" });
    const cargas = cargasAcademiaPorGrupo([s]);
    expect(cargas.quadriceps).toEqual([{ data: "2026-12-19", pontos: 1 }]);
    expect(cargas.gluteos).toEqual([{ data: "2026-12-19", pontos: 0.5 }]);
    expect(cargas["posterior-coxa"]).toEqual([{ data: "2026-12-19", pontos: 0.5 }]);
    expect(seriesPorGrupo([s], "2026-12-19")).toMatchObject({ quadriceps: 1, gluteos: 0.5, "posterior-coxa": 0.5 });
  });

  it("supino de máquina fatiga tríceps e ombros pela metade", () => {
    const cargas = cargasAcademiaPorGrupo([serie({})]);
    expect(cargas.peitoral[0].pontos).toBe(1);
    expect(cargas.triceps[0].pontos).toBe(0.5);
    expect(cargas.biceps).toEqual([]);
  });

  it("leg press conta glúteos e posterior de coxa como secundários", () => {
    expect(seriesPorGrupo([serie({ aparelhoId: "leg-press" })], "2026-12-19")).toMatchObject({ quadriceps: 1, gluteos: 0.5, "posterior-coxa": 0.5 });
  });

  it("terra sumô tem posterior como principal e quadríceps, glúteos e adutores como secundários", () => {
    expect(seriesPorGrupo([serie({ aparelhoId: "terra-sumo" })], "2026-12-19")).toMatchObject({ "posterior-coxa": 1, quadriceps: 0.5, gluteos: 0.5, adutores: 0.5 });
  });

  it("corda de pular é cardio e fadiga panturrilha e quadríceps", () => {
    const c = serie({ aparelhoId: "corda-pular", carga: 0, reps: 0, minutos: 20 });
    expect(cargasAcademiaPorGrupo([c]).panturrilha[0].pontos).toBe(2);
    expect(seriesPorGrupo([c], "2026-12-19").panturrilha).toBe(0);
  });

  it("volume semanal conta 7 dias e ignora o dia 8", () => {
    const series = [serie({ id: "a", data: "2026-12-19" }), serie({ id: "b", data: "2026-12-13" }), serie({ id: "c", data: "2026-12-12" })];
    expect(seriesPorGrupo(series, "2026-12-19").peitoral).toBe(2);
  });

  it("evolução usa nível máximo e minutos totais", () => {
    const pontos = evolucaoPorAparelho([cardio({ id: "a", nivel: 4 }), cardio({ id: "b", nivel: 6, minutos: 20 })], "bicicleta");
    expect(pontos).toEqual([{ data: "2026-12-19", cargaMaxima: 6, volume: 50 }]);
  });

  it("descreve o registro", () => {
    expect(descreverSerie(cardio({ nivel: 5 }))).toBe("30 min · nível 5");
    expect(descreverSerie(cardio({}))).toBe("30 min");
    expect(descreverSerie(serie({}))).toBe("40kg × 10");
  });
});

describe("fadiga com acúmulo e decaimento", () => {
  it("baixa um nível por dia sem treinar o grupo", () => {
    const series = Array.from({ length: 13 }, (_, i) => serie({ id: `s${i}`, data: "2026-12-18" }));
    expect(fadigaPorGrupo(series, "2026-12-18").peitoral).toBe(3);
    expect(fadigaPorGrupo(series, "2026-12-19").peitoral).toBe(2);
    expect(fadigaPorGrupo(series, "2026-12-20").peitoral).toBe(1);
    expect(fadigaPorGrupo(series, "2026-12-21").peitoral).toBe(0);
  });

  it("acumula Academia e Jiu-jitsu no mesmo grupo e escurece o nível", () => {
    const cargas = cargasAcademiaPorGrupo(Array.from({ length: 6 }, (_, i) => serie({ id: `s${i}`, data: "2026-12-19" })));
    const jiu = cargasVazias();
    jiu.peitoral.push({ data: "2026-12-19", pontos: 7 });
    expect(fadigaAcumulada("2026-12-19", cargas).peitoral).toBe(1);
    expect(fadigaAcumulada("2026-12-19", jiu).peitoral).toBe(2);
    expect(fadigaAcumulada("2026-12-19", cargas, jiu).peitoral).toBe(3);
  });

  it("treinar de novo o grupo volta o nível a partir do estímulo mais recente", () => {
    const series = [serie({ id: "a", data: "2026-12-17" }), serie({ id: "b", data: "2026-12-19" })];
    expect(fadigaPorGrupo(series, "2026-12-19").peitoral).toBe(1);
  });
});

describe("execução de treino", () => {
  const TREINO: TreinoAcademia = { id: "t1", nome: "Treino A", aparelhoIds: [SUPINO.id, PUXADA.id] };

  it("inicia execução copiando os aparelhos do treino, sem alterar o treino", () => {
    const r = iniciarExecucao([], TREINO, "e1", "2026-12-19T10:00:00Z", "2026-12-19");
    expect(r).toEqual([
      { id: "e1", treinoId: "t1", data: "2026-12-19", aparelhoIds: [SUPINO.id, PUXADA.id], inicio: "2026-12-19T10:00:00Z" },
    ]);
  });

  it("finaliza execução calculando a duração", () => {
    const execucoes = iniciarExecucao([], TREINO, "e1", "2026-12-19T10:00:00Z", "2026-12-19");
    const r = finalizarExecucao(execucoes, "e1", "2026-12-19T10:48:00Z");
    expect(r[0].fim).toBe("2026-12-19T10:48:00Z");
    expect(r[0].duracaoSegundos).toBe(2880);
  });

  it("não refinaliza uma execução já finalizada", () => {
    const execucoes: ExecucaoTreino[] = [
      { id: "e1", treinoId: "t1", data: "2026-12-19", aparelhoIds: [SUPINO.id], inicio: "2026-12-19T10:00:00Z", fim: "2026-12-19T10:30:00Z", duracaoSegundos: 1800 },
    ];
    const r = finalizarExecucao(execucoes, "e1", "2026-12-19T11:00:00Z");
    expect(r).toEqual(execucoes);
  });

  it("adiciona e remove aparelho só na execução, sem tocar o treino planejado", () => {
    const execucoes = iniciarExecucao([], TREINO, "e1", "2026-12-19T10:00:00Z", "2026-12-19");
    const comExtra = adicionarAparelhoExecucao(execucoes, "e1", "leg-press");
    expect(comExtra[0].aparelhoIds).toEqual([SUPINO.id, PUXADA.id, "leg-press"]);
    const semSupino = removerAparelhoExecucao(comExtra, "e1", SUPINO.id);
    expect(semSupino[0].aparelhoIds).toEqual([PUXADA.id, "leg-press"]);
  });

  it("encontra a execução ativa (sem fim) de um treino", () => {
    const execucoes: ExecucaoTreino[] = [
      { id: "e1", treinoId: "t1", data: "2026-12-18", aparelhoIds: [], inicio: "x", fim: "y", duracaoSegundos: 10 },
      { id: "e2", treinoId: "t1", data: "2026-12-19", aparelhoIds: [], inicio: "x" },
    ];
    expect(execucaoAtivaDoTreino(execucoes, "t1")?.id).toBe("e2");
    expect(execucaoAtivaDoTreino(execucoes, "outro")).toBeUndefined();
  });
});

describe("ultimaSerie", () => {
  it("devolve a série mais recente desse aparelho", () => {
    const series = [
      serie({ id: "s1", aparelhoId: SUPINO.id, criadoEm: "2026-12-10T10:00:00Z" }),
      serie({ id: "s2", aparelhoId: SUPINO.id, criadoEm: "2026-12-17T10:00:00Z" }),
      serie({ id: "s3", aparelhoId: PUXADA.id, criadoEm: "2026-12-19T10:00:00Z" }),
    ];
    expect(ultimaSerie(series, SUPINO.id)?.id).toBe("s2");
  });

  it("ignora as séries da execução atual, ainda em andamento", () => {
    const series = [
      serie({ id: "s1", aparelhoId: SUPINO.id, criadoEm: "2026-12-10T10:00:00Z" }),
      serie({ id: "s2", aparelhoId: SUPINO.id, criadoEm: "2026-12-19T10:00:00Z", execucaoId: "e-atual" }),
    ];
    expect(ultimaSerie(series, SUPINO.id, "e-atual")?.id).toBe("s1");
  });
});

describe("evolucaoPorAparelho", () => {
  it("devolve a carga máxima por dia, em ordem cronológica", () => {
    const series = [
      serie({ id: "s1", data: "2026-12-17", carga: 30 }),
      serie({ id: "s2", data: "2026-12-17", carga: 35 }),
      serie({ id: "s3", data: "2026-12-10", carga: 25 }),
      serie({ id: "s4", aparelhoId: PUXADA.id, data: "2026-12-19", carga: 50 }),
    ];
    expect(evolucaoPorAparelho(series, SUPINO.id)).toEqual([
      { data: "2026-12-10", cargaMaxima: 25, volume: 250 },
      { data: "2026-12-17", cargaMaxima: 35, volume: 650 },
    ]);
  });

  it("devolve lista vazia sem séries desse aparelho", () => {
    expect(evolucaoPorAparelho([], SUPINO.id)).toEqual([]);
  });
});

describe("proximaSerie", () => {
  it("numera as séries dentro da mesma execução", () => {
    const series = [serie({ id: "s1", execucaoId: "e1" }), serie({ id: "s2", execucaoId: "e1" })];
    expect(proximaSerie(series, "e1", SUPINO.id)).toBe(3);
    expect(proximaSerie(series, "e2", SUPINO.id)).toBe(1);
  });
});

describe("rotuloUltimoTreino", () => {
  it("usa Hoje e Ontem nos casos comuns, e a data nos demais", () => {
    expect(rotuloUltimoTreino("2026-12-19", "2026-12-19")).toBe("Hoje");
    expect(rotuloUltimoTreino("2026-12-18", "2026-12-19")).toBe("Ontem");
    expect(rotuloUltimoTreino("2026-12-10", "2026-12-19")).toBe("2026-12-10");
  });
});

describe("formatarDuracao", () => {
  it("mostra minutos abaixo de uma hora", () => {
    expect(formatarDuracao(48 * 60)).toBe("48 min");
  });

  it("mostra horas e minutos acima de uma hora", () => {
    expect(formatarDuracao(65 * 60)).toBe("1h 05min");
  });
});

describe("resumoHistoricoAparelho", () => {
  it("acha o recorde, a variação do primeiro ao último dia e conta os dias", () => {
    const series = [
      serie({ id: "s1", data: "2026-12-15", carga: 10 }),
      serie({ id: "s2", data: "2026-12-17", carga: 14 }),
      serie({ id: "s3", data: "2026-12-19", carga: 12 }),
    ];
    expect(resumoHistoricoAparelho(series, SUPINO.id)).toEqual({ recorde: 14, variacaoDesdeInicio: 20, sessoes: 3 });
  });
  it("sem séries não tem recorde nem variação", () => {
    expect(resumoHistoricoAparelho([], SUPINO.id)).toEqual({ recorde: null, variacaoDesdeInicio: null, sessoes: 0 });
  });
});
