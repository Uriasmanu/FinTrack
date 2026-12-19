import type { EntradaSerieAcademia, EntradaTreinoAcademia, SerieAcademia, TreinoAcademia } from "@/types";
import { normalizarTexto } from "@/lib/mercado-produtos";

export type GrupoMuscular = "peitoral" | "costas" | "ombros" | "biceps" | "triceps" | "abdomen" | "quadriceps" | "posterior-coxa";

export const GRUPOS_MUSCULARES: readonly GrupoMuscular[] = [
  "peitoral",
  "costas",
  "ombros",
  "biceps",
  "triceps",
  "abdomen",
  "quadriceps",
  "posterior-coxa",
];

export const ROTULOS_GRUPO: Record<GrupoMuscular, string> = {
  peitoral: "Peitoral",
  costas: "Costas",
  ombros: "Ombros",
  biceps: "Bíceps",
  triceps: "Tríceps",
  abdomen: "Abdômen",
  quadriceps: "Quadríceps",
  "posterior-coxa": "Posterior de coxa",
};

export interface AparelhoAcademia {
  id: string;
  nome: string;
  grupo: GrupoMuscular;
  execucao: string;
  /** Crédito da imagem de execução (quando existe), exigido pela licença Creative Commons do wger.de. */
  creditoImagem?: string;
}

/** Catálogo fixo de aparelhos comuns de academia Bluefit; evoluir aqui conforme o usuário pedir.
 *  As imagens de execução vêm do banco aberto wger.de (CC-BY-SA); ver creditoImagem de cada uma. */
export const CATALOGO_APARELHOS: readonly AparelhoAcademia[] = [
  { id: "supino-reto", nome: "Supino reto (máquina)", grupo: "peitoral", execucao: "Sente-se com as costas apoiadas no encosto. Empurre as alças à frente até quase estender os cotovelos, sem travar, e volte controlando o peso.", creditoImagem: "roneydya via wger.de, CC BY-SA 4.0" },
  { id: "supino-inclinado", nome: "Supino inclinado (máquina)", grupo: "peitoral", execucao: "Mesmo movimento do supino reto, banco inclinado a cerca de 30°, com foco na parte superior do peitoral.", creditoImagem: "Everkinetic via wger.de, CC BY-SA 3.0" },
  { id: "peck-deck", nome: "Peck deck", grupo: "peitoral", execucao: "Cotovelos na altura do ombro; aproxime os braços à frente do corpo num arco, sem jogar o tronco para trás.", creditoImagem: "Everkinetic via wger.de, CC BY-SA 3.0" },
  { id: "puxada-frente", nome: "Puxada frente", grupo: "costas", execucao: "Pegada aberta na barra; puxe até ela chegar perto do queixo ou peito, cotovelos apontando para baixo.", creditoImagem: "Franpol via wger.de, CC BY-SA 4.0" },
  { id: "remada-baixa", nome: "Remada baixa (máquina)", grupo: "costas", execucao: "Tronco ereto; puxe o cabo em direção ao abdômen, cotovelos próximos ao corpo, apertando as escápulas no final.", creditoImagem: "Franpol via wger.de, CC BY-SA 4.0" },
  { id: "leg-press", nome: "Leg press 45°", grupo: "quadriceps", execucao: "Pés na largura dos ombros na plataforma. Desça até cerca de 90° no joelho e empurre sem travar o joelho no topo.", creditoImagem: "wger.de, CC BY-SA 4.0" },
  { id: "cadeira-extensora", nome: "Cadeira extensora", grupo: "quadriceps", execucao: "Apoio no tornozelo; estenda o joelho até quase a extensão total e volte controlando o peso.", creditoImagem: "gustavo5 via wger.de, CC BY-SA 4.0" },
  { id: "mesa-flexora", nome: "Mesa flexora", grupo: "posterior-coxa", execucao: "Deitado de bruços, flexione o joelho trazendo o calcanhar em direção ao glúteo.", creditoImagem: "gustavo5 via wger.de, CC BY-SA 4.0" },
  { id: "desenvolvimento", nome: "Desenvolvimento (máquina)", grupo: "ombros", execucao: "Empurre as alças para cima até quase estender os cotovelos, sem bater os pesos no topo.", creditoImagem: "wger.de, CC BY-SA 3.0" },
  { id: "elevacao-lateral", nome: "Elevação lateral", grupo: "ombros", execucao: "Com halteres ou na máquina, eleve os braços lateralmente até a altura do ombro, cotovelos levemente flexionados.", creditoImagem: "Everkinetic via wger.de, CC BY-SA 3.0" },
  { id: "rosca-polia", nome: "Rosca na polia", grupo: "biceps", execucao: "Cotovelos fixos ao lado do corpo; flexione trazendo a barra ou corda em direção ao ombro.", creditoImagem: "wger.de, CC BY-SA 4.0" },
  { id: "triceps-polia", nome: "Tríceps na polia", grupo: "triceps", execucao: "Cotovelos fixos ao lado do corpo; estenda os braços empurrando a barra ou corda para baixo.", creditoImagem: "Franpol via wger.de, CC BY-SA 4.0" },
  { id: "abdominal-maquina", nome: "Abdominal (máquina)", grupo: "abdomen", execucao: "Flexione o tronco em direção aos quadris contraindo o abdômen, sem puxar com o pescoço." },
];

