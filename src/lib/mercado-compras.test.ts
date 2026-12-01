import { describe, it, expect } from "vitest";
import {
  compraParaEntrada,
  registrarCompra,
  removerCompra,
  substituirCompra,
  type EstadoMercado,
} from "@/lib/mercado-compras";
import type { EntradaCompraMercado, LinhaEntradaMercado } from "@/types";

function sequencia() {
  let n = 0;
  return () => `n${++n}`;
}

function linha(nome: string, marca?: string): LinhaEntradaMercado {
  return { nome, marca, embalagem: { valor: 200, unidade: "g" }, quantidade: 2, precoPorEmbalagem: 4.5 };
}

function entrada(...linhas: LinhaEntradaMercado[]): EntradaCompraMercado {
  return { data: "2026-11-20", origem: "ifood", linhas, taxas: [{ descricao: "Entrega", valor: 6.99 }], descontos: [] };
}

const VAZIO: EstadoMercado = { produtosMercado: [], comprasMercado: [] };
const AGORA = "2026-11-20T10:00:00.000Z";

describe("mercado-compras", () => {
  it("registrarCompra cria Produtos novos, gera ids e guarda criadoEm", () => {
    const r = registrarCompra(VAZIO, entrada(linha("Creme de leite", "Mococa"), linha("Leite", "Italac")), {
      novoId: sequencia(),
      agora: AGORA,
    });
    expect(r.produtosMercado).toHaveLength(2);
    expect(r.comprasMercado).toHaveLength(1);
    const c = r.comprasMercado[0];
    expect(c.itens).toHaveLength(2);
    expect(c.criadoEm).toBe(AGORA);
    expect(c.origem).toBe("ifood");
    expect(c.taxas).toEqual([{ descricao: "Entrega", valor: 6.99 }]);
  });
  it("registrar duas compras do mesmo Produto não duplica o Produto", () => {
    const ids = { novoId: sequencia(), agora: AGORA };
    const a = registrarCompra(VAZIO, entrada(linha("Leite", "Italac")), ids);
    const b = registrarCompra(a, entrada(linha("leite", "italac")), ids);
    expect(b.produtosMercado).toHaveLength(1);
    expect(b.comprasMercado).toHaveLength(2);
  });
  it("substituirCompra troca os itens e remove o Produto que ficou sem compra", () => {
    const ids = { novoId: sequencia(), agora: AGORA };
    const a = registrarCompra(VAZIO, entrada(linha("Leite", "Italac")), ids);
    const compraId = a.comprasMercado[0].id;
    const b = substituirCompra(a, compraId, entrada(linha("Café", "Pilão")), ids.novoId);
    expect(b.produtosMercado.map((p) => p.nome)).toEqual(["Café"]);
    expect(b.comprasMercado[0].id).toBe(compraId);
    expect(b.comprasMercado[0].criadoEm).toBe(AGORA);
  });
  it("removerCompra remove a única compra do Produto e o Produto some", () => {
    const a = registrarCompra(VAZIO, entrada(linha("Leite", "Italac")), { novoId: sequencia(), agora: AGORA });
    const b = removerCompra(a, a.comprasMercado[0].id);
    expect(b.comprasMercado).toEqual([]);
    expect(b.produtosMercado).toEqual([]);
  });
  it("removerCompra mantém o Produto que ainda tem outra compra", () => {
    const ids = { novoId: sequencia(), agora: AGORA };
    const a = registrarCompra(VAZIO, entrada(linha("Leite", "Italac")), ids);
    const b = registrarCompra(a, entrada(linha("Leite", "Italac")), ids);
    const c = removerCompra(b, b.comprasMercado[0].id);
    expect(c.produtosMercado).toHaveLength(1);
    expect(c.comprasMercado).toHaveLength(1);
  });
  it("compraParaEntrada devolve nome, marca e embalagem de cada item", () => {
    const a = registrarCompra(VAZIO, entrada(linha("Leite", "Italac")), { novoId: sequencia(), agora: AGORA });
    const e = compraParaEntrada(a.comprasMercado[0], a.produtosMercado);
    expect(e.linhas[0]).toEqual({
      nome: "Leite",
      marca: "Italac",
      embalagem: { valor: 200, unidade: "g" },
      quantidade: 2,
      precoPorEmbalagem: 4.5,
    });
    expect(e.data).toBe("2026-11-20");
    expect(e.origem).toBe("ifood");
  });
});

describe("sobra na edição da compra", () => {
  it("compraParaEntrada devolve a sobra do item", () => {
    const produtos = [{ id: "p1", nome: "Tapioca" }];
    const compra = {
      id: "c1", data: "2026-11-27", origem: "presencial" as const, taxas: [], descontos: [], criadoEm: "",
      itens: [{ id: "i1", produtoId: "p1", embalagem: { valor: 1, unidade: "un" as const }, quantidade: 7, precoPorEmbalagem: 5, sobra: 2 }],
    };
    expect(compraParaEntrada(compra, produtos).linhas[0].sobra).toBe(2);
  });
});
