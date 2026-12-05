import { describe, it, expect } from "vitest";
import {
  adicionarProdutoCatalogo,
  aplicarCatalogoNasLinhas,
  buscarProdutos,
  chaveProduto,
  definirQuantidadeCostumeira,
  definirRepoeRegularmente,
  mesclarProdutos,
  normalizarTexto,
  removerProdutosSemCompra,
  renomearProduto,
  resolverProdutos,
  sugerirProdutosParecidos,
  ultimaEmbalagem,
  ultimoItemComprado,
} from "@/lib/mercado-produtos";
import type { CompraMercado, ItemMercado, LinhaEntradaMercado, ProdutoMercado } from "@/types";

function sequencia() {
  let n = 0;
  return () => `n${++n}`;
}

function linha(nome: string, marca?: string): LinhaEntradaMercado {
  return { nome, marca, embalagem: { valor: 1, unidade: "kg" }, quantidade: 1, precoPorEmbalagem: 5 };
}

function item(id: string, produtoId: string, valor = 1): ItemMercado {
  return { id, produtoId, embalagem: { valor, unidade: "kg" }, quantidade: 1, precoPorEmbalagem: 5 };
}

function compra(id: string, data: string, itens: ItemMercado[], criadoEm = "2026-01-01T00:00:00Z"): CompraMercado {
  return { id, data, origem: "presencial", itens, taxas: [], descontos: [], criadoEm };
}

const CAFE: ProdutoMercado = { id: "p1", nome: "Café", marca: "Pilão" };

