import { describe, it, expect } from "vitest";
import {
  converterRascunho,
  lerRascunho,
  rascunhoDeCompra,
  rascunhoVazio,
  totalDoRascunho,
  type LinhaRascunho,
  type RascunhoCompra,
} from "@/lib/mercado-rascunho";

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
