import type { AtivoFii, DividendoFii } from "@/types";

export function quantidadeCotasAtual(ativo: AtivoFii): number {
  return ativo.compras.reduce((soma, c) => soma + c.quantidadeCotas, 0);
}

/** Média ponderada só das compras com preço conhecido; null quando nenhuma cota tem preço lembrado. */
export function precoMedioCota(ativo: AtivoFii): number | null {
  const comPreco = ativo.compras.filter((c) => c.precoCota !== null);
  const quantidade = comPreco.reduce((soma, c) => soma + c.quantidadeCotas, 0);
  if (quantidade <= 0) return null;
  const total = comPreco.reduce((soma, c) => soma + c.quantidadeCotas * (c.precoCota as number), 0);
  return total / quantidade;
}

/** Preço usado pra valorar a posição: o editado no card (valor atual conhecido), ou o preço médio de compra. */
export function precoAtualCota(ativo: AtivoFii): number | null {
  return ativo.precoAtualCota ?? precoMedioCota(ativo);
}

/** Posição do preço atual entre o mínimo (0) e o máximo (1) de 12 meses; null sem faixa ou sem preço. */
export function posicaoNaFaixa12Meses(ativo: AtivoFii): number | null {
  const preco = precoAtualCota(ativo);
  const faixa = ativo.faixa12Meses;
  if (preco === null || !faixa) return null;
  if (faixa.maximo === faixa.minimo) return 0.5;
  return Math.min(1, Math.max(0, (preco - faixa.minimo) / (faixa.maximo - faixa.minimo)));
}

export function valorPosicao(ativo: AtivoFii): number | null {
  const preco = precoAtualCota(ativo);
  return preco === null ? null : quantidadeCotasAtual(ativo) * preco;
}

function compararDividendos(a: DividendoFii, b: DividendoFii): number {
  return a.competencia.localeCompare(b.competencia) || a.dataRecebimento.localeCompare(b.dataRecebimento);
}

export function dividendosOrdenados(ativo: AtivoFii): DividendoFii[] {
  return [...ativo.dividendos].sort(compararDividendos);
}

export function ultimoDividendoPorCota(ativo: AtivoFii): DividendoFii | null {
  const ordenados = dividendosOrdenados(ativo);
  return ordenados[ordenados.length - 1] ?? null;
}

export function dividendoMensalAtual(ativo: AtivoFii): number {
  const ultimo = ultimoDividendoPorCota(ativo);
  return ultimo ? ultimo.valorPorCota * quantidadeCotasAtual(ativo) : 0;
}

/** Valor por cota usado pra projetar o recebimento: o editado no card, ou o último dividendo registrado. */
export function dividendoEsperadoPorCota(ativo: AtivoFii): number {
  return ativo.dividendoEsperadoPorCota ?? ultimoDividendoPorCota(ativo)?.valorPorCota ?? 0;
}

export function dividendoEsperadoTotal(ativo: AtivoFii): number {
  return dividendoEsperadoPorCota(ativo) * quantidadeCotasAtual(ativo);
}

export function dividendoAnualAtual(ativo: AtivoFii): number {
  return dividendoMensalAtual(ativo) * 12;
}

export function dyMensalAtual(ativo: AtivoFii): number | null {
  const preco = precoAtualCota(ativo);
  const ultimo = ultimoDividendoPorCota(ativo);
  if (preco === null || preco <= 0 || !ultimo) return null;
  return (ultimo.valorPorCota / preco) * 100;
}

export function dyAnualAtual(ativo: AtivoFii): number | null {
  const mensal = dyMensalAtual(ativo);
  return mensal === null ? null : mensal * 12;
}

export type VariacaoFii =
  | { tipo: "indisponivel" }
  | { tipo: "primeira" }
  | { tipo: "subiu" | "desceu" | "estavel"; atual: number; anterior: number; percentual: number };

export const LIMITE_ESTAVEL_PERCENTUAL_FII = 1;

function variacaoEntre(atual: number, anterior: number): VariacaoFii {
  if (anterior <= 0) return { tipo: "indisponivel" };
  const percentual = ((atual - anterior) / anterior) * 100;
  if (Math.abs(percentual) < LIMITE_ESTAVEL_PERCENTUAL_FII) return { tipo: "estavel", atual, anterior, percentual };
  return { tipo: percentual > 0 ? "subiu" : "desceu", atual, anterior, percentual };
}

