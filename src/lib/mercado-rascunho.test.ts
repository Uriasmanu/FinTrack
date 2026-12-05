import { describe, it, expect } from "vitest";
import {
  adicionarProdutoAoRascunho,
  converterRascunho,
  lerRascunho,
  linhaRascunhoDoProduto,
  produtoSelecionadoNoRascunho,
  rascunhoDeCompra,
  rascunhoVazio,
  removerProdutoDoRascunho,
  totalDoRascunho,
  type LinhaRascunho,
  type RascunhoCompra,
} from "@/lib/mercado-rascunho";
import type { ItemMercado, ProdutoMercado } from "@/types";

const LINHA_VAZIA: LinhaRascunho = { nome: "", marca: "", embalagemValor: "", unidade: "un", quantidade: "1", preco: "" };

function rascunho(parcial: Partial<RascunhoCompra>): RascunhoCompra {
  return { ...rascunhoVazio("2026-11-30"), ...parcial };
}

const CREME: LinhaRascunho = {
  nome: "Creme de leite",
  marca: "Mococa",
  embalagemValor: "200",
  unidade: "g",
  quantidade: "2",
  preco: "4,50",
};

describe("mercado-rascunho", () => {
  it("converte vírgula decimal e ignora linha em branco", () => {
    const { entrada, erros } = converterRascunho(rascunho({ linhas: [CREME, LINHA_VAZIA] }));
    expect(erros).toEqual([]);
    expect(entrada!.linhas).toHaveLength(1);
    expect(entrada!.linhas[0]).toEqual({
      nome: "Creme de leite",
      marca: "Mococa",
      embalagem: { valor: 200, unidade: "g" },
      quantidade: 2,
      precoPorEmbalagem: 4.5,
    });
    expect(entrada!.data).toBe("2026-11-30");
    expect(entrada!.origem).toBe("presencial");
  });
  it("preço inválido gera erro com o número da linha", () => {
    const { entrada, erros } = converterRascunho(rascunho({ linhas: [{ ...CREME, preco: "abc" }] }));
    expect(entrada).toBeNull();
    expect(erros[0].startsWith("Linha 1:")).toBe(true);
  });
  it("total do rascunho soma as linhas completas e avisa quando falta alguma", () => {
    const completo = totalDoRascunho(rascunho({ linhas: [CREME, LINHA_VAZIA] }));
    expect(completo).toEqual({ total: 9, completo: true });
    const parcial = totalDoRascunho(
      rascunho({ linhas: [CREME, { ...CREME, preco: "abc" }], taxas: [{ descricao: "Entrega", valor: "6,99" }] })
    );
    expect(parcial.completo).toBe(false);
    expect(parcial.total).toBeCloseTo(15.99, 6);
  });
  it("converte ponto decimal igual a vírgula", () => {
    const { entrada } = converterRascunho(rascunho({ linhas: [{ ...CREME, preco: "4.50", embalagemValor: "0.2" }] }));
    expect(entrada!.linhas[0].precoPorEmbalagem).toBe(4.5);
    expect(entrada!.linhas[0].embalagem.valor).toBe(0.2);
  });
  it("sem linha válida é erro", () => {
    const { entrada, erros } = converterRascunho(rascunho({ linhas: [LINHA_VAZIA] }));
    expect(entrada).toBeNull();
    expect(erros).toHaveLength(1);
  });
  it("desconto com valor inválido é erro; ajuste em branco é ignorado", () => {
    const ruim = converterRascunho(rascunho({ linhas: [CREME], descontos: [{ descricao: "Cupom", valor: "x" }] }));
    expect(ruim.entrada).toBeNull();
    const ok = converterRascunho(
      rascunho({ linhas: [CREME], taxas: [{ descricao: "", valor: "" }, { descricao: "Entrega", valor: "6,99" }] })
    );
    expect(ok.entrada!.taxas).toEqual([{ descricao: "Entrega", valor: 6.99 }]);
  });
  it("lerRascunho devolve null para texto ilegível e para formato antigo", () => {
    expect(lerRascunho("{quebrado")).toBeNull();
    expect(lerRascunho('{"origem":"presencial"}')).toBeNull();
    expect(lerRascunho(undefined)).toBeNull();
  });
  it("ida e volta: o rascunho vazio sobrevive a JSON", () => {
    const vazio = rascunhoVazio("2026-11-30");
    expect(lerRascunho(JSON.stringify(vazio))).toEqual(vazio);
  });
  it("rascunhoDeCompra devolve os campos em texto", () => {
    const r = rascunhoDeCompra({
      data: "2026-11-20",
      origem: "ifood",
      linhas: [{ nome: "Leite", marca: "Italac", embalagem: { valor: 1, unidade: "L" }, quantidade: 2, precoPorEmbalagem: 5.5 }],
      taxas: [],
      descontos: [{ descricao: "Cupom", valor: 5 }],
    });
    expect(r.linhas[0]).toEqual({ nome: "Leite", marca: "Italac", embalagemValor: "1", unidade: "L", quantidade: "2", preco: "5,5" });
    expect(r.descontos).toEqual([{ descricao: "Cupom", valor: "5" }]);
    expect(r.origem).toBe("ifood");
  });
});

