import { describe, it, expect } from "vitest";
import {
  aplicarEdicao, exigeEscopo, excluirSomenteEsta, excluirEstaEAsSeguintes,
  type DadosFormTransacao,
} from "@/lib/edicao-transacao";
import { criarTransacoesRecorrentes } from "@/lib/transacoes";
import { CATEGORIA_COMBUSTIVEL, CATEGORIA_TRANSFERENCIA, CAT_TRANSPORTE } from "@/lib/categorias-ids";
import type { Transacao } from "@/types";

function serie(cartaoId: string | null = "cartao1"): Transacao[] {
  return criarTransacoesRecorrentes({
    tipo: "despesa", descricao: "Sofá", valor: 100, dataInicio: "2026-01-15", categoriaId: "catA",
    contaId: "c1", cartaoId, tipoRecorrencia: "parcelado", parcelaAtual: 1, totalParcelas: 4,
  });
}

function unica(p: Partial<Transacao> = {}): Transacao {
  return {
    id: "u", tipo: "despesa", tipoRecorrencia: "unica", descricao: "Café", valor: 10,
    data: "2026-02-01", categoriaId: "catA", subtipoId: null, contaId: "c1", cartaoId: null,
    parcelaAtual: 1, totalParcelas: 1, grupoParcelaId: null, intervaloDias: null,
    criadoEm: "", confirmada: true, ...p,
  };
}

function formDe(t: Transacao, p: Partial<DadosFormTransacao> = {}): DadosFormTransacao {
  const { id: _id, criadoEm: _c, grupoParcelaId: _g, ...resto } = t;
  return { ...resto, ...p };
}

function serieCombustivel(): Transacao[] {
  return criarTransacoesRecorrentes({
    tipo: "despesa", descricao: "Gasolina", valor: 200, dataInicio: "2026-01-01", categoriaId: CATEGORIA_COMBUSTIVEL,
    contaId: "c1", cartaoId: null, tipoRecorrencia: "recorrente_personalizado", intervaloDias: 15,
  });
}

const SEM_CAMPOS = (t: Transacao) =>
  !("litros" in t && t.litros !== undefined) &&
  !("kmRodados" in t && t.kmRodados !== undefined) &&
  !("precoPorLitro" in t && t.precoPorLitro !== undefined);

describe("Litros e Km na edição de série", () => {
  it("só esta grava Litros e Km apenas na ocorrência editada", () => {
    const s = serieCombustivel();
    const r = aplicarEdicao(s, s[1], formDe(s[1], { litros: 40, kmRodados: 480 }), "so_esta");
    expect(r[1]).toMatchObject({ litros: 40, kmRodados: 480 });
    expect(r.filter((_, i) => i !== 1).every(SEM_CAMPOS)).toBe(true);
  });
  it("seguintes mantém os Litros e Km de cada ocorrência", () => {
    const s = serieCombustivel();
    s[2] = { ...s[2], litros: 38, kmRodados: 450 };
    const r = aplicarEdicao(s, s[1], formDe(s[1], { valor: 250, litros: 40, kmRodados: 480 }), "seguintes");
    expect(r[1]).toMatchObject({ valor: 250, litros: 40, kmRodados: 480 });
    expect(r[2]).toMatchObject({ valor: 250, litros: 38, kmRodados: 450 });
    expect(SEM_CAMPOS(r[3])).toBe(true);
  });
  it("trocar a categoria para fora de Combustível apaga Litros e Km da editada e das seguintes", () => {
    const s = serieCombustivel().map((t) => ({ ...t, litros: 40, kmRodados: 480 }));
    const r = aplicarEdicao(s, s[1], formDe(s[1], { categoriaId: CAT_TRANSPORTE }), "seguintes");
    expect(r[0]).toMatchObject({ litros: 40, kmRodados: 480 });
    expect(r.slice(1).every((t) => t.categoriaId === CAT_TRANSPORTE && SEM_CAMPOS(t))).toBe(true);
  });
  it("transação única que sai de Combustível também perde Litros e Km", () => {
    const u = unica({ categoriaId: CATEGORIA_COMBUSTIVEL, litros: 40, kmRodados: 480, precoPorLitro: 5 });
    const r = aplicarEdicao([u], u, formDe(u, { categoriaId: CAT_TRANSPORTE }));
    expect(SEM_CAMPOS(r[0])).toBe(true);
  });
});

describe("exigeEscopo", () => {
  it("é verdadeiro quando um campo de escopo muda numa série", () => {
    const s = serie()[1];
    expect(exigeEscopo(s, formDe(s, { valor: 150 }))).toBe(true);
    expect(exigeEscopo(s, formDe(s, { data: "2026-02-20" }))).toBe(true);
    expect(exigeEscopo(s, formDe(s, { totalParcelas: 5 }))).toBe(true);
  });
  it("é falso quando só descrição ou confirmada mudam", () => {
    const s = serie()[1];
    expect(exigeEscopo(s, formDe(s, { descricao: "Outro", confirmada: true }))).toBe(false);
  });
  it("é falso para original única ou novo tipo único", () => {
    const u = unica();
    expect(exigeEscopo(u, formDe(u, { valor: 99 }))).toBe(false);
    const s = serie()[1];
    expect(exigeEscopo(s, formDe(s, { tipoRecorrencia: "unica", valor: 150 }))).toBe(false);
  });
});

