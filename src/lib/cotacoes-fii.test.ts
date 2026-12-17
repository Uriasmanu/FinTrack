import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarCotacoesFii } from "@/lib/cotacoes-fii";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("buscarCotacoesFii", () => {
  it("sem tickers não chama a API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await buscarCotacoesFii([], "token")).toEqual({ precos: {} });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sem token, avisa sem chamar a API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const r = await buscarCotacoesFii(["XPTO11"], "");
    expect(r.precos).toEqual({});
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

  it("HTTP com erro devolve precos vazio e mensagem de erro", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401 }));
    const r = await buscarCotacoesFii(["XPTO11"], "token-invalido");
    expect(r.precos).toEqual({});
    expect(r.erro).toContain("401");
  });

  it("falha de rede devolve precos vazio e mensagem de erro", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("network down"))
    );
    const r = await buscarCotacoesFii(["XPTO11"], "token");
    expect(r.precos).toEqual({});
    expect(r.erro).toContain("internet");
  });
});
