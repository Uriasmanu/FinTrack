import { describe, it, expect } from "vitest";
import {
  adicionarAtivoFii,
  editarAtivoFii,
  editarCompraComDespesa,
  registrarCompraComDespesa,
  registrarDividendoComReceita,
  removerAtivoFiiComTransacoes,
  removerCompraComDespesa,
  removerDividendoComReceita,
  type EstadoFiiTransacoes,
} from "@/lib/fii-transacoes";
import { CAT_INVESTIMENTOS } from "@/lib/categorias-ids";

const ids = { novoId: (() => { let n = 0; return () => `id${++n}`; })(), agora: "2026-12-01T00:00:00Z" };

function estadoVazio(): EstadoFiiTransacoes {
  return { ativosFii: [], transacoes: [] };
}

const opcoes = { contaId: "c1", confirmada: true };

function comAtivo(): EstadoFiiTransacoes {
  return adicionarAtivoFii(estadoVazio(), { ticker: "XPTO11", segmento: "tijolo", diaDividendo: 15 }, ids);
}

describe("registrarCompraComDespesa", () => {
  it("compra com preço conhecido gera despesa ligada na categoria Investimentos", () => {
    const estado = comAtivo();
    const ativoId = estado.ativosFii[0].id;
    const r = registrarCompraComDespesa(estado, ativoId, { data: "2026-12-01", quantidadeCotas: 10, precoCota: 100 }, opcoes, ids);
    expect(r.transacoes).toHaveLength(1);
    expect(r.transacoes[0]).toMatchObject({ tipo: "despesa", valor: 1000, categoriaId: CAT_INVESTIMENTOS, contaId: "c1" });
    expect(r.transacoes[0].compraFiiId).toBe(r.ativosFii[0].compras[0].id);
  });

  it("compra sem preço (cota antiga) não gera despesa", () => {
    const estado = comAtivo();
    const ativoId = estado.ativosFii[0].id;
    const r = registrarCompraComDespesa(estado, ativoId, { data: "2025-01-10", quantidadeCotas: 5, precoCota: null }, opcoes, ids);
    expect(r.transacoes).toEqual([]);
    expect(r.ativosFii[0].compras).toHaveLength(1);
    expect(r.ativosFii[0].compras[0].precoCota).toBeNull();
  });
});

describe("editarCompraComDespesa", () => {
  function comCompra() {
    const estado = comAtivo();
    const ativoId = estado.ativosFii[0].id;
    const com = registrarCompraComDespesa(estado, ativoId, { data: "2026-12-01", quantidadeCotas: 10, precoCota: 100 }, opcoes, ids);
    return { com, ativoId, compraId: com.ativosFii[0].compras[0].id };
  }

  it("corrige a quantidade e recalcula a mesma despesa ligada, sem duplicar", () => {
    const { com, ativoId, compraId } = comCompra();
    const despesaId = com.transacoes[0].id;
    const r = editarCompraComDespesa(com, ativoId, compraId, { data: "2026-12-01", quantidadeCotas: 7, precoCota: 100 }, opcoes, ids);
    expect(r.ativosFii[0].compras).toHaveLength(1);
    expect(r.ativosFii[0].compras[0]).toMatchObject({ id: compraId, quantidadeCotas: 7 });
    expect(r.transacoes).toHaveLength(1);
    expect(r.transacoes[0]).toMatchObject({ id: despesaId, valor: 700, compraFiiId: compraId });
  });

  it("aplica nova data e conta na despesa", () => {
    const { com, ativoId, compraId } = comCompra();
    const r = editarCompraComDespesa(com, ativoId, compraId, { data: "2026-11-20", quantidadeCotas: 10, precoCota: 100 }, { contaId: "c2", confirmada: false }, ids);
    expect(r.transacoes[0]).toMatchObject({ data: "2026-11-20", contaId: "c2", confirmada: false });
  });

  it("remove a despesa quando o preço passa a ser desconhecido", () => {
    const { com, ativoId, compraId } = comCompra();
    const r = editarCompraComDespesa(com, ativoId, compraId, { data: "2026-12-01", quantidadeCotas: 10, precoCota: null }, opcoes, ids);
    expect(r.transacoes).toEqual([]);
  });
});

