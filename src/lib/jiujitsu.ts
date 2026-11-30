import type { EntradaTecnica, LinhaFinalizacao, Tecnica, TipoTecnica } from "@/types";
import { normalizarTexto } from "@/lib/mercado-produtos";

export const TIPOS_TECNICA: readonly TipoTecnica[] = ["guarda", "passagem", "contencao", "raspagem", "finalizacao"];

export const ROTULOS_TIPO_TECNICA: Record<TipoTecnica, string> = {
  guarda: "Guarda",
  passagem: "Passagem",
  contencao: "Contenção",
  raspagem: "Raspagem",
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

/** Soma `delta` na linha da Finalização; some quando o total chega a 0. */
export function somarLinha(lista: LinhaFinalizacao[] | undefined, finalizacaoId: string, delta: number): LinhaFinalizacao[] {
  const atual = lista ?? [];
  const total = (atual.find((l) => l.finalizacaoId === finalizacaoId)?.vezes ?? 0) + delta;
  const resto = atual.filter((l) => l.finalizacaoId !== finalizacaoId);
  if (total <= 0) return resto;
  const nova = { finalizacaoId, vezes: total };
  const existe = atual.some((l) => l.finalizacaoId === finalizacaoId);
  return existe ? atual.map((l) => (l.finalizacaoId === finalizacaoId ? nova : l)) : [...resto, nova];
}

export function usosDaFinalizacao(tecnicas: Tecnica[], finalizacaoId: string): number {
  return tecnicas.reduce(
    (n, t) =>
      n +
      [...(t.finalizacoesSofridas ?? []), ...(t.finalizacoesAplicadas ?? [])].filter((l) => l.finalizacaoId === finalizacaoId).length,
    0
  );
}

export function totaisDaFinalizacao(tecnicas: Tecnica[], finalizacaoId: string): { aplicada: number; sofrida: number } {
  const soma = (l?: LinhaFinalizacao[]) => (l ?? []).filter((x) => x.finalizacaoId === finalizacaoId).reduce((n, x) => n + x.vezes, 0);
  return {
    aplicada: tecnicas.reduce((n, t) => n + soma(t.finalizacoesAplicadas), 0),
    sofrida: tecnicas.reduce((n, t) => n + soma(t.finalizacoesSofridas), 0),
  };
}

export function trocaApagaListas(tecnica: Tecnica, novoTipo: TipoTecnica): boolean {
  return novoTipo === "finalizacao" && !!(tecnica.finalizacoesSofridas?.length || tecnica.finalizacoesAplicadas?.length);
}

function montar(id: string, entrada: EntradaTecnica): Tecnica {
  const base: Tecnica = { id, nome: entrada.nome.trim(), tipo: entrada.tipo, confianca: entrada.confianca };
  if (entrada.tipo === "finalizacao") return base;
  return {
    ...base,
    ...(entrada.finalizacoesSofridas?.length ? { finalizacoesSofridas: entrada.finalizacoesSofridas } : {}),
    ...(entrada.finalizacoesAplicadas?.length ? { finalizacoesAplicadas: entrada.finalizacoesAplicadas } : {}),
  };
}

export function incluirTecnica(tecnicas: Tecnica[], entrada: EntradaTecnica, id: string): Tecnica[] | "duplicado" {
  if (nomeDuplicado(tecnicas, entrada.tipo, entrada.nome)) return "duplicado";
  return [...tecnicas, montar(id, entrada)];
}

export function substituirTecnica(tecnicas: Tecnica[], id: string, entrada: EntradaTecnica): Tecnica[] | "duplicado" | "em-uso" {
  const atual = tecnicas.find((t) => t.id === id);
  if (!atual) return tecnicas;
  if (atual.tipo === "finalizacao" && entrada.tipo !== "finalizacao" && usosDaFinalizacao(tecnicas, id) > 0) return "em-uso";
  if (nomeDuplicado(tecnicas, entrada.tipo, entrada.nome, id)) return "duplicado";
  return tecnicas.map((t) => (t.id === id ? montar(id, entrada) : t));
}

export function removerTecnica(tecnicas: Tecnica[], id: string): Tecnica[] | "em-uso" {
  const alvo = tecnicas.find((t) => t.id === id);
  if (alvo?.tipo === "finalizacao" && usosDaFinalizacao(tecnicas, id) > 0) return "em-uso";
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