describe("departamento no rascunho", () => {
  it("converte o departamento da linha e omite quando vazio", () => {
    const { entrada } = converterRascunho(
      rascunho({ linhas: [{ ...CREME, departamentoId: "frios-laticinios" }, { ...CREME, nome: "Sal" }] })
    );
    expect(entrada!.linhas[0].departamentoId).toBe("frios-laticinios");
    expect(entrada!.linhas[1].departamentoId).toBeUndefined();
  });
  it("rascunhoDeCompra devolve o departamento só quando existe", () => {
    const r = rascunhoDeCompra({
      data: "2026-11-30",
      origem: "presencial",
      linhas: [
        { nome: "Sabão", departamentoId: "limpeza", embalagem: { valor: 1, unidade: "un" }, quantidade: 1, precoPorEmbalagem: 9 },
        { nome: "Sal", embalagem: { valor: 1, unidade: "kg" }, quantidade: 1, precoPorEmbalagem: 3 },
      ],
      taxas: [],
      descontos: [],
    });
    expect(r.linhas[0].departamentoId).toBe("limpeza");
    expect("departamentoId" in r.linhas[1]).toBe(false);
  });
  it("lerRascunho aceita rascunho salvo antes do departamento existir", () => {
    expect(lerRascunho(JSON.stringify(rascunho({ linhas: [CREME] })))).not.toBeNull();
  });
});

describe("sobra no rascunho", () => {
  it("converte a sobra e omite quando vazia ou zero", () => {
    const { entrada } = converterRascunho(
      rascunho({ linhas: [{ ...CREME, sobra: "2,5" }, { ...CREME, nome: "Sal", sobra: "0" }, { ...CREME, nome: "Pó", sobra: "" }] })
    );
    expect(entrada!.linhas[0].sobra).toBe(2.5);
    expect(entrada!.linhas[1].sobra).toBeUndefined();
    expect(entrada!.linhas[2].sobra).toBeUndefined();
  });
  it("sobra inválida impede a conversão", () => {
    const { entrada, erros } = converterRascunho(rascunho({ linhas: [{ ...CREME, sobra: "abc" }] }));
    expect(entrada).toBeNull();
    expect(erros[0]).toContain("sobra");
  });
  it("rascunhoDeCompra devolve a sobra só quando existe", () => {
    const r = rascunhoDeCompra({
      data: "2026-11-30",
      origem: "presencial",
      linhas: [
        { nome: "Tapioca", sobra: 2, embalagem: { valor: 1, unidade: "un" }, quantidade: 8, precoPorEmbalagem: 5 },
        { nome: "Sal", embalagem: { valor: 1, unidade: "kg" }, quantidade: 1, precoPorEmbalagem: 3 },
      ],
      taxas: [],
      descontos: [],
    });
    expect(r.linhas[0].sobra).toBe("2");
    expect("sobra" in r.linhas[1]).toBe(false);
  });
});

describe("linha de uma Rodada de Compra a partir do catálogo", () => {
  const PRODUTO: ProdutoMercado = { id: "p1", nome: "Creme de leite", marca: "Mococa", departamentoId: "frios-laticinios" };

  it("com histórico, preenche marca, embalagem, quantidade e preço do último item comprado", () => {
    const ultimo: ItemMercado = { id: "i1", produtoId: "p1", embalagem: { valor: 200, unidade: "g" }, quantidade: 2, precoPorEmbalagem: 4.5 };
    expect(linhaRascunhoDoProduto(PRODUTO, ultimo)).toEqual({
      nome: "Creme de leite",
      marca: "Mococa",
      departamentoId: "frios-laticinios",
      embalagemValor: "200",
      unidade: "g",
      quantidade: "2",
      preco: "4,5",
    });
  });
  it("sem histórico, usa a quantidade costumeira e deixa marca/preço em branco", () => {
    const produto: ProdutoMercado = { ...PRODUTO, quantidadeCostumeira: { valor: "2", unidade: "un" } };
    expect(linhaRascunhoDoProduto(produto, null)).toEqual({
      nome: "Creme de leite",
      marca: "Mococa",
      departamentoId: "frios-laticinios",
      embalagemValor: "",
      unidade: "un",
      quantidade: "2",
      preco: "",
    });
  });
  it("sem histórico e sem quantidade costumeira, usa quantidade 1 e unidade un", () => {
    expect(linhaRascunhoDoProduto(PRODUTO, null)).toMatchObject({ quantidade: "1", unidade: "un" });
  });
});

describe("selecionar um Produto para a Rodada de Compra", () => {
  const PRODUTO: ProdutoMercado = { id: "p1", nome: "Creme de leite", marca: "Mococa" };

  it("produtoSelecionadoNoRascunho é falso quando não há linha com o mesmo nome e marca", () => {
    expect(produtoSelecionadoNoRascunho(PRODUTO, rascunhoVazio("2026-11-30"))).toBe(false);
  });
  it("adicionarProdutoAoRascunho acrescenta a linha e tira linhas em branco", () => {
    const r = adicionarProdutoAoRascunho(rascunhoVazio("2026-11-30"), PRODUTO, null);
    expect(r.linhas).toHaveLength(1);
    expect(r.linhas[0].nome).toBe("Creme de leite");
    expect(produtoSelecionadoNoRascunho(PRODUTO, r)).toBe(true);
  });
  it("adicionarProdutoAoRascunho não duplica quem já está selecionado", () => {
    const r = adicionarProdutoAoRascunho(rascunhoVazio("2026-11-30"), PRODUTO, null);
    const outraVez = adicionarProdutoAoRascunho(r, PRODUTO, null);
    expect(outraVez.linhas).toHaveLength(1);
  });
  it("removerProdutoDoRascunho tira a linha daquele Produto", () => {
    const r = adicionarProdutoAoRascunho(rascunhoVazio("2026-11-30"), PRODUTO, null);
    const removido = removerProdutoDoRascunho(r, PRODUTO);
    expect(removido.linhas).toEqual([]);
    expect(produtoSelecionadoNoRascunho(PRODUTO, removido)).toBe(false);
  });
});
