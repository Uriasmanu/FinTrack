/** Grupos musculares e fadiga: conceito compartilhado entre Academia e Jiu-jitsu. */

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

/** Combina fadigas de fontes diferentes (Academia, Jiu-jitsu...) pelo maior nível de cada grupo. */
export function combinarFadiga(...niveis: Record<GrupoMuscular, NivelFadiga>[]): Record<GrupoMuscular, NivelFadiga> {
  const resultado = {} as Record<GrupoMuscular, NivelFadiga>;
  for (const g of GRUPOS_MUSCULARES) {
    resultado[g] = niveis.reduce((maior, n) => (n[g] > maior ? n[g] : maior), 0 as NivelFadiga);
  }
  return resultado;
}
