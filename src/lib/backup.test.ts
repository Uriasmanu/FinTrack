import { describe, it, expect } from "vitest";
import { parseBackup, lerArmazenado } from "@/lib/backup";

describe("parseBackup", () => {
  it("rejeita texto que não é JSON", () => {
    expect(parseBackup("não é json")).toBeNull();
  });
  it("rejeita JSON sem transacoes em array", () => {
    expect(parseBackup('{"contas": []}')).toBeNull();
    expect(parseBackup('{"transacoes": {}}')).toBeNull();
    expect(parseBackup("null")).toBeNull();
  });
  it("completa um backup mínimo com listas vazias e config padrão", () => {
    const d = parseBackup('{"transacoes": []}');
    expect(d).not.toBeNull();
    expect(d!.categorias).toEqual([]);
    expect(d!.contas).toEqual([]);
    expect(d!.cartoes).toEqual([]);
    expect(d!.metas).toEqual([]);
    expect(d!.ativosFii).toEqual([]);
    expect(d!.comprasMercado).toEqual([]);
    expect(d!.produtosMercado).toEqual([]);
    expect(d!.config.moeda).toBe("BRL");
    expect(d!.config.multiplicadores.reservaEmergencia).toBe(6);
  });
  it("descarta operacoesFii e dividendosFii", () => {
    const d = parseBackup('{"transacoes": [], "operacoesFii": [], "dividendosFii": []}');
    expect(d).not.toBeNull();
    expect("operacoesFii" in d!).toBe(false);
    expect("dividendosFii" in d!).toBe(false);
  });
  it("completa multiplicadores ausentes e preserva o resto da config", () => {
    const d = parseBackup('{"transacoes": [], "config": {"salario": 4000, "tema": "escuro", "moeda": "BRL"}}');
    expect(d!.config.salario).toBe(4000);
    expect(d!.config.tema).toBe("escuro");
    expect(d!.config.multiplicadores.lazer).toBe(0.3);
  });
  it("preserva os dados existentes", () => {
    const d = parseBackup('{"transacoes": [{"id": "a"}], "contas": [{"id": "c"}]}');
    expect(d!.transacoes).toHaveLength(1);
    expect(d!.contas).toHaveLength(1);
  });
  it("descarta itens que não são objetos nas listas", () => {
    const d = parseBackup('{"transacoes": [null, {"id": "a"}, 3], "contas": [null, {"id": "c"}], "categorias": ["x"]}');
    expect(d!.transacoes).toEqual([{ id: "a" }]);
    expect(d!.contas).toEqual([{ id: "c" }]);
    expect(d!.categorias).toEqual([]);
  });
  it("descarta compra de mercado no formato antigo (itens sem produtoId)", () => {
    const d = parseBackup(
      '{"transacoes": [], "comprasMercado": [{"id":"x","data":"2026-01-01","itens":[{"id":"i","nome":"Leite","unidade":"un","precoUnitario":5,"quantidade":1}]}], "catalogoMercado": [{"nomeNormalizado":"leite"}]}'
    );
    expect(d!.comprasMercado).toEqual([]);
    expect(d!.produtosMercado).toEqual([]);
    expect("catalogoMercado" in d!).toBe(false);
  });
  it("compra nova ganha taxas, descontos e origem padrão", () => {
    const d = parseBackup(
      '{"transacoes": [], "comprasMercado": [{"id":"x","data":"2026-01-01","itens":[{"id":"i","produtoId":"p","embalagem":{"valor":1,"unidade":"kg"},"quantidade":1,"precoPorEmbalagem":5}]}]}'
    );
    expect(d!.comprasMercado[0].taxas).toEqual([]);
    expect(d!.comprasMercado[0].descontos).toEqual([]);
    expect(d!.comprasMercado[0].origem).toBe("outra");
  });
  it("backup de mercado editado à mão: completa criadoEm e descarta o que não tem como funcionar", () => {
    const item = (extra: object) => ({
      id: "i", produtoId: "p", embalagem: { valor: 1, unidade: "kg" }, quantidade: 1, precoPorEmbalagem: 5, ...extra,
    });
    const compra = (extra: object, itens: object[]) => ({ id: "x", data: "2026-01-01", itens, ...extra });
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        produtosMercado: [{ id: "p", nome: "Café" }, { id: "q" }, { nome: "Sem id" }, { id: "r", nome: "Leite", marca: 3 }],
        comprasMercado: [
          compra({}, [item({})]),
          compra({ id: "y" }, [item({ embalagem: { valor: 1, unidade: "oz" } })]),
          compra({ id: "z" }, [item({ quantidade: "2" })]),
          compra({ id: "w", data: 5 }, [item({})]),
        ],
      })
    );
    expect(d!.produtosMercado).toEqual([{ id: "p", nome: "Café" }, { id: "r", nome: "Leite" }]);
    expect(d!.comprasMercado.map((c) => c.id)).toEqual(["x"]);
    expect(d!.comprasMercado[0].criadoEm).toBe("2026-01-01T00:00:00.000Z");
  });
  it("descarta compra de mercado sem itens", () => {
    const d = parseBackup('{"transacoes": [], "comprasMercado": [{"id":"x","itens":[]}]}');
    expect(d!.comprasMercado).toEqual([]);
  });
  it("multiplicador nulo ou não numérico volta ao padrão", () => {
    const d = parseBackup('{"transacoes": [], "config": {"multiplicadores": {"lazer": null, "contaFixa": "abc", "guardarPorMes": 0.2}}}');
    expect(d!.config.multiplicadores.lazer).toBe(0.3);
    expect(d!.config.multiplicadores.contaFixa).toBe(0.6);
    expect(d!.config.multiplicadores.guardarPorMes).toBe(0.2);
  });
  it("meta com receitasBase nulo ganha lista vazia", () => {
    const d = parseBackup('{"transacoes": [], "metas": [{"id": "m", "receitasBase": null}]}');
    expect(d!.metas[0].receitasBase).toEqual([]);
  });
});

describe("lerArmazenado", () => {
  it("nada armazenado não é corrupção", () => {
    expect(lerArmazenado(undefined)).toEqual({ dados: null, corrompido: false });
  });
  it("texto válido devolve os dados", () => {
    const r = lerArmazenado('{"transacoes": []}');
    expect(r.corrompido).toBe(false);
    expect(r.dados?.transacoes).toEqual([]);
  });
  it("texto que não é um backup válido é marcado como corrompido", () => {
    expect(lerArmazenado("{quebrado")).toEqual({ dados: null, corrompido: true });
    expect(lerArmazenado('{"contas": []}')).toEqual({ dados: null, corrompido: true });
  });
});
