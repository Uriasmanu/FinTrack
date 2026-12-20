import type { EntradaSerieAcademia, EntradaTreinoAcademia, ExecucaoTreino, SerieAcademia, TreinoAcademia } from "@/types";
import { normalizarTexto } from "@/lib/mercado-produtos";
import {
  cargasVazias,
  diasEntre,
  fadigaAcumulada,
  GRUPOS_MUSCULARES,
  JANELA_FADIGA_DIAS,
  nivelPorQuantidade,
  type CargasPorGrupo,
  type GrupoMuscular,
  type NivelFadiga,
} from "@/lib/corpo";

export { GRUPOS_MUSCULARES, JANELA_FADIGA_DIAS, ROTULOS_GRUPO, SLUGS_CORPO_RN, nivelPorQuantidade } from "@/lib/corpo";
export type { GrupoMuscular, NivelFadiga } from "@/lib/corpo";

export interface AparelhoAcademia {
  id: string;
  nome: string;
  grupo: GrupoMuscular;
  /** Cardio registra minutos e nível em vez de carga e reps. */
  cardio?: boolean;
  /** Grupos que ajudam no movimento: cada série vale meia série deles no volume semanal. */
  secundarios?: readonly GrupoMuscular[];
  /** Grupos que recebem fadiga; ausente usa só o grupo principal. */
  gruposFadiga?: readonly GrupoMuscular[];
  execucao: string;
  /** Crédito da imagem de execução (quando existe), exigido pela licença Creative Commons do wger.de. */
  creditoImagem?: string;
}

/** Catálogo fixo de aparelhos comuns de academia Bluefit; evoluir aqui conforme o usuário pedir.
 *  As imagens de execução vêm do banco aberto wger.de (CC-BY-SA); ver creditoImagem de cada uma. */