describe("aplicarEdicao", () => {
  it("única virando série troca a original pelas ocorrências novas", () => {
    const u = unica();
    const outra = unica({ id: "o" });
    const r = aplicarEdicao([u, outra], u, formDe(u, { tipoRecorrencia: "parcelado", parcelaAtual: 1, totalParcelas: 3, data: "2026-02-10" }));
    expect(r.find((t) => t.id === "u")).toBeUndefined();
    expect(r.find((t) => t.id === "o")).toBeDefined();
    const novas = r.filter((t) => t.id !== "o");
    expect(novas).toHaveLength(3);
    expect(novas.every((t) => t.grupoParcelaId !== null && t.confirmada === false)).toBe(true);
  });
  it("série virando única mantém só a editada, sem grupo", () => {
    const s = serie();
    const outra = unica({ id: "o" });
    const r = aplicarEdicao([...s, outra], s[1], formDe(s[1], { tipoRecorrencia: "unica", parcelaAtual: 1, totalParcelas: 1 }));
    expect(r.map((t) => t.id).sort()).toEqual([s[1].id, "o"].sort());
    expect(r.find((t) => t.id === s[1].id)!.grupoParcelaId).toBeNull();
  });
  it("só esta altera apenas a ocorrência editada", () => {
    const s = serie();
    const r = aplicarEdicao(s, s[1], formDe(s[1], { valor: 150 }), "so_esta");
    expect(r.map((t) => t.valor)).toEqual([100, 150, 100, 100]);
  });
  it("só esta numa parcelada nunca grava o sufixo na descrição", () => {
    const s = serie();
    const r = aplicarEdicao(s, s[1], formDe(s[1], { descricao: "Sofá 2/4", parcelaAtual: 3 }), "so_esta");
    expect(r[1].descricao).toBe("Sofá");
    expect(r[1].parcelaAtual).toBe(3);
    expect(r[1].totalParcelas).toBe(4);
  });
  it("seguintes propaga valor e categoria só dali em diante", () => {
    const s = serie();
    const r = aplicarEdicao(s, s[1], formDe(s[1], { valor: 150, categoriaId: "catB" }), "seguintes");
    expect(r.map((t) => [t.valor, t.categoriaId])).toEqual([
      [100, "catA"], [150, "catB"], [150, "catB"], [150, "catB"],
    ]);
  });
  it("seguintes não mexe em ocorrências já confirmadas", () => {
    const s = serie(null);
    s[2] = { ...s[2], confirmada: true };
    const r = aplicarEdicao(s, s[1], formDe(s[1], { valor: 150, categoriaId: "catB" }), "seguintes");
    expect(r.map((t) => [t.valor, t.categoriaId])).toEqual([
      [100, "catA"], [150, "catB"], [100, "catA"], [150, "catB"],
    ]);
  });
  it("seguintes desloca as datas pela diferença em dias", () => {
    const s = serie();
    const r = aplicarEdicao(s, s[1], formDe(s[1], { data: "2026-02-20" }), "seguintes");
    expect(r.map((t) => t.data)).toEqual(["2026-01-15", "2026-02-20", "2026-03-20", "2026-04-20"]);
  });
  it("seguintes aplica o formulário inteiro à ocorrência editada", () => {
    const s = serie();
    const r = aplicarEdicao(s, s[1], formDe(s[1], { descricao: "Sofá novo", valor: 150 }), "seguintes");
    expect(r[1].descricao).toBe("Sofá novo");
    expect(r[2].descricao).toBe("Sofá");
  });
  it("seguintes trocando a parcela atual regenera dali em diante", () => {
    const s = serie();
    const outra = unica({ id: "o" });
    const r = aplicarEdicao([...s, outra], s[1], formDe(s[1], { parcelaAtual: 3, totalParcelas: 4, valor: 120 }), "seguintes");
    const antigos = r.filter((t) => t.grupoParcelaId === s[0].grupoParcelaId);
    expect(antigos.map((t) => t.parcelaAtual)).toEqual([1, 2]);
    const novos = r.filter((t) => t.grupoParcelaId && t.grupoParcelaId !== s[0].grupoParcelaId);
    expect(novos.map((t) => t.parcelaAtual)).toEqual([3, 4]);
    expect(novos.map((t) => t.descricao)).toEqual(["Sofá", "Sofá"]);
    expect(novos.map((t) => t.data)).toEqual(["2026-03-15", "2026-04-15"]);
    expect(novos.every((t) => t.valor === 120 && t.confirmada === true)).toBe(true);
    expect(novos.every((t) => t.contaId === "c1" && t.cartaoId === "cartao1")).toBe(true);
    expect(r).toHaveLength(5);
  });
  it("sem mudança de escopo afeta só a editada, mesmo pedindo seguintes", () => {
    const s = serie(null);
    const r = aplicarEdicao(s, s[1], formDe(s[1], { descricao: "Sofá X", confirmada: true }), "seguintes");
    expect(r.map((t) => t.descricao)).toEqual(["Sofá", "Sofá X", "Sofá", "Sofá"]);
    expect(r.map((t) => t.confirmada)).toEqual([false, true, false, false]);
  });
  it("preserva o cartaoId da original", () => {
    const s = serie();
    const r = aplicarEdicao(s, s[1], formDe(s[1], { valor: 150 }), "so_esta");
    expect(r[1].cartaoId).toBe("cartao1");
  });
});

