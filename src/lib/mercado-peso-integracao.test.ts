import { describe, it, expect } from "vitest";
import { converterRascunho, linhaRascunhoVazia, rascunhoVazio, totalDoRascunho, type LinhaRascunho } from "@/lib/mercado-rascunho";
import { lerImportacaoJson } from "@/lib/mercado-importacao";
import { resolverProdutos } from "@/lib/mercado-produtos";
import { parseBackup } from "@/lib/backup";

function rascunho(linha: Partial<LinhaRascunho>) {
  return { ...rascunhoVazio("2026-12-01"), linhas: [{ ...linhaRascunhoVazia(), nome: "Contra filé", unidade: "kg" as const, ...linha }] };
}

describe("rascunho por peso", () => {
  it("converte peso e preço por kg em quantidade 1 e total pago", () => {
    const r = converterRascunho(rascunho({ porPeso: true, embalagemValor: "0,5", precoPorBase: "59,98" }));
    expect(r.erros).toEqual([]);
    expect(r.entrada?.linhas[0]).toMatchObject({ embalagem: { valor: 0.5, unidade: "kg" }, quantidade: 1, precoPorEmbalagem: 29.99, vendidoPorPeso: true });
  });
  it("converte total e preço por kg em peso", () => {
    const r = converterRascunho(rascunho({ porPeso: true, preco: "49,24", precoPorBase: "39,9" }));
    expect(r.entrada?.linhas[0]).toMatchObject({ embalagem: { valor: 1.234, unidade: "kg" }, quantidade: 1, precoPorEmbalagem: 49.24 });
  });
  it("ignora a quantidade digitada antes de ligar a chave", () => {
    const r = converterRascunho(rascunho({ porPeso: true, quantidade: "3", embalagemValor: "1", preco: "10" }));
    expect(r.entrada?.linhas[0].quantidade).toBe(1);
  });
  it("pede dois valores quando falta informação", () => {
    const r = converterRascunho(rascunho({ porPeso: true, embalagemValor: "1" }));
    expect(r.entrada).toBeNull();
    expect(r.erros[0]).toMatch(/dois/);
  });
  it("o total do rascunho usa o total deduzido", () => {
    expect(totalDoRascunho(rascunho({ porPeso: true, embalagemValor: "0,5", precoPorBase: "59,98" }))).toEqual({ total: 29.99, completo: true });
  });
  it("sem a chave o comportamento é o de sempre e não marca o produto", () => {
    const r = converterRascunho(rascunho({ embalagemValor: "1", preco: "5", quantidade: "2" }));
    expect(r.entrada?.linhas[0].quantidade).toBe(2);
    expect(r.entrada?.linhas[0]).not.toHaveProperty("vendidoPorPeso");
  });
});

const json = (item: object) => JSON.stringify({ origem: "outra", data: "2026-12-01", itens: [{ nome: "Bacon", ...item }] });

describe("importação com precoPorKg", () => {
  it("calcula o total quando precoPorEmbalagem não vem", () => {
    const r = lerImportacaoJson(json({ embalagem: { valor: 0.5, unidade: "kg" }, quantidade: 1, precoPorKg: 39.98 }));
    expect(r.ok && r.importacao.entrada.linhas[0]).toMatchObject({ precoPorEmbalagem: 19.99, vendidoPorPeso: true });
  });
  it("em gramas usa o preço por kg", () => {
    const r = lerImportacaoJson(json({ embalagem: { valor: 500, unidade: "g" }, quantidade: 1, precoPorKg: 39.98 }));
    expect(r.ok && r.importacao.entrada.linhas[0].precoPorEmbalagem).toBe(19.99);
  });
  it("precoPorEmbalagem prevalece quando vêm os dois", () => {
    const r = lerImportacaoJson(json({ embalagem: { valor: 0.5, unidade: "kg" }, quantidade: 1, precoPorKg: 39.98, precoPorEmbalagem: 20 }));
    expect(r.ok && r.importacao.entrada.linhas[0].precoPorEmbalagem).toBe(20);
  });
  it("sem nenhum dos dois, erro", () => {
    const r = lerImportacaoJson(json({ embalagem: { valor: 0.5, unidade: "kg" }, quantidade: 1 }));
    expect(r.ok).toBe(false);
  });
  it("precoPorKg só vale para g ou kg", () => {
    const r = lerImportacaoJson(json({ embalagem: { valor: 2, unidade: "L" }, quantidade: 1, precoPorKg: 5 }));
    expect(r.ok).toBe(false);
  });
  it("item em kg fracionado sem precoPorKg também nasce por peso; embalagem fechada não", () => {
    const frac = lerImportacaoJson(json({ embalagem: { valor: 1.234, unidade: "kg" }, quantidade: 1, precoPorEmbalagem: 8.17 }));
    const fechada = lerImportacaoJson(json({ embalagem: { valor: 5, unidade: "kg" }, quantidade: 1, precoPorEmbalagem: 20 }));
    expect(frac.ok && frac.importacao.entrada.linhas[0].vendidoPorPeso).toBe(true);
    expect(fechada.ok && fechada.importacao.entrada.linhas[0]).not.toHaveProperty("vendidoPorPeso");
  });
});

describe("produto lembra vendidoPorPeso", () => {
  const linha = { nome: "Bacon", embalagem: { valor: 0.5, unidade: "kg" as const }, quantidade: 1, precoPorEmbalagem: 20 };
  let n = 0;
  const id = () => `id${++n}`;
  it("marca ao criar e ao comprar por peso; desmarca quando a chave volta a desligada", () => {
    const a = resolverProdutos([], [{ ...linha, vendidoPorPeso: true }], id);
    expect(a.produtos[0].vendidoPorPeso).toBe(true);
    const b = resolverProdutos(a.produtos, [linha], id);
    expect(b.produtos[0].vendidoPorPeso).toBe(true);
    const c = resolverProdutos(a.produtos, [{ ...linha, vendidoPorPeso: false }], id);
    expect(c.produtos[0]).not.toHaveProperty("vendidoPorPeso");
  });
});

describe("backup preserva vendidoPorPeso", () => {
  it("só aceita true", () => {
    const r = parseBackup(JSON.stringify({ transacoes: [], produtosMercado: [{ id: "p", nome: "A", vendidoPorPeso: true }, { id: "q", nome: "B", vendidoPorPeso: "sim" }] }))!;
    expect(r.produtosMercado[0].vendidoPorPeso).toBe(true);
    expect(r.produtosMercado[1]).not.toHaveProperty("vendidoPorPeso");
  });
});