export const CATALOGO_APARELHOS: readonly AparelhoAcademia[] = [
  { id: "supino-reto", nome: "Supino reto (máquina)", grupo: "peitoral", secundarios: ["triceps", "ombros"], execucao: "Sente-se com as costas apoiadas no encosto. Empurre as alças à frente até quase estender os cotovelos, sem travar, e volte controlando o peso.", creditoImagem: "roneydya via wger.de, CC BY-SA 4.0" },
  { id: "supino-inclinado", nome: "Supino inclinado (máquina)", grupo: "peitoral", secundarios: ["triceps", "ombros"], execucao: "Mesmo movimento do supino reto, banco inclinado a cerca de 30°, com foco na parte superior do peitoral.", creditoImagem: "Everkinetic via wger.de, CC BY-SA 3.0" },
  { id: "peck-deck", nome: "Peck deck", grupo: "peitoral", execucao: "Cotovelos na altura do ombro; aproxime os braços à frente do corpo num arco, sem jogar o tronco para trás.", creditoImagem: "Everkinetic via wger.de, CC BY-SA 3.0" },
  { id: "puxada-frente", nome: "Puxada frente", grupo: "costas", secundarios: ["biceps"], execucao: "Pegada aberta na barra; puxe até ela chegar perto do queixo ou peito, cotovelos apontando para baixo.", creditoImagem: "Franpol via wger.de, CC BY-SA 4.0" },
  { id: "remada-baixa", nome: "Remada baixa (máquina)", grupo: "costas", secundarios: ["biceps"], execucao: "Tronco ereto; puxe o cabo em direção ao abdômen, cotovelos próximos ao corpo, apertando as escápulas no final.", creditoImagem: "Franpol via wger.de, CC BY-SA 4.0" },
  { id: "leg-press", nome: "Leg press 45°", grupo: "quadriceps", execucao: "Pés na largura dos ombros na plataforma. Desça até cerca de 90° no joelho e empurre sem travar o joelho no topo.", creditoImagem: "wger.de, CC BY-SA 4.0" },
  { id: "cadeira-extensora", nome: "Cadeira extensora", grupo: "quadriceps", execucao: "Apoio no tornozelo; estenda o joelho até quase a extensão total e volte controlando o peso.", creditoImagem: "gustavo5 via wger.de, CC BY-SA 4.0" },
  { id: "mesa-flexora", nome: "Mesa flexora", grupo: "posterior-coxa", execucao: "Deitado de bruços, flexione o joelho trazendo o calcanhar em direção ao glúteo.", creditoImagem: "gustavo5 via wger.de, CC BY-SA 4.0" },
  { id: "desenvolvimento", nome: "Desenvolvimento (máquina)", grupo: "ombros", secundarios: ["triceps"], execucao: "Empurre as alças para cima até quase estender os cotovelos, sem bater os pesos no topo.", creditoImagem: "wger.de, CC BY-SA 3.0" },
  { id: "elevacao-lateral", nome: "Elevação lateral", grupo: "ombros", execucao: "Com halteres ou na máquina, eleve os braços lateralmente até a altura do ombro, cotovelos levemente flexionados.", creditoImagem: "Everkinetic via wger.de, CC BY-SA 3.0" },
  { id: "rosca-polia", nome: "Rosca na polia", grupo: "biceps", execucao: "Cotovelos fixos ao lado do corpo; flexione trazendo a barra ou corda em direção ao ombro.", creditoImagem: "wger.de, CC BY-SA 4.0" },
  { id: "triceps-polia", nome: "Tríceps na polia", grupo: "triceps", execucao: "Cotovelos fixos ao lado do corpo; estenda os braços empurrando a barra ou corda para baixo.", creditoImagem: "Franpol via wger.de, CC BY-SA 4.0" },
  { id: "abdominal-maquina", nome: "Abdominal (máquina)", grupo: "abdomen", execucao: "Flexione o tronco em direção aos quadris contraindo o abdômen, sem puxar com o pescoço." },
  { id: "agachamento-livre", nome: "Agachamento livre (barra)", grupo: "quadriceps", secundarios: ["gluteos"], gruposFadiga: ["quadriceps", "gluteos"], execucao: "Barra apoiada nas costas, pés na largura dos ombros. Desça com o tronco firme até as coxas passarem da paralela, joelhos na direção dos pés, e suba empurrando o chão." },
  { id: "terra", nome: "Levantamento terra", grupo: "posterior-coxa", secundarios: ["gluteos", "costas"], gruposFadiga: ["posterior-coxa", "gluteos", "costas"], execucao: "Barra rente às pernas, coluna neutra. Empurre o chão estendendo quadril e joelhos juntos, mantendo a barra próxima ao corpo até ficar em pé." },
  { id: "stiff", nome: "Stiff (barra)", grupo: "posterior-coxa", secundarios: ["gluteos"], gruposFadiga: ["posterior-coxa", "gluteos"], execucao: "Joelhos levemente flexionados e fixos. Leve o quadril para trás descendo a barra rente às pernas até sentir o posterior alongar, coluna neutra, e volte contraindo glúteos." },
  { id: "bicicleta", nome: "Bicicleta", grupo: "quadriceps", cardio: true, gruposFadiga: ["quadriceps", "posterior-coxa"], execucao: "Banco na altura do quadril, joelho quase estendido no ponto mais baixo do pedal. Mantenha cadência constante e o tronco estável." },
  { id: "escada", nome: "Escada (stair)", grupo: "quadriceps", cardio: true, gruposFadiga: ["quadriceps", "posterior-coxa", "gluteos"], execucao: "Suba os degraus com o tronco ereto, apoiando o pé inteiro e sem se segurar nos corrimãos mais do que o necessário." },
];

/** Cada 10 minutos de cardio valem 1 ponto de fadiga em cada grupo envolvido. */
export const MINUTOS_POR_PONTO_CARDIO = 10;

export function gruposDoAparelho(a: AparelhoAcademia): readonly GrupoMuscular[] {
  return a.gruposFadiga ?? [a.grupo];
}

export function ehCardio(aparelhoId: string): boolean {
  return aparelhoPorId(aparelhoId)?.cardio === true;
}

function pontosDaSerie(s: SerieAcademia): number {
  return s.minutos ? Math.max(1, Math.ceil(s.minutos / MINUTOS_POR_PONTO_CARDIO)) : 1;
}

/** "40kg × 10" na musculação; "20 min · nível 5" no cardio. */
export function descreverSerie(s: SerieAcademia): string {
  if (s.minutos === undefined) return `${s.carga}kg × ${s.reps}`;
  return s.nivel ? `${s.minutos} min · nível ${s.nivel}` : `${s.minutos} min`;
}

export function aparelhoPorId(id: string): AparelhoAcademia | undefined {
  return CATALOGO_APARELHOS.find((a) => a.id === id);
}

function chave(t: TreinoAcademia): string {
  return normalizarTexto(t.nome);
}

export function nomeTreinoDuplicado(treinos: TreinoAcademia[], nome: string, ignorarId?: string): boolean {
  const alvo = normalizarTexto(nome);
  return treinos.some((t) => t.id !== ignorarId && chave(t) === alvo);
}

