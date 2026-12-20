import type { ContextoTecnica, EntradaTecnica, SessaoJiujitsu, Tecnica, TipoTecnica } from "@/types";
import { cargasVazias, diasEntre, fadigaAcumulada, type CargasPorGrupo, type GrupoMuscular, type NivelFadiga } from "@/lib/corpo";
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

export const CONTEXTOS_TECNICA: readonly ContextoTecnica[] = ["pesado", "azul", "roxa", "marrom", "preta"];
export type ContextoRadar = "base" | ContextoTecnica;
/** Contextos do radar mais a Defesa, que tem nota própria. */
export type NotaRadar = ContextoRadar | "defesa";

export const ROTULOS_CONTEXTO: Record<ContextoRadar, string> = {
  base: "Faixa branca",
  pesado: "Pesado",
  azul: "Faixa azul",
  roxa: "Faixa roxa",
  marrom: "Faixa marrom",
  preta: "Faixa preta",
};

export const LIMITE_DOMINADA = 6;
export const CONFIANCA_MAXIMA = 10;

export interface TecnicaCatalogo {
  nome: string;
  tipo: TipoTecnica;
}

/** Catálogo fixo de técnicas comuns do Jiu-jitsu, só de sugestão: escolher uma preenche nome e tipo ao criar uma técnica. */
export const CATALOGO_TECNICAS_BJJ: readonly TecnicaCatalogo[] = [
  { nome: "Guarda fechada", tipo: "guarda" },
  { nome: "Guarda aberta", tipo: "guarda" },
  { nome: "Meia guarda", tipo: "guarda" },
  { nome: "De La Riva", tipo: "guarda" },
  { nome: "Guarda aranha", tipo: "guarda" },
  { nome: "Guarda borboleta", tipo: "guarda" },
  { nome: "Guarda X", tipo: "guarda" },
  { nome: "50/50", tipo: "guarda" },
  { nome: "Guarda lapela", tipo: "guarda" },
  { nome: "Passagem torreando", tipo: "passagem" },
  { nome: "Passagem de joelhos", tipo: "passagem" },
  { nome: "Passagem long step", tipo: "passagem" },
  { nome: "Passagem leg drag", tipo: "passagem" },
  { nome: "Passagem empilhada", tipo: "passagem" },
  { nome: "Passagem por cima (smash)", tipo: "passagem" },
  { nome: "Montada", tipo: "controle" },
  { nome: "Pegada nas costas", tipo: "controle" },
  { nome: "Joelho na barriga", tipo: "controle" },
  { nome: "100 kg", tipo: "controle" },
  { nome: "Norte-sul", tipo: "controle" },
  { nome: "Side control", tipo: "controle" },
  { nome: "Raspagem da guarda aranha", tipo: "raspagem" },
  { nome: "Raspagem do De La Riva", tipo: "raspagem" },
  { nome: "Raspagem da borboleta", tipo: "raspagem" },
  { nome: "Raspagem do X", tipo: "raspagem" },
  { nome: "Tesoura (scissor sweep)", tipo: "raspagem" },
  { nome: "Flower sweep", tipo: "raspagem" },
  { nome: "Pegada de perna (single leg)", tipo: "queda" },
  { nome: "Pegada de duas pernas (double leg)", tipo: "queda" },
  { nome: "Banco (sentada)", tipo: "queda" },
  { nome: "Ippon seoi nage", tipo: "queda" },
  { nome: "Armlock (chave de braço)", tipo: "finalizacao" },
  { nome: "Triângulo", tipo: "finalizacao" },
  { nome: "Mata-leão", tipo: "finalizacao" },
  { nome: "Kimura", tipo: "finalizacao" },
  { nome: "Americana", tipo: "finalizacao" },
  { nome: "Omoplata", tipo: "finalizacao" },
  { nome: "Guilhotina", tipo: "finalizacao" },
  { nome: "Ezequiel", tipo: "finalizacao" },
  { nome: "Chave de pé (footlock)", tipo: "finalizacao" },
  { nome: "Chamada de guarda sentando", tipo: "chamada_guarda" },
  { nome: "Chamada de guarda puxando pelo pescoço", tipo: "chamada_guarda" },
];
export const PONTAS_MAXIMAS = 10;
export const PONTAS_MINIMAS = 3;

/** Confiança é inteiro de 0 a CONFIANCA_MAXIMA. */
export function confiancaValida(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 0 && valor <= CONFIANCA_MAXIMA;
}

export function limparContextos(contextos: Tecnica["contextos"]): Tecnica["contextos"] {
  if (!contextos) return undefined;
  const limpos: NonNullable<Tecnica["contextos"]> = {};
  for (const c of CONTEXTOS_TECNICA) {
    const nota = contextos[c];
    if (confiancaValida(nota)) limpos[c] = nota;
  }
  return Object.keys(limpos).length ? limpos : undefined;
}

