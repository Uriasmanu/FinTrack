import type { EntradaTecnica, Tecnica, TipoTecnica } from "@/types";
import { normalizarTexto } from "@/lib/mercado-produtos";

export const TIPOS_TECNICA: readonly TipoTecnica[] = [
  "chamada_guarda",
  "guarda",
  "passagem",
  "controle",
  "raspagem",
  "queda",
  "finalizacao",
];

export const ROTULOS_TIPO_TECNICA: Record<TipoTecnica, string> = {
  chamada_guarda: "Chamada para guarda",
  guarda: "Guarda",
  passagem: "Passagem",
  controle: "Controle",
  raspagem: "Raspagem",
  queda: "Queda",
  finalizacao: "Finalização",
};

export const CONFIANCA_MAXIMA = 10;
export const PONTAS_MAXIMAS = 10;
export const PONTAS_MINIMAS = 3;

/** Confiança é inteiro de 0 a CONFIANCA_MAXIMA. */
export function confiancaValida(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 0 && valor <= CONFIANCA_MAXIMA;
}

function chave(t: Tecnica): string {
  return normalizarTexto(t.nome);
}

export function nomeDuplicado(tecnicas: Tecnica[], tipo: TipoTecnica, nome: string, ignorarId?: string): boolean {
  const alvo = normalizarTexto(nome);
  return tecnicas.some((t) => t.tipo === tipo && t.id !== ignorarId && chave(t) === alvo);
}

export function tecnicasDoTipo(tecnicas: Tecnica[], tipo: TipoTecnica): Tecnica[] {
  return tecnicas.filter((t) => t.tipo === tipo).sort((a, b) => chave(a).localeCompare(chave(b)));
}

export type CampoContador = "finalizei" | "finalizaram";

export function contadorValido(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 1;
}

/** Soma `delta` no contador da Finalização; o campo some em 0 e nunca fica negativo. */
export function somarContador(tecnica: Tecnica, campo: CampoContador, delta: number): Tecnica {
  if (tecnica.tipo !== "finalizacao") return tecnica;
  const { [campo]: atual, ...resto } = tecnica;
  const total = Math.max(0, (atual ?? 0) + delta);
  return total > 0 ? { ...resto, [campo]: total } : resto;
}

export function trocaApagaContadores(tecnica: Tecnica, novoTipo: TipoTecnica): boolean {
  return tecnica.tipo === "finalizacao" && novoTipo !== "finalizacao" && !!(tecnica.finalizei || tecnica.finalizaram);
}

function montar(id: string, entrada: EntradaTecnica): Tecnica {
  const base: Tecnica = { id, nome: entrada.nome.trim(), tipo: entrada.tipo, confianca: entrada.confianca };
  if (entrada.tipo !== "finalizacao") return base;
  return {
    ...base,
    ...(contadorValido(entrada.finalizei) ? { finalizei: entrada.finalizei } : {}),
    ...(contadorValido(entrada.finalizaram) ? { finalizaram: entrada.finalizaram } : {}),
  };
}

export function incluirTecnica(tecnicas: Tecnica[], entrada: EntradaTecnica, id: string): Tecnica[] | "duplicado" {
  if (nomeDuplicado(tecnicas, entrada.tipo, entrada.nome)) return "duplicado";
  return [...tecnicas, montar(id, entrada)];
}

export function substituirTecnica(tecnicas: Tecnica[], id: string, entrada: EntradaTecnica): Tecnica[] | "duplicado" {
  if (!tecnicas.some((t) => t.id === id)) return tecnicas;
  if (nomeDuplicado(tecnicas, entrada.tipo, entrada.nome, id)) return "duplicado";
  return tecnicas.map((t) => (t.id === id ? montar(id, entrada) : t));
}

export function removerTecnica(tecnicas: Tecnica[], id: string): Tecnica[] {
  return tecnicas.filter((t) => t.id !== id);
}

export interface EixoRadar {
  id: string;
  rotulo: string;
  valor: number;
}

export function mediaPorTipo(tecnicas: Tecnica[]): Record<TipoTecnica, { media: number; quantidade: number }> {
  const r = {} as Record<TipoTecnica, { media: number; quantidade: number }>;
  for (const tipo of TIPOS_TECNICA) {
    const l = tecnicas.filter((t) => t.tipo === tipo);
    r[tipo] = { media: l.length ? l.reduce((n, t) => n + t.confianca, 0) / l.length : 0, quantidade: l.length };
  }
  return r;
}

export function eixosGeral(tecnicas: Tecnica[]): EixoRadar[] | null {
  if (tecnicas.length === 0) return null;
  const medias = mediaPorTipo(tecnicas);
  return TIPOS_TECNICA.map((tipo) => ({ id: tipo, rotulo: ROTULOS_TIPO_TECNICA[tipo], valor: medias[tipo].media }));
}

export const PONTAS_FINALIZACOES = 8;

export interface EixosFinalizacoes {
  eixos: { id: string; rotulo: string }[];
  finalizei: number[];
  finalizaram: number[];
  maximo: number;
}

/** Até 8 Finalizações de maior contagem somada; null com menos de 3 que tenham contagem. */
export function eixosFinalizacoes(tecnicas: Tecnica[]): EixosFinalizacoes | null {
  const total = (t: Tecnica) => (t.finalizei ?? 0) + (t.finalizaram ?? 0);
  const comContagem = tecnicas.filter((t) => t.tipo === "finalizacao" && total(t) > 0);
  if (comContagem.length < PONTAS_MINIMAS) return null;
  const escolhidas = [...comContagem]
    .sort((a, b) => total(b) - total(a) || chave(a).localeCompare(chave(b)))
    .slice(0, PONTAS_FINALIZACOES)
    .sort((a, b) => chave(a).localeCompare(chave(b)));
  const finalizei = escolhidas.map((t) => t.finalizei ?? 0);
  const finalizaram = escolhidas.map((t) => t.finalizaram ?? 0);
  return {
    eixos: escolhidas.map((t) => ({ id: t.id, rotulo: t.nome })),
    finalizei,
    finalizaram,
    maximo: Math.max(...finalizei, ...finalizaram),
  };
}

export function eixosDoTipo(tecnicas: Tecnica[], tipo: TipoTecnica): { eixos: EixoRadar[]; truncado: boolean } | null {
  const doTipo = tecnicas.filter((t) => t.tipo === tipo);
  if (doTipo.length < PONTAS_MINIMAS) return null;
  const escolhidas = [...doTipo].sort((a, b) => b.confianca - a.confianca || chave(a).localeCompare(chave(b))).slice(0, PONTAS_MAXIMAS);
  escolhidas.sort((a, b) => chave(a).localeCompare(chave(b)));
  return {
    eixos: escolhidas.map((t) => ({ id: t.id, rotulo: t.nome, valor: t.confianca })),
    truncado: doTipo.length > PONTAS_MAXIMAS,
  };
}