export function criarTreino(
  treinos: TreinoAcademia[],
  entrada: EntradaTreinoAcademia,
  id: string
): TreinoAcademia[] | "duplicado" | "sem_aparelhos" {
  if (entrada.aparelhoIds.length === 0) return "sem_aparelhos";
  if (nomeTreinoDuplicado(treinos, entrada.nome)) return "duplicado";
  return [...treinos, { id, nome: entrada.nome.trim(), aparelhoIds: entrada.aparelhoIds }];
}

export function editarTreino(
  treinos: TreinoAcademia[],
  id: string,
  entrada: EntradaTreinoAcademia
): TreinoAcademia[] | "duplicado" | "sem_aparelhos" {
  if (!treinos.some((t) => t.id === id)) return treinos;
  if (entrada.aparelhoIds.length === 0) return "sem_aparelhos";
  if (nomeTreinoDuplicado(treinos, entrada.nome, id)) return "duplicado";
  return treinos.map((t) => (t.id === id ? { id, nome: entrada.nome.trim(), aparelhoIds: entrada.aparelhoIds } : t));
}

export function removerTreino(treinos: TreinoAcademia[], id: string): TreinoAcademia[] {
  return treinos.filter((t) => t.id !== id);
}

export function registrarSerie(series: SerieAcademia[], entrada: EntradaSerieAcademia, id: string, agora: string): SerieAcademia[] {
  return [...series, { ...entrada, id, criadoEm: agora }];
}

export function removerSerie(series: SerieAcademia[], id: string): SerieAcademia[] {
  return series.filter((s) => s.id !== id);
}

export function proximaSerie(series: SerieAcademia[], execucaoId: string, aparelhoId: string): number {
  return series.filter((s) => s.execucaoId === execucaoId && s.aparelhoId === aparelhoId).length + 1;
}

/** Última série registrada desse aparelho, pra comparar progresso; ignora a execução atual (ainda em andamento). */
export function ultimaSerie(series: SerieAcademia[], aparelhoId: string, ignorarExecucaoId?: string): SerieAcademia | undefined {
  return [...series]
    .filter((s) => s.aparelhoId === aparelhoId && (!ignorarExecucaoId || s.execucaoId !== ignorarExecucaoId))
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))[0];
}

/** Treino montado (TreinoAcademia) nunca muda aqui; a execução guarda sua própria cópia de aparelhos, editável só para o dia. */
export function iniciarExecucao(execucoes: ExecucaoTreino[], treino: TreinoAcademia, id: string, agora: string, hoje: string): ExecucaoTreino[] {
  return [...execucoes, { id, treinoId: treino.id, data: hoje, aparelhoIds: [...treino.aparelhoIds], inicio: agora }];
}

export function finalizarExecucao(execucoes: ExecucaoTreino[], id: string, agora: string): ExecucaoTreino[] {
  return execucoes.map((e) => {
    if (e.id !== id || e.fim) return e;
    const duracaoSegundos = Math.max(0, Math.round((new Date(agora).getTime() - new Date(e.inicio).getTime()) / 1000));
    return { ...e, fim: agora, duracaoSegundos };
  });
}

export function adicionarAparelhoExecucao(execucoes: ExecucaoTreino[], id: string, aparelhoId: string): ExecucaoTreino[] {
  return execucoes.map((e) => (e.id === id && !e.aparelhoIds.includes(aparelhoId) ? { ...e, aparelhoIds: [...e.aparelhoIds, aparelhoId] } : e));
}

export function removerAparelhoExecucao(execucoes: ExecucaoTreino[], id: string, aparelhoId: string): ExecucaoTreino[] {
  return execucoes.map((e) => (e.id === id ? { ...e, aparelhoIds: e.aparelhoIds.filter((a) => a !== aparelhoId) } : e));
}

/** Execução do dia ainda em andamento (sem fim) desse treino, se houver. */
export function execucaoAtivaDoTreino(execucoes: ExecucaoTreino[], treinoId: string): ExecucaoTreino | undefined {
  return execucoes.find((e) => e.treinoId === treinoId && !e.fim);
}

/** "Hoje"/"Ontem" pros casos comuns; a própria data nos demais. */
export function rotuloUltimoTreino(data: string, hoje: string): string {
  const dias = diasEntre(data, hoje);
  if (dias === 0) return "Hoje";
  if (dias === 1) return "Ontem";
  return data;
}