export function notaNoContexto(t: Tecnica, contexto: NotaRadar): number | undefined {
  if (contexto === "defesa") return t.defesa;
  if (t.soDefesa) return undefined;
  return contexto === "base" ? t.confianca : t.contextos?.[contexto];
}

function executadas(tecnicas: Tecnica[]): Tecnica[] {
  return tecnicas.filter((t) => !t.soDefesa);
}

/** Dominada: funciona contra pesados com nota de LIMITE_DOMINADA ou mais. */
export function ehDominada(t: Tecnica): boolean {
  return !t.soDefesa && (t.contextos?.pesado ?? -1) >= LIMITE_DOMINADA;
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
  const contextos = entrada.soDefesa ? undefined : limparContextos(entrada.contextos);
  const base: Tecnica = {
    id,
    nome: entrada.nome.trim(),
    tipo: entrada.tipo,
    confianca: entrada.soDefesa ? 0 : entrada.confianca,
    ...(contextos ? { contextos } : {}),
    ...(confiancaValida(entrada.defesa) ? { defesa: entrada.defesa } : {}),
    ...(entrada.soDefesa ? { soDefesa: true as const } : {}),
  };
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

/** Substitui a sessão do dia (upsert por data); nenhuma técnica marcada remove a sessão daquele dia. */
export function registrarSessao(
  sessoes: SessaoJiujitsu[],
  tecnicaIds: string[],
  gruposMusculares: GrupoMuscular[],
  data: string,
  id: string,
  lutei = false
): SessaoJiujitsu[] {
  const sem = sessoes.filter((s) => s.data !== data);
  return tecnicaIds.length === 0 ? sem : [...sem, { id, data, tecnicaIds, gruposMusculares, ...(lutei ? { lutei: true as const } : {}) }];
}

/** Sessão só de posição vale 7 pontos (fadiga média) por grupo marcado; com luta vale 10, que gasta mais energia. */
const PONTOS_FADIGA_SESSAO_JIU = 7;
const PONTOS_FADIGA_SESSAO_JIU_COM_LUTA = 10;

export function cargasJiujitsuPorGrupo(sessoes: SessaoJiujitsu[]): CargasPorGrupo {
  const cargas = cargasVazias();
  for (const s of sessoes) {
    for (const g of s.gruposMusculares) cargas[g].push({ data: s.data, pontos: s.lutei ? PONTOS_FADIGA_SESSAO_JIU_COM_LUTA : PONTOS_FADIGA_SESSAO_JIU });
  }
  return cargas;
}

export function fadigaJiujitsuPorGrupo(sessoes: SessaoJiujitsu[], hoje: string): Record<GrupoMuscular, NivelFadiga> {
  return fadigaAcumulada(hoje, cargasJiujitsuPorGrupo(sessoes));
}

export interface EixoRadar {
  id: string;
  rotulo: string;
  valor: number;
}

export function mediaPorTipo(tecnicas: Tecnica[]): Record<TipoTecnica, { media: number; quantidade: number }> {
  const r = {} as Record<TipoTecnica, { media: number; quantidade: number }>;
  for (const tipo of TIPOS_TECNICA) {
    const l = executadas(tecnicas).filter((t) => t.tipo === tipo);
    r[tipo] = { media: l.length ? l.reduce((n, t) => n + t.confianca, 0) / l.length : 0, quantidade: l.length };
  }
  return r;
}

export function eixosGeral(tecnicas: Tecnica[]): EixoRadar[] | null {
  if (executadas(tecnicas).length === 0) return null;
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

/** Por Tipo: dominadas sobre o total, em escala de 0 a CONFIANCA_MAXIMA. */
export function dominioPorTipo(tecnicas: Tecnica[]): Record<TipoTecnica, number> {
  const r = {} as Record<TipoTecnica, number>;
  for (const tipo of TIPOS_TECNICA) {
    const l = executadas(tecnicas).filter((t) => t.tipo === tipo);
    r[tipo] = l.length ? (l.filter(ehDominada).length / l.length) * CONFIANCA_MAXIMA : 0;
  }
  return r;
}

/** Média por Tipo só das técnicas com nota no contexto; Tipo sem nenhuma fica em 0. */
export function serieGeralNoContexto(
  tecnicas: Tecnica[],
  contexto: NotaRadar
): { eixos: EixoRadar[]; valores: number[]; avaliadas: number; total: number } {
  const eixos = TIPOS_TECNICA.map((tipo) => ({ id: tipo, rotulo: ROTULOS_TIPO_TECNICA[tipo], valor: 0 }));
  let avaliadas = 0;
  const valores = TIPOS_TECNICA.map((tipo) => {
    const notas = tecnicas
      .filter((t) => t.tipo === tipo)
      .map((t) => notaNoContexto(t, contexto))
      .filter((n): n is number => n !== undefined);
    avaliadas += notas.length;
    return notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : 0;
  });
  return { eixos, valores, avaliadas, total: contexto === "defesa" ? tecnicas.length : executadas(tecnicas).length };
}

export function eixosDoTipo(
  tecnicas: Tecnica[],
  tipo: TipoTecnica,
  contexto: NotaRadar = "base"
): { eixos: EixoRadar[]; truncado: boolean; avaliadas: number; total: number } | null {
  const doTipo = tecnicas.filter((t) => t.tipo === tipo);
  const avaliadas = doTipo.flatMap((t) => {
    const nota = notaNoContexto(t, contexto);
    return nota === undefined ? [] : [{ t, nota }];
  });
  if (avaliadas.length < PONTAS_MINIMAS) return null;
  const escolhidas = [...avaliadas].sort((a, b) => b.nota - a.nota || chave(a.t).localeCompare(chave(b.t))).slice(0, PONTAS_MAXIMAS);
  escolhidas.sort((a, b) => chave(a.t).localeCompare(chave(b.t)));
  return {
    eixos: escolhidas.map(({ t, nota }) => ({ id: t.id, rotulo: t.nome, valor: nota })),
    truncado: avaliadas.length > PONTAS_MAXIMAS,
    avaliadas: avaliadas.length,
    total: contexto === "defesa" ? doTipo.length : executadas(doTipo).length,
  };
}

export function rotuloDiasAtras(dias: number): string {
  if (dias === 0) return "Hoje";
  if (dias === 1) return "Ontem";
  return `há ${dias} dias`;
}

export interface ResumoJiujitsu {
  totalTecnicas: number;
  confiancaMedia: number | null;
  diasDesdeUltimoTreino: number | null;
  maisTreinadaSemana: { tecnica: Tecnica; vezes: number } | null;
}

const JANELA_SEMANA_DIAS = 7;

/** Confiança média ignora técnicas só de defesa, como os radares. */
export function resumoJiujitsu(tecnicas: Tecnica[], sessoes: SessaoJiujitsu[], hoje: string): ResumoJiujitsu {
  const comConfianca = tecnicas.filter((t) => !t.soDefesa);
  const passadas = sessoes.filter((s) => diasEntre(s.data, hoje) >= 0);
  const ultima = passadas.reduce<SessaoJiujitsu | null>((a, s) => (!a || s.data > a.data ? s : a), null);

  const vezes = new Map<string, number>();
  for (const s of passadas) {
    if (diasEntre(s.data, hoje) >= JANELA_SEMANA_DIAS) continue;
    for (const id of s.tecnicaIds) vezes.set(id, (vezes.get(id) ?? 0) + 1);
  }
  const ranking = [...vezes]
    .map(([id, n]) => ({ tecnica: tecnicas.find((t) => t.id === id), vezes: n }))
    .filter((r): r is { tecnica: Tecnica; vezes: number } => r.tecnica !== undefined)
    .sort((a, b) => b.vezes - a.vezes || a.tecnica.nome.localeCompare(b.tecnica.nome));

  return {
    totalTecnicas: tecnicas.length,
    confiancaMedia: comConfianca.length ? comConfianca.reduce((s, t) => s + t.confianca, 0) / comConfianca.length : null,
    diasDesdeUltimoTreino: ultima ? diasEntre(ultima.data, hoje) : null,
    maisTreinadaSemana: ranking[0] ?? null,
  };
}

/** Sessão mais recente antes de hoje, base do "Repetir as mesmas técnicas". */
export function ultimaSessaoAnterior(sessoes: SessaoJiujitsu[], hoje: string): SessaoJiujitsu | null {
  return sessoes
    .filter((s) => s.data < hoje)
    .reduce<SessaoJiujitsu | null>((a, s) => (!a || s.data > a.data ? s : a), null);
}

export type EstadoDiaJiujitsu = "nenhum" | "posicao" | "luta";

export interface DiaSemanaJiujitsu {
  data: string;
  rotulo: string;
  estado: EstadoDiaJiujitsu;
  ehHoje: boolean;
}

export interface SemanaJiujitsu {
  dias: DiaSemanaJiujitsu[];
  treinos: number;
  comLuta: number;
}

const ROTULOS_DIA_SEMANA = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

/** Semana de segunda a domingo que contém hoje, com o estado de cada dia. */
export function semanaJiujitsu(sessoes: SessaoJiujitsu[], hoje: string): SemanaJiujitsu {
  const [ano, mes, dia] = hoje.split("-").map(Number);
  const desdeSegunda = (new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay() + 6) % 7;
  const dias = ROTULOS_DIA_SEMANA.map((rotulo, i) => {
    const data = new Date(Date.UTC(ano, mes - 1, dia - desdeSegunda + i)).toISOString().slice(0, 10);
    const sessao = sessoes.find((s) => s.data === data);
    const estado: EstadoDiaJiujitsu = !sessao ? "nenhum" : sessao.lutei ? "luta" : "posicao";
    return { data, rotulo, estado, ehHoje: data === hoje };
  });
  return {
    dias,
    treinos: dias.filter((d) => d.estado !== "nenhum").length,
    comLuta: dias.filter((d) => d.estado === "luta").length,
  };
}
