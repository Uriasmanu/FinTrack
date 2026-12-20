import { describe, it, expect } from "vitest";
import {
  buscarItensCatalogo,
  montarCatalogo,
  renomearItemCatalogo,
  repoeRegularmenteDoItem,
  sugerirDepartamento
} from "@/lib/mercado-catalogo";
import type { CompraMercado, ItemMercado, ProdutoMercado } from "@/types";

const KININO: ProdutoMercado = { id: "k", nome: "Tapioca", marca: "Kinino" };
const TERRINHA: ProdutoMercado = {
  id: "t",
  nome: "tapioca",
  marca: "Terrinha"
};
const AMACIANTE: ProdutoMercado = { id: "a", nome: "Amaciante" };

function item(id: string, produtoId: string, g: number, preco: number): ItemMercado {
  return {
    id,
    produtoId,
    embalagem: { valor: g, unidade: "g" },
    quantidade: 1,
    precoPorEmbalagem: preco
  };
}
function compra(id: string, data: string, itens: ItemMercado[]): CompraMercado {
  return {
    id,
    data,
    origem: "presencial",
    itens,
    taxas: [],
    descontos: [],
    criadoEm: `${data}T00:00:00Z`
  };
}

const COMPRAS = [
  compra("c1", "2026-12-03", [item("i1", "k", 400, 5.99)]),
  compra("c2", "2026-12-05", [item("i2", "t", 500, 5.99)])
];

describe("mercado-catalogo", () => {
  it("agrupa marcas do mesmo nome num item só", () => {
    const itens = montarCatalogo([KININO, TERRINHA, AMACIANTE], COMPRAS);
    expect(itens.map((i) => i.nome)).toEqual(["Amaciante", "tapioca"]);
    expect(itens[1].produtos).toHaveLength(2);
    expect(itens[1].totalCompras).toBe(2);
  });
  it("variação compara com a compra anterior mesmo de outra marca", () => {
    const tapioca = montarCatalogo([KININO, TERRINHA], COMPRAS)[0];
    expect(tapioca.historico.map((h) => h.produto.marca)).toEqual(["Kinino", "Terrinha"]);
    expect(tapioca.historico[0].variacao.tipo).toBe("primeira");
    const v = tapioca.historico[1].variacao;
    expect(v.tipo).toBe("desceu");
    if (v.tipo === "desceu") expect(v.percentual).toBeCloseTo(-20, 0);
    expect(tapioca.maisBarata?.marca).toBe("Terrinha");
  });
  it("item sem compra fica sem último e sem unidade base", () => {
    const [amaciante] = montarCatalogo([AMACIANTE], []);
    expect(amaciante.ultimo).toBeNull();
    expect(amaciante.unidadeBase).toBeNull();
  });
  it("repoeRegularmente vale se qualquer marca estiver marcada", () => {
    expect(
      repoeRegularmenteDoItem({
        produtos: [KININO, { ...TERRINHA, repoeRegularmente: true }]
      })
    ).toBe(true);
    expect(repoeRegularmenteDoItem({ produtos: [KININO] })).toBe(false);
  });
  it("renomear item troca o nome de todas as marcas", () => {
    const r = renomearItemCatalogo([KININO, TERRINHA], ["k", "t"], " Goma ", "mercearia");
    expect(r).not.toBe("duplicado");
    expect(r === "duplicado" ? [] : r.map((p) => p.nome)).toEqual(["Goma", "Goma"]);
  });
  it("renomear para nome+marca de outro Produto devolve 'duplicado'", () => {
    const outro: ProdutoMercado = { id: "o", nome: "Goma", marca: "Kinino" };
    expect(renomearItemCatalogo([KININO, TERRINHA, outro], ["k", "t"], "goma")).toBe("duplicado");
  });
  it("sugere a categoria dos produtos de nome parecido", () => {
    const produtos: ProdutoMercado[] = [
      { id: "1", nome: "Leite", departamentoId: "frios-laticinios" },
      { id: "2", nome: "Leite condensado", departamentoId: "mercearia" },
      { id: "3", nome: "Leite de coco", departamentoId: "mercearia" }
    ];
    const r = sugerirDepartamento(produtos, "Leite de rosa");
    expect(r?.departamentoId).toBe("frios-laticinios");
    expect(sugerirDepartamento(produtos, "Pão")).toBeNull();
    expect(sugerirDepartamento(produtos, "ab")).toBeNull();
  });
  it("busca itens do catálogo com os que começam pelo texto primeiro", () => {
    const itens = montarCatalogo(
      [
        { id: "1", nome: "Tapioca", marca: "Kinino" },
        { id: "2", nome: "Pão de tapioca" },
        { id: "3", nome: "Bacon" }
      ],
      []
    );
    expect(buscarItensCatalogo(itens, "tap").map((i) => i.nome)).toEqual(["Tapioca", "Pão de tapioca"]);
    expect(buscarItensCatalogo(itens, "")).toEqual([]);
  });
});