export function aparelhoPorId(id: string): AparelhoAcademia | undefined {
  return CATALOGO_APARELHOS.find((a) => a.id === id);
}

/** Slugs do pacote react-native-body-highlighter, por grupo muscular (conferidos em dist/index.d.ts da lib instalada). */
export const SLUGS_CORPO_RN: Record<GrupoMuscular, readonly import("react-native-body-highlighter").Slug[]> = {
  peitoral: ["chest"],
  costas: ["trapezius", "upper-back", "lower-back"],
  ombros: ["deltoids"],
  biceps: ["biceps"],
  triceps: ["triceps"],
  abdomen: ["abs", "obliques"],
  quadriceps: ["quadriceps"],
  "posterior-coxa": ["hamstring"],
};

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

export function proximaSerie(series: SerieAcademia[], treinoId: string, aparelhoId: string, data: string): number {
  return series.filter((s) => s.treinoId === treinoId && s.aparelhoId === aparelhoId && s.data === data).length + 1;
}

/** Dias dentro dos quais o volume treinado ainda conta para a fadiga do grupo. */
export const JANELA_FADIGA_DIAS = 3;
const LIMIAR_FADIGA_BAIXA_MAX = 6;
const LIMIAR_FADIGA_MEDIA_MAX = 12;

export type NivelFadiga = 0 | 1 | 2 | 3;

function diasEntre(dataAnterior: string, dataPosterior: string): number {
  const [anoA, mesA, diaA] = dataAnterior.split("-").map(Number);
  const [anoB, mesB, diaB] = dataPosterior.split("-").map(Number);
  const a = Date.UTC(anoA, mesA - 1, diaA);
  const b = Date.UTC(anoB, mesB - 1, diaB);
  return Math.round((b - a) / 86400000);
}

export function nivelPorQuantidade(quantidadeSeries: number): NivelFadiga {
  if (quantidadeSeries <= 0) return 0;
  if (quantidadeSeries <= LIMIAR_FADIGA_BAIXA_MAX) return 1;
  if (quantidadeSeries <= LIMIAR_FADIGA_MEDIA_MAX) return 2;
  return 3;
}

/** Conta séries dos últimos JANELA_FADIGA_DIAS dias (hoje incluso) por grupo muscular. */
export function fadigaPorGrupo(series: SerieAcademia[], hoje: string): Record<GrupoMuscular, NivelFadiga> {
  const contagem = {} as Record<GrupoMuscular, number>;
  for (const g of GRUPOS_MUSCULARES) contagem[g] = 0;

  for (const s of series) {
    const dias = diasEntre(s.data, hoje);
    if (dias < 0 || dias >= JANELA_FADIGA_DIAS) continue;
    const aparelho = aparelhoPorId(s.aparelhoId);
    if (!aparelho) continue;
    contagem[aparelho.grupo] += 1;
  }

  const resultado = {} as Record<GrupoMuscular, NivelFadiga>;
  for (const g of GRUPOS_MUSCULARES) resultado[g] = nivelPorQuantidade(contagem[g]);
  return resultado;
}