describe("mercado-produtos", () => {
  it("normaliza espaços, caixa e acentos", () => {
    expect(normalizarTexto("  Café   Preto ")).toBe("cafe preto");
  });
  it("Café Três Corações é o mesmo Produto que cafe tres coracoes", () => {
    expect(chaveProduto("Café", "Três Corações")).toBe(chaveProduto("cafe", "tres coracoes"));
  });
  it("marca vazia e marca ausente têm a mesma chave", () => {
    expect(chaveProduto("Arroz", "")).toBe(chaveProduto("Arroz", undefined));
  });
  it("resolverProdutos reaproveita o existente e cria o novo", () => {
    const r = resolverProdutos([CAFE], [linha("cafe", "pilao"), linha("  Leite ", "Italac")], sequencia());
    expect(r.produtos).toHaveLength(2);
    expect(r.itens[0].produtoId).toBe("p1");
    expect(r.itens[1].produtoId).toBe(r.produtos[1].id);
    expect(r.produtos[1].nome).toBe("Leite");
    expect(r.produtos[1].marca).toBe("Italac");
  });
  it("duas linhas do mesmo Produto novo criam um só Produto", () => {
    const r = resolverProdutos([], [linha("Leite", "Italac"), linha("leite", "italac")], sequencia());
    expect(r.produtos).toHaveLength(1);
    expect(r.itens[0].produtoId).toBe(r.itens[1].produtoId);
  });
  it("renomear para a chave de outro Produto devolve 'duplicado'", () => {
    const outro: ProdutoMercado = { id: "p2", nome: "Café", marca: "Melitta" };
    expect(renomearProduto([CAFE, outro], "p2", "cafe", "pilao")).toBe("duplicado");
  });
  it("renomear mantém o id e troca nome e marca", () => {
    const r = renomearProduto([CAFE], "p1", " Café torrado ", "3 Corações");
    expect(r).toEqual([{ id: "p1", nome: "Café torrado", marca: "3 Corações" }]);
  });
  it("mesclar aponta os itens do absorvido para o mantido e remove o absorvido", () => {
    const outro: ProdutoMercado = { id: "p2", nome: "Cafe", marca: "Pilao" };
    const compras = [compra("c1", "2026-01-01", [item("a", "p1")]), compra("c2", "2026-02-01", [item("b", "p2")])];
    const r = mesclarProdutos([CAFE, outro], compras, "p1", "p2");
    expect(r.produtos.map((p) => p.id)).toEqual(["p1"]);
    expect(r.compras.flatMap((c) => c.itens).map((i) => i.produtoId)).toEqual(["p1", "p1"]);
  });
  it("mesclar um Produto com ele mesmo ou com id inexistente não muda nada", () => {
    const compras = [compra("c1", "2026-01-01", [item("a", "p1")])];
    expect(mesclarProdutos([CAFE], compras, "p1", "p1")).toEqual({ produtos: [CAFE], compras });
    expect(mesclarProdutos([CAFE], compras, "p1", "zzz")).toEqual({ produtos: [CAFE], compras });
    expect(mesclarProdutos([CAFE], compras, "zzz", "p1")).toEqual({ produtos: [CAFE], compras });
  });
  it("removerProdutosSemCompra tira o Produto que nenhuma compra usa", () => {
    const outro: ProdutoMercado = { id: "p2", nome: "Leite" };
    const r = removerProdutosSemCompra([CAFE, outro], [compra("c1", "2026-01-01", [item("a", "p1")])]);
    expect(r.map((p) => p.id)).toEqual(["p1"]);
  });
  it("removerProdutosSemCompra poupa quem tem repoeRegularmente mesmo sem nenhuma compra", () => {
    const outro: ProdutoMercado = { id: "p2", nome: "Água de coco", repoeRegularmente: true };
    const r = removerProdutosSemCompra([CAFE, outro], [compra("c1", "2026-01-01", [item("a", "p1")])]);
    expect(r.map((p) => p.id)).toEqual(["p1", "p2"]);
  });
  it("buscar: prefixo antes de contido; texto vazio devolve []", () => {
    const produtos: ProdutoMercado[] = [
      { id: "1", nome: "Creme de leite" },
      { id: "2", nome: "Leite integral" },
      { id: "3", nome: "Leite condensado" },
    ];
    expect(buscarProdutos(produtos, "leite").map((p) => p.nome)).toEqual([
      "Leite condensado",
      "Leite integral",
      "Creme de leite",
    ]);
    expect(buscarProdutos(produtos, "  ")).toEqual([]);
  });
  it("sugere parecido quando um nome contém o outro e ignora o mesmo nome", () => {
    const comMarca: ProdutoMercado[] = [{ id: "1", nome: "Creme de leite Mococa" }];
    expect(sugerirProdutosParecidos(comMarca, "Creme de leite")).toHaveLength(1);
    const mesmo: ProdutoMercado[] = [{ id: "1", nome: "Creme de leite", marca: "Mococa" }];
    expect(sugerirProdutosParecidos(mesmo, "creme de leite")).toEqual([]);
  });
  it("ultimaEmbalagem pega a do item da compra mais recente", () => {
    const compras = [
      compra("c1", "2026-01-01", [item("a", "p1", 500)]),
      compra("c2", "2026-03-01", [item("b", "p1", 250)]),
    ];
    expect(ultimaEmbalagem("p1", compras)).toEqual({ valor: 250, unidade: "kg" });
    expect(ultimaEmbalagem("p9", compras)).toBeNull();
  });
  it("ultimoItemComprado pega o item inteiro da compra mais recente", () => {
    const compras = [
      compra("c1", "2026-01-01", [item("a", "p1", 500)]),
      compra("c2", "2026-03-01", [item("b", "p1", 250)]),
    ];
    expect(ultimoItemComprado("p1", compras)).toEqual(item("b", "p1", 250));
    expect(ultimoItemComprado("p9", compras)).toBeNull();
  });
});

