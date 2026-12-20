import type { Transacao } from "@/types";
import { ciclosDoTanque, ehDespesaDeCombustivel, JANELA_CICLOS_TANQUE } from "@/lib/carro";
import { adicionarDias, adicionarMeses } from "@/lib/datas-serie";
import { gerarId } from "@/lib/uuid";

export const HORIZONTE_MESES = 3;

export interface IntervaloSugerido {
  grupoId: string;
  atual: number;
  sugerido: number;
}

/** De N em N dias a partir de inicio até o limite; sempre inclui a data inicial. */
export function datasPorDias(inicio: string, dias: number, limite: string): string[] {
  const datas = [inicio];
  for (let d = adicionarDias(inicio, dias); d <= limite; d = adicionarDias(d, dias)) datas.push(d);
  return datas;
}

function ehPorDias(t: Transacao): boolean {
  return t.tipoRecorrencia === "recorrente_personalizado" && !!t.grupoParcelaId && (t.intervaloDias ?? 0) > 0;
}

function clonar(modelo: Transacao, data: string, dias: number): Transacao {
  const { litros: _l, kmRodados: _k, kmHodometro: _h, precoPorLitro: _p, foraDaReserva: _f, ...resto } = modelo;
  return { ...resto, id: gerarId(), data, intervaloDias: dias, confirmada: false, criadoEm: new Date().toISOString() };
}

function maisRecente(lista: Transacao[]): Transacao {
  return lista.reduce((a, b) => (b.data > a.data ? b : a));
}

/** Gera as ocorrências que faltam até 3 meses depois de hoje. Sem grupoIds, só séries que ainda têm pendente. */
export function completarSeriesPorDias(transacoes: Transacao[], hoje: string, grupoIds?: string[]): Transacao[] {
  const limite = adicionarMeses(hoje, HORIZONTE_MESES);
  const grupos = new Map<string, Transacao[]>();
  for (const t of transacoes) {
    if (!ehPorDias(t)) continue;
    const id = t.grupoParcelaId as string;
    grupos.set(id, [...(grupos.get(id) ?? []), t]);
  }
  const novas: Transacao[] = [];
  for (const [id, membros] of grupos) {
    const pedida = grupoIds ? grupoIds.includes(id) : membros.some((t) => !t.confirmada);
    if (!pedida) continue;
    const ultima = maisRecente(membros);
    const dias = ultima.intervaloDias as number;
    for (const data of datasPorDias(ultima.data, dias, limite).slice(1)) novas.push(clonar(ultima, data, dias));
  }
  return novas.length ? [...transacoes, ...novas] : transacoes;
}

/** Combustível por dias: as pendentes seguintes passam a contar a partir da data real do abastecimento. */
export function reagendarPendentesDeCombustivel(transacoes: Transacao[], confirmadaId: string, novaData: string): Transacao[] {
  const alvo = transacoes.find((t) => t.id === confirmadaId);
  if (!alvo || !ehDespesaDeCombustivel(alvo) || !ehPorDias(alvo)) return transacoes;
  const dias = alvo.intervaloDias as number;
  const pendentes = transacoes
    .filter((t) => t.grupoParcelaId === alvo.grupoParcelaId && !t.confirmada && t.id !== confirmadaId)
    .sort((a, b) => a.data.localeCompare(b.data));
  const datas = new Map(pendentes.map((t, i) => [t.id, adicionarDias(novaData, dias * (i + 1))]));
  return transacoes.map((t) => (datas.has(t.id) ? { ...t, data: datas.get(t.id) as string } : t));
}

/** Média dos últimos 3 ciclos válidos do tanque, quando difere do intervalo da série de combustível mais recente. */
export function intervaloSugerido(transacoes: Transacao[], recusado: number | undefined): IntervaloSugerido | null {
  const series = transacoes.filter((t) => ehDespesaDeCombustivel(t) && ehPorDias(t));
  if (series.length === 0) return null;
  const serie = series.reduce((a, b) => (b.criadoEm > a.criadoEm ? b : a));
  const validos = ciclosDoTanque(transacoes).filter((c) => !c.ignorado).slice(-JANELA_CICLOS_TANQUE);
  if (validos.length < JANELA_CICLOS_TANQUE) return null;
  const sugerido = Math.round(validos.reduce((soma, c) => soma + c.dias, 0) / validos.length);
  const grupoId = serie.grupoParcelaId as string;
  const doGrupo = transacoes.filter((t) => t.grupoParcelaId === grupoId);
  const atual = maisRecente(doGrupo).intervaloDias as number;
  if (sugerido < 1 || sugerido === atual || sugerido === recusado) return null;
  return { grupoId, atual, sugerido };
}

/** Troca as pendentes da série por 3 meses de ocorrências contadas a partir de base. */
export function aplicarIntervalo(transacoes: Transacao[], grupoId: string, dias: number, base: string, hoje: string): Transacao[] {
  const doGrupo = transacoes.filter((t) => t.grupoParcelaId === grupoId);
  if (doGrupo.length === 0) return transacoes;
  const pendentes = doGrupo.filter((t) => !t.confirmada);
  const modelo = pendentes.length ? maisRecente(pendentes) : maisRecente(doGrupo);
  const limite = adicionarMeses(hoje, HORIZONTE_MESES);
  const novas = datasPorDias(base, dias, limite).slice(1).map((data) => clonar(modelo, data, dias));
  return [...transacoes.filter((t) => t.grupoParcelaId !== grupoId || t.confirmada), ...novas];
}
