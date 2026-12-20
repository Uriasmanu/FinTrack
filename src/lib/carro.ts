import type { Calibragem, Config, Transacao } from "@/types";
import { CATEGORIA_COMBUSTIVEL } from "@/lib/categorias-ids";
import { adicionarDias, diasEntre } from "@/lib/datas-serie";

export const INTERVALO_CALIBRAGEM_PADRAO = 15;
export const HORA_LEMBRETE_PADRAO = "09:00";
export const LIMITE_ESTAVEL_CONSUMO = 1;
export const PONTOS_GRAFICO = 12;
export const CAPACIDADE_TANQUE_LITROS = 47;
export const JANELA_MEDIA = 5;

export interface Abastecimento {
  transacaoId: string;
  data: string;
  valor: number;
  litros: number;
  kmRodados: number;
  consumo: number;
  precoPorLitro: number;
  custoPorKm: number;
  foraDaReserva?: boolean;
}

export type TendenciaConsumo =
  | { tipo: "sem-base" }
  | { tipo: "subiu" | "desceu" | "estavel"; percentual: number; atual: number; anterior: number };

export interface ResumoCarro {
  ultimo: Abastecimento | null;
  mediaUltimos: number | null;
  tendencia: TendenciaConsumo;
  mediaGeral: number | null;
  grafico: Abastecimento[];
}

export type StatusCalibragem =
  | { tipo: "sem-registro" }
  | { tipo: "em-dia"; diasRestantes: number; vence: string }
  | { tipo: "atrasada"; diasAtraso: number; vence: string };

export function ehDespesaDeCombustivel(t: Pick<Transacao, "tipo" | "categoriaId">): boolean {
  return t.tipo === "despesa" && t.categoriaId === CATEGORIA_COMBUSTIVEL;
}

/** Combustível confirmado com litros e algum km (hodômetro ou km rodados antigos), do mais antigo ao mais novo. */
export function listarAbastecimentosBase(transacoes: Transacao[]): Abastecimento[] {
  const fontes = transacoes
    .filter(
      (t) =>
        ehDespesaDeCombustivel(t) && t.confirmada && (t.litros ?? 0) > 0 && ((t.kmHodometro ?? 0) > 0 || (t.kmRodados ?? 0) > 0)
    )
    .sort((a, b) => a.data.localeCompare(b.data) || a.criadoEm.localeCompare(b.criadoEm));
  return fontes.map((t, i) => {
    const litros = t.litros as number;
    const anterior = (i > 0 ? fontes[i - 1].kmHodometro : undefined) ?? 0;
    const diferenca = (t.kmHodometro ?? 0) > anterior && anterior > 0 ? (t.kmHodometro as number) - anterior : 0;
    const kmRodados = diferenca > 0 ? diferenca : (t.kmRodados ?? 0);
    return {
      transacaoId: t.id,
      data: t.data,
      valor: t.valor,
      litros,
      kmRodados,
      consumo: kmRodados > 0 ? kmRodados / litros : 0,
      precoPorLitro: t.precoPorLitro ?? t.valor / litros,
      custoPorKm: kmRodados > 0 ? t.valor / kmRodados : 0,
      ...(t.foraDaReserva ? { foraDaReserva: true } : {}),
    };
  });
}

/** Só os abastecimentos com km rodados conhecidos, que servem para consumo e custo por Km. */
export function listarAbastecimentos(transacoes: Transacao[]): Abastecimento[] {
  return listarAbastecimentosBase(transacoes).filter((a) => a.kmRodados > 0);
}

export function mediaPonderada(lista: Abastecimento[]): number | null {
  if (lista.length === 0) return null;
  const km = lista.reduce((soma, a) => soma + a.kmRodados, 0);
  const litros = lista.reduce((soma, a) => soma + a.litros, 0);
  return km / litros;
}

/** Compara a média dos últimos abastecimentos com a de todos os anteriores a eles. */
export function tendenciaConsumo(lista: Abastecimento[]): TendenciaConsumo {
  if (lista.length <= JANELA_MEDIA) return { tipo: "sem-base" };
  const atual = mediaPonderada(lista.slice(-JANELA_MEDIA)) as number;
  const anterior = mediaPonderada(lista.slice(0, -JANELA_MEDIA)) as number;
  const percentual = ((atual - anterior) / anterior) * 100;
  const tipo = Math.abs(percentual) < LIMITE_ESTAVEL_CONSUMO ? "estavel" : percentual > 0 ? "subiu" : "desceu";
  return { tipo, percentual, atual, anterior };
}

