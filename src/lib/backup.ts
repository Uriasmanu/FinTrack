import type { DadosApp, ExecucaoTreino, SegmentoFii, SerieAcademia, SessaoJiujitsu, Tecnica, TipoTecnica, TreinoAcademia, UnidadeMedida } from "@/types";
import { GRUPOS_MUSCULARES, type GrupoMuscular } from "@/lib/corpo";
import { confiancaValida, contadorValido, limparContextos, TIPOS_TECNICA } from "@/lib/jiujitsu";
import { obterConfigDefault } from "@/data/defaults";
import { departamentoValido } from "@/lib/departamentos-mercado";
import { dataExiste } from "@/lib/datas";

type Objeto = Record<string, unknown>;

function ehObjeto(valor: unknown): valor is Objeto {
  return !!valor && typeof valor === "object" && !Array.isArray(valor);
}

function lista<T>(valor: unknown): T[] {
  return Array.isArray(valor) ? (valor.filter(ehObjeto) as unknown as T[]) : [];
}

function normalizarMultiplicadores(
  padrao: DadosApp["config"]["multiplicadores"],
  bruto: unknown
): DadosApp["config"]["multiplicadores"] {
  const origem = ehObjeto(bruto) ? bruto : {};
  const resultado = { ...padrao };
  for (const chave of Object.keys(padrao) as (keyof typeof padrao)[]) {
    const valor = origem[chave];
    if (typeof valor === "number" && Number.isFinite(valor)) resultado[chave] = valor;
  }
  return resultado;
}

const ORIGENS = ["ifood", "presencial", "outra"];
const UNIDADES = ["g", "kg", "ml", "L", "un"];

