import { describe, it, expect } from "vitest";
import { conferirImportacao, gerarInstrucoesIA, lerImportacaoJson, type ImportacaoCompra } from "@/lib/mercado-importacao";
import type { CompraMercado, ProdutoMercado } from "@/types";

const BASE = {
  origem: "ifood",
  data: "2026-11-20",
  itens: [
    { nome: "Creme de leite", marca: "Mococa", embalagem: { valor: 200, unidade: "g" }, quantidade: 2, precoPorEmbalagem: 4.5 },
  ],
  taxas: [{ descricao: "Entrega", valor: 6.99 }],
  descontos: [{ descricao: "Cupom", valor: 5 }],
  totalPago: 10.99,
};
const JSON_OK = JSON.stringify(BASE);

function ler(texto: string): ImportacaoCompra {
  const r = lerImportacaoJson(texto);
  if (!r.ok) throw new Error(r.erro);
  return r.importacao;
}

describe("mercado-importacao", () => {
  it("lê um JSON válido", () => {
    const i = ler(JSON_OK);
    expect(i.entrada.origem).toBe("ifood");
    expect(i.entrada.linhas).toHaveLength(1);
    expect(i.entrada.taxas[0].valor).toBe(6.99);
    expect(i.totalPago).toBe(10.99);
  });
  it("aceita JSON dentro de cerca de código e com texto em volta", () => {
    const r = lerImportacaoJson("Aqui está:\n```json\n" + JSON_OK + "\n```\nQualquer dúvida, me avise.");
    expect(r.ok).toBe(true);
  });
  it("aceita número como texto com vírgula ou ponto", () => {
    const texto = JSON.stringify({
      ...BASE,
      itens: [{ ...BASE.itens[0], precoPorEmbalagem: "4,50", quantidade: "2" }],
      taxas: [{ descricao: "Entrega", valor: "6.99" }],
      totalPago: "10,99",
    });
    const i = ler(texto);
    expect(i.entrada.linhas[0].precoPorEmbalagem).toBe(4.5);
    expect(i.entrada.linhas[0].quantidade).toBe(2);
    expect(i.entrada.taxas[0].valor).toBe(6.99);
    expect(i.totalPago).toBe(10.99);
  });
  it("aceita número com vírgula decimal sem aspas", () => {
    const texto = JSON_OK.replace('"precoPorEmbalagem":4.5', '"precoPorEmbalagem":4,5').replace('"totalPago":10.99', '"totalPago": 10,99');
    expect(texto).toContain("4,5");
    const i = ler(texto);
    expect(i.entrada.linhas[0].precoPorEmbalagem).toBe(4.5);
    expect(i.totalPago).toBe(10.99);
  });
  it("preço que não é número continua com erro claro", () => {
    const ruim = JSON.stringify({ ...BASE, itens: [{ ...BASE.itens[0], precoPorEmbalagem: "quatro" }] });
    const r = lerImportacaoJson(ruim);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.erro).toContain("precoPorEmbalagem");
      expect(r.erro).toContain("item 1");
    }
  });
  it("acha o JSON mesmo com chaves soltas no texto em volta", () => {
    const r = lerImportacaoJson("Use o formato {origem, data} abaixo:\n" + JSON_OK + "\nObs.: {sem mais}");
    expect(r.ok).toBe(true);
  });
  it("rejeita unidade fora da lista, origem inválida, data inexistente e lista de itens vazia", () => {
    const variantes = [
      { ...BASE, itens: [{ ...BASE.itens[0], embalagem: { valor: 200, unidade: "oz" } }] },
      { ...BASE, origem: "mercadinho" },
      { ...BASE, data: "2026-02-31" },
      { ...BASE, itens: [] },
    ];
    for (const v of variantes) expect(lerImportacaoJson(JSON.stringify(v)).ok).toBe(false);
  });
  it("texto sem JSON e JSON quebrado são erro", () => {
    expect(lerImportacaoJson("nada aqui").ok).toBe(false);
    expect(lerImportacaoJson("{quebrado}").ok).toBe(false);
  });
  it("marca vazia vira ausente e taxas e descontos são opcionais", () => {
    const { taxas, descontos, totalPago, ...resto } = BASE;
    void taxas; void descontos; void totalPago;
    const i = ler(JSON.stringify({ ...resto, itens: [{ ...BASE.itens[0], marca: "  " }] }));
    expect(i.entrada.linhas[0].marca).toBeUndefined();
    expect(i.entrada.taxas).toEqual([]);
    expect(i.entrada.descontos).toEqual([]);
    expect(i.totalPago).toBeUndefined();
  });
  it("conferência aponta item sem marca e Produto novo com sugestão de parecido", () => {
    const produtos: ProdutoMercado[] = [{ id: "p1", nome: "Creme de leite Mococa" }];
    const i = ler(JSON.stringify({ ...BASE, itens: [{ ...BASE.itens[0], marca: undefined }] }));
    const c = conferirImportacao(i, produtos, []);
    expect(c.itensSemMarca).toEqual([0]);
    expect(c.produtosNovos).toHaveLength(1);
    expect(c.produtosNovos[0].indice).toBe(0);
    expect(c.produtosNovos[0].parecidos.map((p) => p.id)).toEqual(["p1"]);
  });
  it("Produto que já existe não é novo", () => {
    const produtos: ProdutoMercado[] = [{ id: "p1", nome: "creme de leite", marca: "mococa" }];
    expect(conferirImportacao(ler(JSON_OK), produtos, []).produtosNovos).toEqual([]);
  });
  it("total declarado que não bate gera divergência; que bate dentro de 1 centavo não gera", () => {
    expect(conferirImportacao(ler(JSON_OK), [], []).divergenciaTotal).toBeNull();
    expect(conferirImportacao(ler(JSON_OK), [], []).totalCalculado).toBeCloseTo(10.99, 2);
    const divergente = ler(JSON.stringify({ ...BASE, totalPago: 12 }));
    expect(conferirImportacao(divergente, [], []).divergenciaTotal).toBeCloseTo(1.01, 2);
  });
  it("compra idêntica já registrada é apontada como possível duplicada", () => {
    const existente: CompraMercado = {
      id: "c1",
      data: "2026-11-20",
      origem: "ifood",
      itens: [{ id: "i", produtoId: "p1", embalagem: { valor: 200, unidade: "g" }, quantidade: 2, precoPorEmbalagem: 4.5 }],
      taxas: [{ descricao: "Entrega", valor: 6.99 }],
      descontos: [{ descricao: "Cupom", valor: 5 }],
      criadoEm: "2026-11-20T00:00:00Z",
    };
    expect(conferirImportacao(ler(JSON_OK), [], [existente]).possivelDuplicada?.id).toBe("c1");
    expect(conferirImportacao(ler(JSON_OK), [], [{ ...existente, data: "2026-11-21" }]).possivelDuplicada).toBeNull();
  });
  it("instruções para a IA contêm o formato, a regra da marca e cada Produto existente", () => {
    const texto = gerarInstrucoesIA([{ id: "1", nome: "Café", marca: "Pilão" }, { id: "2", nome: "Arroz" }]);
    expect(texto).toContain("precoPorEmbalagem");
    expect(texto).toContain("totalPago");
    expect(texto).toContain("Café — Pilão");
    expect(texto).toContain("Arroz");
  });
});

describe("categoria na importação", () => {
  const comCategoria = (categoria: unknown) =>
    JSON.stringify({ ...BASE, itens: [{ ...BASE.itens[0], categoria }] });

  it("converte a categoria do JSON em departamento", () => {
    expect(ler(comCategoria("Limpeza")).entrada.linhas[0].departamentoId).toBe("limpeza");
  });
  it("categoria ausente ou desconhecida fica sem departamento e não invalida o JSON", () => {
    expect(ler(JSON_OK).entrada.linhas[0].departamentoId).toBeUndefined();
    expect(ler(comCategoria("Coisas")).entrada.linhas[0].departamentoId).toBeUndefined();
    expect(ler(comCategoria(42)).entrada.linhas[0].departamentoId).toBeUndefined();
  });
  it("as instruções para a IA listam as categorias e o campo", () => {
    const texto = gerarInstrucoesIA([]);
    expect(texto).toContain("categoria");
    for (const rotulo of ["Mercearia", "Doces e Besteiras", "Limpeza", "Pet e Outros"]) expect(texto).toContain(rotulo);
  });
});