describe("removerCompraComDespesa", () => {
  it("remove a compra e a despesa ligada a ela", () => {
    const estado = comAtivo();
    const ativoId = estado.ativosFii[0].id;
    const com = registrarCompraComDespesa(estado, ativoId, { data: "2026-12-01", quantidadeCotas: 10, precoCota: 100 }, opcoes, ids);
    const compraId = com.ativosFii[0].compras[0].id;
    const r = removerCompraComDespesa(com, ativoId, compraId);
    expect(r.ativosFii[0].compras).toEqual([]);
    expect(r.transacoes).toEqual([]);
  });
});

describe("registrarDividendoComReceita", () => {
  it("gera receita com valor = valorPorCota × cotas atuais", () => {
    let estado = comAtivo();
    const ativoId = estado.ativosFii[0].id;
    estado = registrarCompraComDespesa(estado, ativoId, { data: "2026-01-01", quantidadeCotas: 10, precoCota: 100 }, opcoes, ids);
    const r = registrarDividendoComReceita(estado, ativoId, { competencia: "2026-12", dataRecebimento: "2026-12-10", valorPorCota: 1 }, opcoes, ids);
    const receita = r.transacoes.find((t) => t.tipo === "receita")!;
    expect(receita.valor).toBe(10);
    expect(receita.categoriaId).toBe(CAT_INVESTIMENTOS);
  });

  it("registrar de novo a mesma competência substitui a receita antiga, sem duplicar", () => {
    let estado = comAtivo();
    const ativoId = estado.ativosFii[0].id;
    estado = registrarCompraComDespesa(estado, ativoId, { data: "2026-01-01", quantidadeCotas: 10, precoCota: 100 }, opcoes, ids);
    estado = registrarDividendoComReceita(estado, ativoId, { competencia: "2026-12", dataRecebimento: "2026-12-10", valorPorCota: 1 }, opcoes, ids);
    const r = registrarDividendoComReceita(estado, ativoId, { competencia: "2026-12", dataRecebimento: "2026-12-11", valorPorCota: 1.2 }, opcoes, ids);
    const receitas = r.transacoes.filter((t) => t.tipo === "receita");
    expect(receitas).toHaveLength(1);
    expect(receitas[0].valor).toBe(12);
  });
});

describe("removerDividendoComReceita", () => {
  it("remove o dividendo e a receita ligada a ele", () => {
    let estado = comAtivo();
    const ativoId = estado.ativosFii[0].id;
    estado = registrarDividendoComReceita(estado, ativoId, { competencia: "2026-12", dataRecebimento: "2026-12-10", valorPorCota: 1 }, opcoes, ids);
    const dividendoId = estado.ativosFii[0].dividendos[0].id;
    const r = removerDividendoComReceita(estado, ativoId, dividendoId);
    expect(r.ativosFii[0].dividendos).toEqual([]);
    expect(r.transacoes).toEqual([]);
  });
});

describe("removerAtivoFiiComTransacoes", () => {
  it("remove o ativo e todas as transações ligadas às compras e aos dividendos dele", () => {
    let estado = comAtivo();
    const ativoId = estado.ativosFii[0].id;
    estado = registrarCompraComDespesa(estado, ativoId, { data: "2026-01-01", quantidadeCotas: 10, precoCota: 100 }, opcoes, ids);
    estado = registrarDividendoComReceita(estado, ativoId, { competencia: "2026-12", dataRecebimento: "2026-12-10", valorPorCota: 1 }, opcoes, ids);
    expect(estado.transacoes).toHaveLength(2);
    const r = removerAtivoFiiComTransacoes(estado, ativoId);
    expect(r.ativosFii).toEqual([]);
    expect(r.transacoes).toEqual([]);
  });
});

describe("conta do dividendo", () => {
  it("trocar a conta do ativo move as receitas pendentes e preserva as efetivadas", () => {
    const base = comAtivo();
    const ativoId = base.ativosFii[0].id;
    const entrada = { competencia: "2026-11", dataRecebimento: "2026-11-15", valorPorCota: 1 };
    const pendente = registrarDividendoComReceita(base, ativoId, entrada, { contaId: "c1", confirmada: false }, ids);
    const ambas = registrarDividendoComReceita(pendente, ativoId, { ...entrada, competencia: "2026-12" }, opcoes, ids);
    const r = editarAtivoFii(ambas, ativoId, { contaDividendoId: "c2" });
    expect(r.transacoes.map((t) => t.contaId)).toEqual(["c2", "c1"]);
  });
});