export function resumirCarro(transacoes: Transacao[]): ResumoCarro {
  const lista = listarAbastecimentos(transacoes);
  return {
    ultimo: lista[lista.length - 1] ?? null,
    mediaUltimos: mediaPonderada(lista.slice(-JANELA_MEDIA)),
    tendencia: tendenciaConsumo(lista),
    mediaGeral: mediaPonderada(lista),
    grafico: lista.slice(-PONTOS_GRAFICO),
  };
}

export const JANELA_CICLOS_TANQUE = 3;
export const LIMITE_ATENCAO_TANQUE = 0.8;

export interface CicloTanque {
  data: string;
  dias: number;
  km: number;
  ignorado: boolean;
}

export interface NivelTanque {
  fracao: number;
  estado: "normal" | "atencao" | "reserva";
}

/** Um ciclo por abastecimento a partir do segundo: dias desde o anterior e km rodados nele. */
export function ciclosDoTanque(transacoes: Transacao[]): CicloTanque[] {
  const lista = listarAbastecimentosBase(transacoes);
  const ciclos: CicloTanque[] = [];
  for (let i = 1; i < lista.length; i++) {
    const dias = diasEntre(lista[i - 1].data, lista[i].data);
    if (dias <= 0) continue;
    ciclos.push({ data: lista[i].data, dias, km: lista[i].kmRodados, ignorado: lista[i].foraDaReserva === true });
  }
  return ciclos;
}

/** Média dos últimos 3 ciclos não ignorados; null sem nenhum. */
export function referenciaDoTanque(ciclos: CicloTanque[]): { dias: number; km: number } | null {
  const validos = ciclos.filter((c) => !c.ignorado).slice(-JANELA_CICLOS_TANQUE);
  if (validos.length === 0) return null;
  const media = (campo: "dias" | "km") => validos.reduce((soma, c) => soma + c[campo], 0) / validos.length;
  return { dias: media("dias"), km: media("km") };
}

/** O que chegar primeiro, dias ou km, define o quanto do ciclo já foi gasto. */
export function nivelDoTanque(ref: { dias: number; km: number }, atual: { dias: number; km?: number }): NivelTanque {
  const partes: number[] = [];
  if (ref.dias > 0) partes.push(atual.dias / ref.dias);
  if (ref.km > 0 && atual.km !== undefined) partes.push(atual.km / ref.km);
  const fracao = partes.length > 0 ? Math.max(0, ...partes) : 0;
  const estado = fracao >= 1 ? "reserva" : fracao >= LIMITE_ATENCAO_TANQUE ? "atencao" : "normal";
  return { fracao, estado };
}

/** Dias desde o último abastecimento; os km do ciclo só se conhecem no próximo abastecimento. */
export function cicloAtualDoTanque(dataUltimoAbastecimento: string | null, hoje: string): { dias: number } | null {
  if (!dataUltimoAbastecimento) return null;
  return { dias: Math.max(0, diasEntre(dataUltimoAbastecimento, hoje)) };
}

export function statusCalibragem(calibragens: Calibragem[], intervaloDias: number, hoje: string): StatusCalibragem {
  if (calibragens.length === 0) return { tipo: "sem-registro" };
  const ultima = calibragens.reduce((a, b) => (b.data > a.data ? b : a));
  const vence = adicionarDias(ultima.data, intervaloDias);
  const dias = diasEntre(hoje, vence);
  return dias >= 0 ? { tipo: "em-dia", diasRestantes: dias, vence } : { tipo: "atrasada", diasAtraso: -dias, vence };
}

/** Km que o tanque cheio rende no consumo médio informado. */
export function autonomiaEstimada(consumoMedio: number | null): number | null {
  return consumoMedio === null ? null : Math.round(CAPACIDADE_TANQUE_LITROS * consumoMedio);
}

export function formatarConsumo(consumo: number): string {
  return `${consumo.toFixed(1).replace(".", ",")} km/L`;
}

export function configCarro(config: Config): { intervaloCalibragemDias: number; horaLembrete: string; lembretesAtivos: boolean } {
  return {
    intervaloCalibragemDias: config.intervaloCalibragemDias ?? INTERVALO_CALIBRAGEM_PADRAO,
    horaLembrete: config.horaLembrete ?? HORA_LEMBRETE_PADRAO,
    lembretesAtivos: config.lembretesAtivos ?? true,
  };
}