/** Compara os dois últimos dividendos por competência; "subiu" é bom (mais dinheiro recebido). */
export function variacaoDividendo(ativo: AtivoFii): VariacaoFii {
  const ordenados = dividendosOrdenados(ativo);
  if (ordenados.length === 0) return { tipo: "indisponivel" };
  if (ordenados.length === 1) return { tipo: "primeira" };
  const [anterior, atual] = ordenados.slice(-2);
  return variacaoEntre(atual.valorPorCota, anterior.valorPorCota);
}

/** Compara as duas compras mais recentes com preço conhecido; "subiu" é bom (cota valorizou). */
export function variacaoPrecoCota(ativo: AtivoFii): VariacaoFii {
  const comPreco = ativo.compras
    .filter((c) => c.precoCota !== null)
    .sort((a, b) => a.data.localeCompare(b.data) || a.criadoEm.localeCompare(b.criadoEm));
  if (comPreco.length === 0) return { tipo: "indisponivel" };
  if (comPreco.length === 1) return { tipo: "primeira" };
  const [anterior, atual] = comPreco.slice(-2);
  return variacaoEntre(atual.precoCota as number, anterior.precoCota as number);
}

export function calcularValorCarteiraFii(ativos: AtivoFii[]): number {
  return ativos.reduce((soma, a) => soma + (valorPosicao(a) ?? 0), 0);
}

export function calcularTotalDividendosMensal(ativos: AtivoFii[]): number {
  return ativos.reduce((soma, a) => soma + dividendoMensalAtual(a), 0);
}

export function calcularTotalDividendosAnual(ativos: AtivoFii[]): number {
  return calcularTotalDividendosMensal(ativos) * 12;
}

/** Ignora, no cálculo, ativos sem preço médio conhecido (não dá pra ponderar algo sem valor). */
export function calcularDyMedioCarteira(ativos: AtivoFii[]): number {
  const valorTotal = calcularValorCarteiraFii(ativos);
  if (valorTotal === 0) return 0;
  const somaPonderada = ativos.reduce((soma, a) => {
    const valor = valorPosicao(a);
    const dy = dyAnualAtual(a);
    if (valor === null || dy === null) return soma;
    return soma + dy * valor;
  }, 0);
  return somaPonderada / valorTotal;
}

export type PontoMensalFii = { competencia: string; precoCota: number | null; dividendoPorCota: number | null };

/**
 * Preço de cada mês: a última compra com preço conhecido até o fim daquele mês (mês corrente usa o preço
 * atual editado, se houver). Comparação de datas como string funciona porque o formato é sempre AAAA-MM-DD.
 */
export function serieMensalFii(ativo: AtivoFii, meses = 6, agora: Date = new Date()): PontoMensalFii[] {
  const comPreco = [...ativo.compras].filter((c) => c.precoCota !== null).sort((a, b) => a.data.localeCompare(b.data));
  const pontos: PontoMensalFii[] = [];
  for (let i = meses - 1; i >= 0; i--) {
    const data = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
    const competencia = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
    const fimDoMes = `${competencia}-31`;
    const ultimaCompra = [...comPreco].reverse().find((c) => c.data <= fimDoMes) ?? null;
    const precoHistorico = ultimaCompra ? (ultimaCompra.precoCota as number) : null;
    const dividendo = ativo.dividendos.find((d) => d.competencia === competencia) ?? null;
    pontos.push({
      competencia,
      precoCota: i === 0 ? (ativo.precoAtualCota ?? precoHistorico) : precoHistorico,
      dividendoPorCota: dividendo ? dividendo.valorPorCota : null,
    });
  }
  return pontos;
}

export function calcularDividendoEsperadoCarteira(ativos: AtivoFii[]): number {
  return ativos.reduce((soma, a) => soma + dividendoEsperadoTotal(a), 0);
}

/** Ativos sem DY calculável (sem preço ou sem dividendo) ficam de fora. */
export function rankingPorDy(ativos: AtivoFii[]): { ativo: AtivoFii; dy: number }[] {
  return ativos
    .flatMap((ativo) => {
      const dy = dyAnualAtual(ativo);
      return dy === null ? [] : [{ ativo, dy }];
    })
    .sort((a, b) => b.dy - a.dy);
}