function ehNumeroFinito(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function itemMercadoValido(i: unknown): boolean {
  if (!ehObjeto(i) || typeof i.id !== "string" || typeof i.produtoId !== "string") return false;
  const emb = i.embalagem;
  return (
    ehObjeto(emb) &&
    ehNumeroFinito(emb.valor) &&
    emb.valor > 0 &&
    UNIDADES.includes(emb.unidade as string) &&
    ehNumeroFinito(i.quantidade) &&
    i.quantidade > 0 &&
    ehNumeroFinito(i.precoPorEmbalagem) &&
    i.precoPorEmbalagem >= 0
  );
}

function limparSobra(item: Objeto): Objeto {
  const { sobra, ...resto } = item;
  return ehNumeroFinito(sobra) && sobra > 0 ? { ...resto, sobra } : resto;
}

function ajustesValidos(bruto: unknown): never[] {
  if (!Array.isArray(bruto)) return [];
  return bruto.filter(
    (a) => ehObjeto(a) && typeof a.descricao === "string" && ehNumeroFinito(a.valor) && a.valor >= 0
  ) as never[];
}

function quantidadeCostumeiraValida(v: unknown): v is { valor: string; unidade: UnidadeMedida } {
  return ehObjeto(v) && typeof v.valor === "string" && UNIDADES.includes(v.unidade as string);
}

function normalizarProduto(p: Objeto): DadosApp["produtosMercado"][number] | null {
  if (typeof p.id !== "string" || typeof p.nome !== "string" || !p.nome.trim()) return null;
  return {
    id: p.id,
    nome: p.nome,
    ...(typeof p.marca === "string" ? { marca: p.marca } : {}),
    ...(departamentoValido(p.departamentoId) ? { departamentoId: p.departamentoId } : {}),
    ...(p.vendidoPorPeso === true ? { vendidoPorPeso: true as const } : {}),
    ...(p.repoeRegularmente === true ? { repoeRegularmente: true as const } : {}),
    ...(quantidadeCostumeiraValida(p.quantidadeCostumeira) ? { quantidadeCostumeira: p.quantidadeCostumeira } : {}),
  };
}

// Compra com item sem produtoId e embalagem é do formato antigo (ou inválida) e é descartada.
function normalizarCompra(c: Objeto): DadosApp["comprasMercado"][number] | null {
  if (typeof c.id !== "string" || typeof c.data !== "string") return null;
  if (!Array.isArray(c.itens) || c.itens.length === 0 || !c.itens.every(itemMercadoValido)) return null;
  return {
    ...(c as unknown as DadosApp["comprasMercado"][number]),
    itens: (c.itens as Objeto[]).map(limparSobra) as unknown as DadosApp["comprasMercado"][number]["itens"],
    origem: ORIGENS.includes(c.origem as string) ? (c.origem as "ifood") : "outra",
    taxas: ajustesValidos(c.taxas),
    descontos: ajustesValidos(c.descontos),
    criadoEm: typeof c.criadoEm === "string" ? c.criadoEm : `${c.data}T00:00:00.000Z`,
  };
}

function normalizarCompraFii(c: Objeto): DadosApp["ativosFii"][number]["compras"][number] | null {
  if (typeof c.id !== "string" || typeof c.data !== "string" || !dataExiste(c.data)) return null;
  if (!ehNumeroFinito(c.quantidadeCotas) || c.quantidadeCotas <= 0) return null;
  if (c.precoCota !== null && !(ehNumeroFinito(c.precoCota) && c.precoCota >= 0)) return null;
  return {
    id: c.id,
    data: c.data,
    quantidadeCotas: c.quantidadeCotas,
    precoCota: c.precoCota === null ? null : (c.precoCota as number),
    criadoEm: typeof c.criadoEm === "string" ? c.criadoEm : `${c.data}T00:00:00.000Z`,
  };
}

function normalizarDividendoFii(d: Objeto): DadosApp["ativosFii"][number]["dividendos"][number] | null {
  if (typeof d.id !== "string" || typeof d.competencia !== "string" || !d.competencia.trim()) return null;
  if (typeof d.dataRecebimento !== "string" || !dataExiste(d.dataRecebimento)) return null;
  if (!ehNumeroFinito(d.valorPorCota) || d.valorPorCota < 0) return null;
  return {
    id: d.id,
    competencia: d.competencia,
    dataRecebimento: d.dataRecebimento,
    valorPorCota: d.valorPorCota,
    ...(d.daApi === true ? { daApi: true } : {}),
    criadoEm: typeof d.criadoEm === "string" ? d.criadoEm : `${d.dataRecebimento}T00:00:00.000Z`,
  };
}

const SEGMENTOS_FII: readonly SegmentoFii[] = ["tijolo", "papel", "hibrido", "fof"];

function normalizarAtivoFii(a: Objeto): DadosApp["ativosFii"][number] | null {
  if (typeof a.id !== "string" || typeof a.ticker !== "string" || !a.ticker.trim()) return null;
  if (!Number.isInteger(a.diaDividendo) || (a.diaDividendo as number) < 1 || (a.diaDividendo as number) > 31) return null;
  return {
    id: a.id,
    ticker: a.ticker,
    segmento: SEGMENTOS_FII.includes(a.segmento as SegmentoFii) ? (a.segmento as SegmentoFii) : "tijolo",
    diaDividendo: a.diaDividendo as number,
    ...(typeof a.contaDividendoId === "string" ? { contaDividendoId: a.contaDividendoId } : {}),
    compras: lista<Objeto>(a.compras).flatMap((c) => {
      const compra = normalizarCompraFii(c);
      return compra ? [compra] : [];
    }),
    dividendos: lista<Objeto>(a.dividendos).flatMap((d) => {
      const dividendo = normalizarDividendoFii(d);
      return dividendo ? [dividendo] : [];
    }),
    ...(Array.isArray(a.receitasGeradas)
      ? { receitasGeradas: a.receitasGeradas.filter((m): m is string => typeof m === "string") }
      : {}),
    ...(typeof a.observacoes === "string" && a.observacoes.trim() ? { observacoes: a.observacoes } : {}),
    ...(ehNumeroFinito(a.dividendoEsperadoPorCota) && (a.dividendoEsperadoPorCota as number) >= 0
      ? { dividendoEsperadoPorCota: a.dividendoEsperadoPorCota as number }
      : {}),
    ...(ehNumeroFinito(a.precoAtualCota) && (a.precoAtualCota as number) >= 0
      ? { precoAtualCota: a.precoAtualCota as number, ...(a.precoAtualCotaDaApi === true ? { precoAtualCotaDaApi: true } : {}) }
      : {}),
    ...(faixaValida(a.faixa12Meses) ? { faixa12Meses: { minimo: a.faixa12Meses.minimo, maximo: a.faixa12Meses.maximo } } : {}),
    ativo: a.ativo !== false,
    criadoEm: typeof a.criadoEm === "string" ? a.criadoEm : new Date().toISOString(),
  };
}

function faixaValida(v: unknown): v is { minimo: number; maximo: number } {
  return ehObjeto(v) && ehNumeroFinito(v.minimo) && ehNumeroFinito(v.maximo) && v.minimo > 0 && v.maximo >= v.minimo;
}

function normalizarCalibragem(c: Objeto): DadosApp["calibragens"][number] | null {
  if (typeof c.id !== "string" || typeof c.data !== "string" || !dataExiste(c.data)) return null;
  return ehNumeroFinito(c.psi) && c.psi > 0 ? { id: c.id, data: c.data, psi: c.psi } : { id: c.id, data: c.data };
}

/** Formato antigo: soma `vezes` das linhas por Finalização, ignorando linhas inválidas. */
function somarLinhasAntigas(bruto: unknown, finalizacoes: Set<string>, destino: Map<string, number>): void {
  if (!Array.isArray(bruto)) return;
  for (const l of bruto) {
    if (!ehObjeto(l) || typeof l.finalizacaoId !== "string" || !finalizacoes.has(l.finalizacaoId)) continue;
    if (!contadorValido(l.vezes)) continue;
    destino.set(l.finalizacaoId, (destino.get(l.finalizacaoId) ?? 0) + l.vezes);
  }
}

function gruposMuscularesValidos(v: unknown): GrupoMuscular[] {
  if (!Array.isArray(v)) return [];
  return v.filter((g): g is GrupoMuscular => GRUPOS_MUSCULARES.includes(g));
}

function normalizarTecnicas(bruto: unknown): Tecnica[] {
  const vistos = new Set<string>();
  const validas: Objeto[] = [];
  for (const t of lista<Objeto>(bruto)) {
    const tipo = t.tipo === "contencao" ? "controle" : t.tipo;
    if (typeof t.id !== "string" || vistos.has(t.id)) continue;
    if (typeof t.nome !== "string" || !t.nome.trim()) continue;
    if (!TIPOS_TECNICA.includes(tipo as TipoTecnica) || !confiancaValida(t.confianca)) continue;
    vistos.add(t.id);
    validas.push({ ...t, tipo });
  }
  const finalizacoes = new Set(validas.filter((t) => t.tipo === "finalizacao").map((t) => t.id as string));
  const migradoFinalizei = new Map<string, number>();
  const migradoFinalizaram = new Map<string, number>();
  for (const t of validas.filter((x) => x.tipo !== "finalizacao")) {
    somarLinhasAntigas(t.finalizacoesAplicadas, finalizacoes, migradoFinalizei);
    somarLinhasAntigas(t.finalizacoesSofridas, finalizacoes, migradoFinalizaram);
  }
  return validas.map((t) => {
    const soDefesa = t.soDefesa === true;
    const contextos = soDefesa ? undefined : limparContextos(t.contextos as Tecnica["contextos"]);
    const base: Tecnica = {
      id: t.id as string,
      nome: (t.nome as string).trim(),
      tipo: t.tipo as TipoTecnica,
      confianca: soDefesa ? 0 : (t.confianca as number),
      ...(contextos ? { contextos } : {}),
      ...(confiancaValida(t.defesa) ? { defesa: t.defesa } : {}),
      ...(soDefesa ? { soDefesa: true as const } : {}),
    };
    if (base.tipo !== "finalizacao") return base;
    const finalizei = (contadorValido(t.finalizei) ? t.finalizei : 0) + (migradoFinalizei.get(base.id) ?? 0);
    const finalizaram = (contadorValido(t.finalizaram) ? t.finalizaram : 0) + (migradoFinalizaram.get(base.id) ?? 0);
    return {
      ...base,
      ...(finalizei > 0 ? { finalizei } : {}),
      ...(finalizaram > 0 ? { finalizaram } : {}),
    };
  });
}

function normalizarTransacao(t: Objeto): Objeto {
  const { litros, kmRodados, kmHodometro, precoPorLitro, foraDaReserva, ...resto } = t;
  return {
    ...resto,
    ...(foraDaReserva === true ? { foraDaReserva } : {}),
    ...(ehNumeroFinito(litros) && litros > 0 ? { litros } : {}),
    ...(ehNumeroFinito(kmRodados) && kmRodados > 0 ? { kmRodados } : {}),
    ...(ehNumeroFinito(kmHodometro) && kmHodometro > 0 ? { kmHodometro } : {}),
    ...(ehNumeroFinito(precoPorLitro) && precoPorLitro > 0 ? { precoPorLitro } : {}),
  };
}

function leituraKmValida(v: unknown): v is { data: string; km: number } {
  return ehObjeto(v) && typeof v.data === "string" && dataExiste(v.data) && ehNumeroFinito(v.km) && v.km >= 0;
}

function normalizarConfigCarro(config: Partial<DadosApp["config"]>): Partial<DadosApp["config"]> {
  const { intervaloCalibragemDias, horaLembrete, lembretesAtivos, leituraKm, intervaloCombustivelRecusado, placaCarro, ...resto } =
    config;
  return {
    ...resto,
    ...(leituraKmValida(leituraKm) ? { leituraKm: { data: leituraKm.data, km: leituraKm.km } } : {}),
    ...(Number.isInteger(intervaloCalibragemDias) && (intervaloCalibragemDias as number) > 0 ? { intervaloCalibragemDias } : {}),
    ...(typeof horaLembrete === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(horaLembrete) ? { horaLembrete } : {}),
    ...(typeof lembretesAtivos === "boolean" ? { lembretesAtivos } : {}),
    ...(Number.isInteger(intervaloCombustivelRecusado) && (intervaloCombustivelRecusado as number) > 0 ? { intervaloCombustivelRecusado } : {}),
    ...(typeof placaCarro === "string" && placaCarro.trim() ? { placaCarro: placaCarro.trim() } : {}),
  };
}

function normalizarSessaoJiujitsu(s: Objeto): SessaoJiujitsu | null {
  if (typeof s.id !== "string" || typeof s.data !== "string" || !dataExiste(s.data)) return null;
  if (!Array.isArray(s.tecnicaIds) || s.tecnicaIds.length === 0 || !s.tecnicaIds.every((t) => typeof t === "string")) return null;
  return {
    id: s.id,
    data: s.data,
    tecnicaIds: s.tecnicaIds as string[],
    gruposMusculares: gruposMuscularesValidos(s.gruposMusculares),
    ...(s.lutei === true ? { lutei: true as const } : {}),
  };
}

function normalizarTreinoAcademia(t: Objeto): TreinoAcademia | null {
  if (typeof t.id !== "string" || typeof t.nome !== "string" || !t.nome.trim()) return null;
  if (!Array.isArray(t.aparelhoIds) || t.aparelhoIds.length === 0 || !t.aparelhoIds.every((a) => typeof a === "string")) return null;
  return { id: t.id, nome: t.nome, aparelhoIds: t.aparelhoIds as string[] };
}

function normalizarSerieAcademia(s: Objeto): SerieAcademia | null {
  if (typeof s.id !== "string" || typeof s.treinoId !== "string" || typeof s.aparelhoId !== "string") return null;
  if (typeof s.data !== "string" || !dataExiste(s.data)) return null;
  const cardio = s.minutos !== undefined;
  if (cardio && (!ehNumeroFinito(s.minutos) || s.minutos <= 0)) return null;
  if (s.nivel !== undefined && (!ehNumeroFinito(s.nivel) || s.nivel < 0)) return null;
  if (!ehNumeroFinito(s.carga) || s.carga < 0) return null;
  if (!ehNumeroFinito(s.reps) || s.reps < 0 || (!cardio && s.reps === 0)) return null;
  if (!Number.isInteger(s.serie) || (s.serie as number) <= 0) return null;
  return {
    id: s.id,
    treinoId: s.treinoId,
    aparelhoId: s.aparelhoId,
    data: s.data,
    carga: s.carga,
    reps: s.reps,
    ...(cardio ? { minutos: s.minutos as number } : {}),
    ...(cardio && s.nivel !== undefined ? { nivel: s.nivel as number } : {}),
    serie: s.serie as number,
    criadoEm: typeof s.criadoEm === "string" ? s.criadoEm : `${s.data}T00:00:00.000Z`,
    ...(typeof s.execucaoId === "string" ? { execucaoId: s.execucaoId } : {}),
  };
}

function normalizarExecucaoTreino(e: Objeto): ExecucaoTreino | null {
  if (typeof e.id !== "string" || typeof e.treinoId !== "string") return null;
  if (typeof e.data !== "string" || !dataExiste(e.data)) return null;
  if (!Array.isArray(e.aparelhoIds) || !e.aparelhoIds.every((a) => typeof a === "string")) return null;
  if (typeof e.inicio !== "string") return null;
  const fimValido = typeof e.fim === "string";
  return {
    id: e.id,
    treinoId: e.treinoId,
    data: e.data,
    aparelhoIds: e.aparelhoIds as string[],
    inicio: e.inicio,
    ...(fimValido ? { fim: e.fim as string } : {}),
    ...(fimValido && ehNumeroFinito(e.duracaoSegundos) && e.duracaoSegundos >= 0 ? { duracaoSegundos: e.duracaoSegundos } : {}),
  };
}

/** Separa "nada armazenado" de "armazenado mas ilegível", para não apagar o segundo em silêncio. */
export function lerArmazenado(texto: string | undefined): { dados: DadosApp | null; corrompido: boolean } {
  if (!texto) return { dados: null, corrompido: false };
  const dados = parseBackup(texto);
  return { dados, corrompido: dados === null };
}

/** Devolve null se o texto não for um backup válido; chaves desconhecidas são descartadas. */
export function parseBackup(json: string): DadosApp | null {
  let bruto: unknown;
  try {
    bruto = JSON.parse(json);
  } catch {
    return null;
  }
  if (!ehObjeto(bruto) || !Array.isArray(bruto.transacoes)) return null;

  const padrao = obterConfigDefault();
  const config = normalizarConfigCarro((ehObjeto(bruto.config) ? bruto.config : {}) as Partial<DadosApp["config"]>);

  return {
    transacoes: lista<Objeto>(bruto.transacoes).map(normalizarTransacao) as unknown as DadosApp["transacoes"],
    categorias: lista(bruto.categorias),
    contas: lista(bruto.contas),
    cartoes: lista(bruto.cartoes),
    metas: lista<DadosApp["metas"][number]>(bruto.metas).map((m) => ({
      ...m,
      receitasBase: Array.isArray(m.receitasBase) ? m.receitasBase : [],
    })),
    ativosFii: lista<Objeto>(bruto.ativosFii).flatMap((a) => {
      const ativo = normalizarAtivoFii(a);
      return ativo ? [ativo] : [];
    }),
    produtosMercado: lista<Objeto>(bruto.produtosMercado).flatMap((p) => {
      const produto = normalizarProduto(p);
      return produto ? [produto] : [];
    }),
    comprasMercado: lista<Objeto>(bruto.comprasMercado).flatMap((c) => {
      const compra = normalizarCompra(c);
      return compra ? [compra] : [];
    }),
    calibragens: lista<Objeto>(bruto.calibragens).flatMap((c) => {
      const calibragem = normalizarCalibragem(c);
      return calibragem ? [calibragem] : [];
    }),
    tecnicas: normalizarTecnicas(bruto.tecnicas),
    sessoesJiujitsu: lista<Objeto>(bruto.sessoesJiujitsu).flatMap((s) => {
      const sessao = normalizarSessaoJiujitsu(s);
      return sessao ? [sessao] : [];
    }),
    treinosAcademia: lista<Objeto>(bruto.treinosAcademia).flatMap((t) => {
      const treino = normalizarTreinoAcademia(t);
      return treino ? [treino] : [];
    }),
    seriesAcademia: lista<Objeto>(bruto.seriesAcademia).flatMap((s) => {
      const serieNormalizada = normalizarSerieAcademia(s);
      return serieNormalizada ? [serieNormalizada] : [];
    }),
    execucoesTreino: lista<Objeto>(bruto.execucoesTreino).flatMap((e) => {
      const execucao = normalizarExecucaoTreino(e);
      return execucao ? [execucao] : [];
    }),
    config: {
      ...padrao,
      ...config,
      multiplicadores: normalizarMultiplicadores(padrao.multiplicadores, config.multiplicadores),
    },
  };
}
