/** Grupos musculares e fadiga: conceito compartilhado entre Academia e Jiu-jitsu. */

export type GrupoMuscular = "peitoral" | "costas" | "ombros" | "biceps" | "triceps" | "abdomen" | "quadriceps" | "posterior-coxa" | "gluteos" | "panturrilha" | "adutores";

export const GRUPOS_MUSCULARES: readonly GrupoMuscular[] = [
  "peitoral",
  "costas",
  "ombros",
  "biceps",
  "triceps",
  "abdomen",
  "quadriceps",
  "posterior-coxa",
  "gluteos",
  "panturrilha",
  "adutores",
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
  gluteos: "Glúteos",
  panturrilha: "Panturrilhas",
  adutores: "Adutores",
};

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
  gluteos: ["gluteal"],
  panturrilha: ["calves"],
  adutores: ["adductors"],
};

/** Dias dentro dos quais o volume treinado ainda conta para a fadiga do grupo. */
export const JANELA_FADIGA_DIAS = 3;
const LIMIAR_FADIGA_BAIXA_MAX = 6;
const LIMIAR_FADIGA_MEDIA_MAX = 12;

export type NivelFadiga = 0 | 1 | 2 | 3;

export function diasEntre(dataAnterior: string, dataPosterior: string): number {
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

export type CargaDia = { data: string; pontos: number };
export type CargasPorGrupo = Record<GrupoMuscular, CargaDia[]>;

export function cargasVazias(): CargasPorGrupo {
  const r = {} as CargasPorGrupo;
  for (const g of GRUPOS_MUSCULARES) r[g] = [];
  return r;
}

/** Soma os pontos do estímulo mais recente e dos dias dentro da janela antes dele; cada dia parado desde então baixa 1 nível. */
export function nivelFadiga(cargas: CargaDia[], hoje: string): NivelFadiga {
  let ultimo: string | null = null;
  for (const c of cargas) {
    if (c.pontos > 0 && diasEntre(c.data, hoje) >= 0 && (ultimo === null || c.data > ultimo)) ultimo = c.data;
  }
  if (ultimo === null) return 0;
  const referencia = ultimo;
  const pontos = cargas.reduce((soma, c) => {
    const dias = diasEntre(c.data, referencia);
    return dias >= 0 && dias < JANELA_FADIGA_DIAS ? soma + c.pontos : soma;
  }, 0);
  return Math.max(0, nivelPorQuantidade(pontos) - diasEntre(referencia, hoje)) as NivelFadiga;
}

/** Junta as cargas de várias fontes (Academia, Jiu-jitsu...) por grupo antes de calcular o nível, então elas se acumulam. */
export function fadigaAcumulada(hoje: string, ...fontes: CargasPorGrupo[]): Record<GrupoMuscular, NivelFadiga> {
  const resultado = {} as Record<GrupoMuscular, NivelFadiga>;
  for (const g of GRUPOS_MUSCULARES) resultado[g] = nivelFadiga(fontes.flatMap((f) => f[g]), hoje);
  return resultado;
}