describe("exclusão", () => {
  it("só esta remove uma ocorrência", () => {
    const s = serie();
    expect(excluirSomenteEsta(s, s[1].id).map((t) => t.id)).toEqual([s[0].id, s[2].id, s[3].id]);
  });
  it("esta e as seguintes mantém as anteriores", () => {
    const s = serie();
    expect(excluirEstaEAsSeguintes(s, s[1]).map((t) => t.id)).toEqual([s[0].id]);
  });
  it("numa transferência remove as duas pernas", () => {
    const perna1 = unica({ id: "p1", grupoParcelaId: "g", data: "2026-11-07", categoriaId: CATEGORIA_TRANSFERENCIA });
    const perna2 = unica({ id: "p2", grupoParcelaId: "g", data: "2026-11-07", tipo: "receita", categoriaId: CATEGORIA_TRANSFERENCIA });
    const outra = unica({ id: "o" });
    expect(excluirEstaEAsSeguintes([perna1, perna2, outra], perna1).map((t) => t.id)).toEqual(["o"]);
  });
  it("sem grupo remove só a própria", () => {
    const a = unica({ id: "a" });
    const b = unica({ id: "b" });
    expect(excluirEstaEAsSeguintes([a, b], a).map((t) => t.id)).toEqual(["b"]);
  });
  it("numa transferência com pernas em datas diferentes remove as duas, de qualquer perna", () => {
    const saida = unica({ id: "p1", grupoParcelaId: "g", data: "2026-09-11", categoriaId: CATEGORIA_TRANSFERENCIA });
    const entrada = unica({ id: "p2", grupoParcelaId: "g", data: "2026-09-10", tipo: "receita", categoriaId: CATEGORIA_TRANSFERENCIA });
    const outra = unica({ id: "o" });
    expect(excluirEstaEAsSeguintes([saida, entrada, outra], saida).map((t) => t.id)).toEqual(["o"]);
    expect(excluirEstaEAsSeguintes([saida, entrada, outra], entrada).map((t) => t.id)).toEqual(["o"]);
  });
  it("parcelas no mesmo dia: esta e as seguintes não apaga a parcela anterior", () => {
    const s = serie();
    s[0].data = s[1].data;
    expect(excluirEstaEAsSeguintes(s, s[1]).map((t) => t.id)).toEqual([s[0].id]);
  });
});

describe("edição de parcelas no mesmo dia e mudança de total", () => {
  it("seguintes não altera a parcela anterior que cai no mesmo dia", () => {
    const s = serie();
    s[0].data = s[1].data;
    const r = aplicarEdicao(s, s[1], formDe(s[1], { valor: 150 }), "seguintes");
    expect(r.map((t) => t.valor)).toEqual([100, 150, 150, 150]);
  });
  it("seguintes mudando só o total regenera dali em diante e acerta o total das anteriores", () => {
    const s = serie();
    const r = aplicarEdicao(s, s[1], formDe(s[1], { totalParcelas: 6 }), "seguintes");
    expect(r).toHaveLength(6);
    expect(r.map((t) => t.descricao)).toEqual(["Sofá", "Sofá", "Sofá", "Sofá", "Sofá", "Sofá"]);
    expect(r.map((t) => t.totalParcelas)).toEqual([6, 6, 6, 6, 6, 6]);
    expect(r.map((t) => t.data)).toEqual([
      "2026-01-15", "2026-02-15", "2026-03-15", "2026-04-15", "2026-05-15", "2026-06-15",
    ]);
  });
});

describe("foraDaReserva na edição", () => {
  it("sair de Combustível também apaga a marca", () => {
    const u = unica({ categoriaId: CATEGORIA_COMBUSTIVEL, litros: 40, kmRodados: 480, foraDaReserva: true });
    const r = aplicarEdicao([u], u, formDe(u, { categoriaId: CAT_TRANSPORTE }));
    expect("foraDaReserva" in r[0]).toBe(false);
  });
  it("manter em Combustível preserva a marca", () => {
    const u = unica({ categoriaId: CATEGORIA_COMBUSTIVEL, foraDaReserva: true });
    expect(aplicarEdicao([u], u, formDe(u, { valor: 99 }))[0].foraDaReserva).toBe(true);
  });
});
