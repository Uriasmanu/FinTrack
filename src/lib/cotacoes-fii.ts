export type ResultadoCotacoesFii = { precos: Record<string, number>; erro?: string };

const BASE_URL = "https://brapi.dev/api/quote";
const TIMEOUT_MS = 8000;

type RespostaBrapi = { results?: { symbol?: string; regularMarketPrice?: number }[] };

/** Busca o preço atual de cada ticker na brapi.dev; falhas de rede ou de um ticker específico não derrubam os demais. */
export async function buscarCotacoesFii(tickers: string[], token: string): Promise<ResultadoCotacoesFii> {
  if (tickers.length === 0) return { precos: {} };
  if (!token.trim()) return { precos: {}, erro: "Configure o token da brapi.dev em Configurações para atualizar os preços." };

  const controle = new AbortController();
  const timeout = setTimeout(() => controle.abort(), TIMEOUT_MS);
  try {
    const url = `${BASE_URL}/${encodeURIComponent(tickers.join(","))}?token=${encodeURIComponent(token)}`;
    const resposta = await fetch(url, { signal: controle.signal });
    if (!resposta.ok) return { precos: {}, erro: `Não foi possível consultar as cotações (HTTP ${resposta.status}).` };

    const corpo = (await resposta.json()) as RespostaBrapi;
    const precos: Record<string, number> = {};
    for (const r of corpo.results ?? []) {
      if (typeof r.symbol === "string" && typeof r.regularMarketPrice === "number" && r.regularMarketPrice >= 0) {
        precos[r.symbol] = r.regularMarketPrice;
      }
    }
    return { precos };
  } catch {
    return { precos: {}, erro: "Não foi possível conectar à internet para buscar as cotações." };
  } finally {
    clearTimeout(timeout);
  }
}
