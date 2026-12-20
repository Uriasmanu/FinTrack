import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarCotacoesFii } from "@/lib/cotacoes-fii";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("buscarCotacoesFii", () => {
  it("sem tickers não chama a API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await buscarCotacoesFii([], "token")).toEqual({ precos: {}, dividendos: {} });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sem token, avisa sem chamar a API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const r = await buscarCotacoesFii(["XPTO11"], "");
    expect(r.precos).toEqual({});
    expect(r.dividendos).toEqual({});
    expect(r.erro).toContain("token");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("devolve os preços dos tickers encontrados e ignora resultados inválidos", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          results: [
            { symbol: "XPTO11", regularMarketPrice: 95.5 },
            { symbol: "HGLG11", regularMarketPrice: null },
            { regularMarketPrice: 10 },
          ],
        }),
      })
    );
    const r = await buscarCotacoesFii(["XPTO11", "HGLG11"], "token");
    expect(r.precos).toEqual({ XPTO11: 95.5 });
    expect(r.erro).toBeUndefined();
  });

  it("devolve a faixa de 52 semanas só quando mínimo e máximo são válidos", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          results: [
            { symbol: "XPTO11", regularMarketPrice: 9, fiftyTwoWeekLow: 7.6, fiftyTwoWeekHigh: 9.45 },
            { symbol: "HGLG11", regularMarketPrice: 140, fiftyTwoWeekLow: 150, fiftyTwoWeekHigh: 120 },
          ],
        }),
      })
    );
    const r = await buscarCotacoesFii(["XPTO11", "HGLG11"], "token");
    expect(r.faixas).toEqual({ XPTO11: { minimo: 7.6, maximo: 9.45 } });
  });

  it("devolve o histórico de dividendos e ignora entradas sem rate ou data válida", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          results: [
            {
              symbol: "XPTO11",
              regularMarketPrice: 95.5,
              dividendsData: {
                cashDividends: [
                  { rate: 0.85, paymentDate: "2026-11-15T00:00:00.000Z" },
                  { rate: 0.9, paymentDate: "2026-12-15T00:00:00.000Z" },
                  { rate: null, paymentDate: "2026-10-15" },
                  { rate: 0.5, paymentDate: "2026-10" },
                ],
              },
            },
          ],
        }),
      })
    );
    const r = await buscarCotacoesFii(["XPTO11"], "token");
    expect(r.dividendos).toEqual({
      XPTO11: [
        { competencia: "2026-11", dataRecebimento: "2026-11-15", valorPorCota: 0.85 },
        { competencia: "2026-12", dataRecebimento: "2026-12-15", valorPorCota: 0.9 },
      ],
    });
  });

  it("HTTP com erro devolve precos e dividendos vazios e mensagem de erro", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401 }));
    const r = await buscarCotacoesFii(["XPTO11"], "token-invalido");
    expect(r.precos).toEqual({});
    expect(r.dividendos).toEqual({});
    expect(r.erro).toContain("401");
  });

  it("falha de rede devolve precos e dividendos vazios e mensagem de erro", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("network down"))
    );
    const r = await buscarCotacoesFii(["XPTO11"], "token");
    expect(r.precos).toEqual({});
    expect(r.dividendos).toEqual({});
    expect(r.erro).toContain("internet");
  });
});
