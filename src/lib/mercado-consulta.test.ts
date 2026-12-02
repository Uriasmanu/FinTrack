import { describe, it, expect } from "vitest";
import {
  calcularVariacao,
  consultarPrecos,
  pontosDoProduto,
  resumirProduto,
  ultimoPorOrigem,
} from "@/lib/mercado-consulta";
import type { CompraMercado, Embalagem, OrigemCompra, ProdutoMercado } from "@/types";

const CAFE: ProdutoMercado = { id: "p1", nome: "Café", marca: "Pilão" };
const G500: Embalagem = { valor: 500, unidade: "g" };

function compra(
  id: string,
  data: string,
  origem: OrigemCompra,
  itens: { produtoId?: string; embalagem?: Embalagem; quantidade?: number; preco: number }[]
): CompraMercado {
  return {
    id,
    data,
    origem,
    itens: itens.map((i, n) => ({
      id: `${id}-${n}`,
      produtoId: i.produtoId ?? "p1",
      embalagem: i.embalagem ?? G500,
      quantidade: i.quantidade ?? 1,
      precoPorEmbalagem: i.preco,
    })),
    taxas: [],
    descontos: [],
    criadoEm: `${data}T00:00:00Z`,
  };
}

describe("mercado-consulta", () => {
  it("subiu: 40/kg em 01/10 e 44/kg em 01/11 na mesma origem dá +10%", () => {
    const compras = [
      compra("a", "2026-10-01", "presencial", [{ preco: 20 }]),
      compra("b", "2026-11-01", "presencial", [{ preco: 22 }]),
    ];
    const v = calcularVariacao(pontosDoProduto("p1", compras));
    expect(v.tipo).toBe("subiu");
    if (v.tipo === "primeira") throw new Error("inesperado");
    expect(v.percentual).toBeCloseTo(10, 6);
    expect(v.diferenca).toBeCloseTo(4, 6);
    expect(v.dataAnterior).toBe("2026-10-01");
  });
  it("desceu quando o preço cai e estável quando varia menos de 1%", () => {
    const desce = [compra("a", "2026-10-01", "presencial", [{ preco: 20 }]), compra("b", "2026-11-01", "presencial", [{ preco: 18 }])];
    expect(calcularVariacao(pontosDoProduto("p1", desce)).tipo).toBe("desceu");
    const igual = [compra("a", "2026-10-01", "presencial", [{ preco: 20 }]), compra("b", "2026-11-01", "presencial", [{ preco: 20.1 }])];
    expect(calcularVariacao(pontosDoProduto("p1", igual)).tipo).toBe("estavel");
  });
  it("primeira compra não tem seta", () => {
    expect(calcularVariacao(pontosDoProduto("p1", [compra("a", "2026-10-01", "presencial", [{ preco: 20 }])]))).toEqual({
      tipo: "primeira",
    });
  });
  it("iFood depois de duas presenciais não compara com presencial", () => {
    const compras = [
      compra("a", "2026-10-01", "presencial", [{ preco: 20 }]),
      compra("b", "2026-11-01", "presencial", [{ preco: 22 }]),
      compra("c", "2026-11-10", "ifood", [{ preco: 26 }]),
    ];
    expect(resumirProduto(CAFE, compras, "todas")!.variacao.tipo).toBe("primeira");
    const presencial = resumirProduto(CAFE, compras, "presencial")!;
    expect(presencial.variacao.tipo).toBe("subiu");
    const porOrigem = ultimoPorOrigem("p1", compras);
    expect(porOrigem.presencial?.precoPorUnidadeBase).toBeCloseTo(44, 6);
    expect(porOrigem.ifood?.precoPorUnidadeBase).toBeCloseTo(52, 6);
  });
  it("duas linhas do mesmo Produto na mesma compra viram um ponto ponderado", () => {
    const compras = [
      compra("a", "2026-10-01", "presencial", [
        { preco: 20 },
        { embalagem: { valor: 1, unidade: "kg" }, preco: 36 },
      ]),
    ];
    const pontos = pontosDoProduto("p1", compras);
    expect(pontos).toHaveLength(1);
    expect(pontos[0].precoPorUnidadeBase).toBeCloseTo(56 / 1.5, 6);
    expect(pontos[0].quantidadeBase).toBeCloseTo(1.5, 6);
    expect(pontos[0].valorPago).toBeCloseTo(56, 6);
    expect(pontos[0].itensOrigem).toHaveLength(2);
  });
  it("ponto de preço traz a quantidade e o valor pago da compra", () => {
    const compras = [compra("a", "2026-10-01", "presencial", [{ embalagem: { valor: 2.114, unidade: "kg" }, preco: 57.04 }])];
    const pontos = pontosDoProduto("p1", compras);
    expect(pontos[0].quantidadeBase).toBeCloseTo(2.114, 6);
    expect(pontos[0].valorPago).toBeCloseTo(57.04, 6);
    expect(pontos[0].itensOrigem).toEqual([{ embalagem: { valor: 2.114, unidade: "kg" }, quantidade: 1 }]);
  });
  it("item com preço 0 não entra no histórico", () => {
    expect(pontosDoProduto("p1", [compra("a", "2026-10-01", "presencial", [{ preco: 0 }])])).toEqual([]);
  });
  it("brinde na mesma compra de uma linha paga não dilui o preço", () => {
    const compras = [
      compra("a", "2026-10-01", "presencial", [
        { embalagem: { valor: 1, unidade: "kg" }, preco: 36 },
        { embalagem: { valor: 1, unidade: "kg" }, preco: 0 },
      ]),
    ];
    expect(pontosDoProduto("p1", compras)[0].precoPorUnidadeBase).toBeCloseTo(36, 6);
  });
  it("dimensão diferente não se mistura: depois de 1 un a 8, a variação ignora os pontos em kg", () => {
    const compras = [
      compra("a", "2026-10-01", "presencial", [{ preco: 20 }]),
      compra("b", "2026-11-01", "presencial", [{ embalagem: { valor: 1, unidade: "un" }, preco: 8 }]),
    ];
    const r = resumirProduto(CAFE, compras, "todas")!;
    expect(r.variacao.tipo).toBe("primeira");
    expect(r.unidadeBase).toBe("un");
    expect(r.menor).toBeCloseTo(8, 6);
    expect(r.maior).toBeCloseTo(8, 6);
  });
  it("consultarPrecos agrupa marcas do mesmo nome e aponta a mais barata", () => {
    const melitta: ProdutoMercado = { id: "p2", nome: "cafe", marca: "Melitta" };
    const compras = [
      compra("a", "2026-11-01", "presencial", [{ preco: 22 }, { produtoId: "p2", preco: 19 }]),
    ];
    const r = consultarPrecos([CAFE, melitta], compras, "todas", "");
    expect(r).toHaveLength(1);
    expect(r[0].marcas).toHaveLength(2);
    expect(r[0].maisBarata?.produto.marca).toBe("Melitta");
  });
  it("a mais barata só compara marcas cuja última compra é da mesma origem", () => {
    const melitta: ProdutoMercado = { id: "p2", nome: "Café", marca: "Melitta" };
    const compras = [
      compra("a", "2026-11-01", "presencial", [{ preco: 22 }]),
      compra("b", "2026-11-10", "ifood", [{ produtoId: "p2", preco: 15 }]),
    ];
    expect(consultarPrecos([CAFE, melitta], compras, "todas", "")[0].maisBarata).toBeNull();
    expect(consultarPrecos([CAFE, melitta], compras, "ifood", "")[0].maisBarata).toBeNull();
  });
  it("o histórico do resumo inclui os pontos de outra dimensão", () => {
    const compras = [
      compra("a", "2026-10-01", "presencial", [{ preco: 20 }]),
      compra("b", "2026-11-01", "presencial", [{ embalagem: { valor: 1, unidade: "un" }, preco: 8 }]),
    ];
    const r = resumirProduto(CAFE, compras, "todas")!;
    expect(r.historico.map((p) => p.dimensao)).toEqual(["massa", "contagem"]);
    expect(r.pontos).toHaveLength(1);
  });
  it("uma só marca não tem mais barata", () => {
    const r = consultarPrecos([CAFE], [compra("a", "2026-11-01", "presencial", [{ preco: 22 }])], "todas", "");
    expect(r[0].maisBarata).toBeNull();
  });
  it("busca filtra por nome sem acento e Produto sem compra não aparece", () => {
    const leite: ProdutoMercado = { id: "p3", nome: "Leite" };
    const compras = [compra("a", "2026-11-01", "presencial", [{ preco: 22 }])];
    expect(consultarPrecos([CAFE, leite], compras, "todas", "cafe")).toHaveLength(1);
    expect(consultarPrecos([CAFE, leite], compras, "todas", "leite")).toHaveLength(0);
  });
});