describe("catálogo sem compra (Repõe Regularmente)", () => {
  it("adicionarProdutoCatalogo cria um Produto novo marcado como repõe regularmente", () => {
    const r = adicionarProdutoCatalogo([], { nome: "Água de coco" }, sequencia());
    expect(r).not.toBe("duplicado");
    const produtos = r as ProdutoMercado[];
    expect(produtos).toEqual([{ id: "n1", nome: "Água de coco", repoeRegularmente: true }]);
  });
  it("adicionarProdutoCatalogo aceita marca e departamento opcionais", () => {
    const r = adicionarProdutoCatalogo([], { nome: "Sabão", marca: "Omo", departamentoId: "limpeza" }, sequencia()) as ProdutoMercado[];
    expect(r[0]).toEqual({ id: "n1", nome: "Sabão", marca: "Omo", departamentoId: "limpeza", repoeRegularmente: true });
  });
  it("adicionarProdutoCatalogo recusa nome+marca já existente no catálogo", () => {
    expect(adicionarProdutoCatalogo([CAFE], { nome: "Café", marca: "Pilão" }, sequencia())).toBe("duplicado");
  });
  it("definirRepoeRegularmente liga e desliga a marcação", () => {
    const ligado = definirRepoeRegularmente([CAFE], "p1", true);
    expect(ligado[0].repoeRegularmente).toBe(true);
    const desligado = definirRepoeRegularmente(ligado, "p1", false);
    expect(desligado[0].repoeRegularmente).toBeUndefined();
  });
  it("definirQuantidadeCostumeira define e limpa a quantidade costumeira", () => {
    const definida = definirQuantidadeCostumeira([CAFE], "p1", { valor: "2", unidade: "un" });
    expect(definida[0].quantidadeCostumeira).toEqual({ valor: "2", unidade: "un" });
    const limpa = definirQuantidadeCostumeira(definida, "p1", undefined);
    expect(limpa[0].quantidadeCostumeira).toBeUndefined();
  });
});

describe("departamento do produto", () => {
  it("resolverProdutos grava o departamento no produto novo", () => {
    const r = resolverProdutos([], [{ ...linha("Sabão", "Omo"), departamentoId: "limpeza" }], sequencia());
    expect(r.produtos[0].departamentoId).toBe("limpeza");
  });
  it("resolverProdutos atualiza o departamento de um produto existente quando a linha traz um", () => {
    const existente: ProdutoMercado = { id: "p1", nome: "Sabão", marca: "Omo", departamentoId: "mercearia" };
    const r = resolverProdutos([existente], [{ ...linha("Sabão", "Omo"), departamentoId: "limpeza" }], sequencia());
    expect(r.produtos).toHaveLength(1);
    expect(r.produtos[0].departamentoId).toBe("limpeza");
  });
  it("resolverProdutos mantém o departamento quando a linha não traz um", () => {
    const existente: ProdutoMercado = { id: "p1", nome: "Sabão", marca: "Omo", departamentoId: "limpeza" };
    const r = resolverProdutos([existente], [linha("Sabão", "Omo")], sequencia());
    expect(r.produtos[0].departamentoId).toBe("limpeza");
  });
  it("aplicarCatalogoNasLinhas faz o departamento do catálogo prevalecer sobre o da IA", () => {
    const catalogo: ProdutoMercado[] = [
      { id: "p1", nome: "Sabão", marca: "Omo", departamentoId: "limpeza" },
      { id: "p2", nome: "Arroz", marca: "Tio João" },
    ];
    const linhas = [
      { ...linha("Sabão", "Omo"), departamentoId: "mercearia" },
      { ...linha("Arroz", "Tio João"), departamentoId: "graos-cereais" },
      { ...linha("Detergente", "Ypê"), departamentoId: "limpeza" },
    ];
    const r = aplicarCatalogoNasLinhas(linhas, catalogo);
    expect(r.map((l) => l.departamentoId)).toEqual(["limpeza", "graos-cereais", "limpeza"]);
  });
});

describe("renomearProduto com departamento", () => {
  it("define e limpa o departamento", () => {
    const base: ProdutoMercado = { id: "p1", nome: "Sabão", marca: "Omo" };
    const definido = renomearProduto([base], "p1", "Sabão", "Omo", "limpeza") as ProdutoMercado[];
    expect(definido[0].departamentoId).toBe("limpeza");
    const limpo = renomearProduto(definido, "p1", "Sabão", "Omo") as ProdutoMercado[];
    expect(limpo[0].departamentoId).toBeUndefined();
  });
});

describe("sobra no item", () => {
  it("resolverProdutos leva a sobra para o item e omite quando não há", () => {
    const r = resolverProdutos([], [{ ...linha("Tapioca"), sobra: 2 }, linha("Sal")], sequencia());
    expect(r.itens[0].sobra).toBe(2);
    expect("sobra" in r.itens[1]).toBe(false);
  });
});