export function formatarDuracao(segundos: number): string {
  const minutos = Math.round(segundos / 60);
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return `${horas}h ${String(resto).padStart(2, "0")}min`;
}

/** Hora local "HH:mm" de um instante ISO. */
export function formatarHorario(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export interface PontoEvolucao {
  data: string;
  /** Maior carga do dia; no cardio, o maior nível. */
  cargaMaxima: number;
  /** Soma de carga × reps das séries do dia; no cardio, a soma de minutos. */
  volume: number;
}

/** Maior carga e volume por dia nesse aparelho, em ordem cronológica — base do gráfico de evolução. */
export function evolucaoPorAparelho(series: SerieAcademia[], aparelhoId: string): PontoEvolucao[] {
  const porDia = new Map<string, PontoEvolucao>();
  for (const s of series) {
    if (s.aparelhoId !== aparelhoId) continue;
    const ponto = porDia.get(s.data) ?? { data: s.data, cargaMaxima: 0, volume: 0 };
    if (s.minutos !== undefined) {
      ponto.cargaMaxima = Math.max(ponto.cargaMaxima, s.nivel ?? 0);
      ponto.volume += s.minutos;
    } else {
      ponto.cargaMaxima = Math.max(ponto.cargaMaxima, s.carga);
      ponto.volume += s.carga * s.reps;
    }
    porDia.set(s.data, ponto);
  }
  return [...porDia.values()].sort((a, b) => a.data.localeCompare(b.data));
}

export interface ResumoHistoricoAparelho {
  recorde: number | null;
  /** Variação percentual da carga máxima do primeiro dia para a do último; null com menos de 2 dias. */
  variacaoDesdeInicio: number | null;
  sessoes: number;
}

export function resumoHistoricoAparelho(series: SerieAcademia[], aparelhoId: string): ResumoHistoricoAparelho {
  const pontos = evolucaoPorAparelho(series, aparelhoId);
  if (pontos.length === 0) return { recorde: null, variacaoDesdeInicio: null, sessoes: 0 };
  const primeiro = pontos[0].cargaMaxima;
  const ultimo = pontos[pontos.length - 1].cargaMaxima;
  return {
    recorde: Math.max(...pontos.map((p) => p.cargaMaxima)),
    variacaoDesdeInicio: pontos.length > 1 && primeiro > 0 ? ((ultimo - primeiro) / primeiro) * 100 : null,
    sessoes: pontos.length,
  };
}

export const JANELA_VOLUME_DIAS = 7;
export const META_SERIES_SEMANA_MIN = 15;
export const META_SERIES_SEMANA_MAX = 20;

export const PESO_SERIE_SECUNDARIA = 0.5;

export function formatarSeries(n: number): string {
  return n % 1 === 0 ? String(n) : n.toFixed(1).replace(".", ",");
}

/** Séries de musculação dos últimos JANELA_VOLUME_DIAS dias por grupo: 1 no principal, 0,5 em cada secundário. */
export function seriesPorGrupo(series: SerieAcademia[], hoje: string): Record<GrupoMuscular, number> {
  const total = {} as Record<GrupoMuscular, number>;
  for (const g of GRUPOS_MUSCULARES) total[g] = 0;
  for (const s of series) {
    const dias = diasEntre(s.data, hoje);
    if (dias < 0 || dias >= JANELA_VOLUME_DIAS) continue;
    const aparelho = aparelhoPorId(s.aparelhoId);
    if (!aparelho || aparelho.cardio) continue;
    total[aparelho.grupo] += 1;
    for (const g of aparelho.secundarios ?? []) total[g] += PESO_SERIE_SECUNDARIA;
  }
  return total;
}

/** Série de musculação vale 1 ponto por grupo; cardio vale 1 ponto a cada MINUTOS_POR_PONTO_CARDIO em cada grupo envolvido. */
export function cargasAcademiaPorGrupo(series: SerieAcademia[]): CargasPorGrupo {
  const cargas = cargasVazias();
  for (const s of series) {
    const aparelho = aparelhoPorId(s.aparelhoId);
    if (!aparelho) continue;
    const pontos = pontosDaSerie(s);
    for (const g of gruposDoAparelho(aparelho)) cargas[g].push({ data: s.data, pontos });
  }
  return cargas;
}

export function fadigaPorGrupo(series: SerieAcademia[], hoje: string): Record<GrupoMuscular, NivelFadiga> {
  return fadigaAcumulada(hoje, cargasAcademiaPorGrupo(series));
}
