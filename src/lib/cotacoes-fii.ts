import type { EntradaDividendoFii } from "@/lib/fii";

export type ResultadoCotacoesFii = {
  precos: Record<string, number>;
  dividendos: Record<string, EntradaDividendoFii[]>;
  faixas?: Record<string, { minimo: number; maximo: number }>;
  erro?: string;
};

const BASE_URL = "https://brapi.dev/api/quote";
const TIMEOUT_MS = 8000;

type RespostaBrapi = {
  results?: {
    symbol?: string;
    regularMarketPrice?: number;
    fiftyTwoWeekLow?: number;
    fiftyTwoWeekHigh?: number;
    dividendsData?: { cashDividends?: { rate?: number; paymentDate?: string }[] };
  }[];
};

function dividendosDoAtivo(r: NonNullable<RespostaBrapi["results"]>[number]): EntradaDividendoFii[] {
  return (r.dividendsData?.cashDividends ?? []).flatMap((d) => {
    if (typeof d.rate !== "number" || d.rate < 0 || typeof d.paymentDate !== "string" || d.paymentDate.length < 10) return [];
    return [{ competencia: d.paymentDate.slice(0, 7), dataRecebimento: d.paymentDate.slice(0, 10), valorPorCota: d.rate }];
  });
}

/**
 * Busca preço e histórico de dividendos de cada ticker na brapi.dev; falhas de rede ou de um ticker
 * específico não derrubam os demais. Competência do dividendo = mês do pagamento (a API não distingue).
 */
export async function buscarCotacoesFii(tickers: string[], token: string): Promise<ResultadoCotacoesFii> {
  if (tickers.length === 0) return { precos: {}, dividendos: {} };
  if (!token.trim()) {
    return { precos: {}, dividendos: {}, erro: "Configure o token da brapi.dev em Configurações para atualizar os preços." };
  }

  const controle = new AbortController();
  const timeout = setTimeout(() => controle.abort(), TIMEOUT_MS);
  try {
    const url = `${BASE_URL}/${encodeURIComponent(tickers.join(","))}?dividends=true&token=${encodeURIComponent(token)}`;
    const resposta = await fetch(url, { signal: controle.signal });
    if (!resposta.ok) return { precos: {}, dividendos: {}, erro: `Não foi possível consultar as cotações (HTTP ${resposta.status}).` };

    const corpo = (await resposta.json()) as RespostaBrapi;
    const precos: Record<string, number> = {};
    const dividendos: Record<string, EntradaDividendoFii[]> = {};
    const faixas: Record<string, { minimo: number; maximo: number }> = {};
    for (const r of corpo.results ?? []) {
      if (typeof r.symbol !== "string") continue;
      if (typeof r.regularMarketPrice === "number" && r.regularMarketPrice >= 0) precos[r.symbol] = r.regularMarketPrice;
      const { fiftyTwoWeekLow: minimo, fiftyTwoWeekHigh: maximo } = r;
      if (typeof minimo === "number" && typeof maximo === "number" && minimo > 0 && maximo >= minimo) faixas[r.symbol] = { minimo, maximo };
      const lista = dividendosDoAtivo(r);
      if (lista.length > 0) dividendos[r.symbol] = lista;
    }
    return { precos, dividendos, faixas };
  } catch {
    return { precos: {}, dividendos: {}, erro: "Não foi possível conectar à internet para buscar as cotações." };
  } finally {
    clearTimeout(timeout);
  }
}
