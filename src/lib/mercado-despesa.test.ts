import { describe, it, expect } from "vitest";
import {
  alinharDatasDasCompras,
  categoriasDeDespesa,
  contaPadrao,
  montarDespesaDaCompra,
  opcoesPadraoDespesa,
  registrarCompraComDespesa,
  removerCompraComDespesa,
  removerDespesaDaCompra,
  sincronizarDespesa,
  substituirCompraComDespesa,
  type EstadoCompraDespesa,
} from "@/lib/mercado-despesa";
import { CATEGORIA_ALIMENTACAO, SUBTIPO_IDS } from "@/lib/categorias-ids";
import type { CompraMercado, Conta, EntradaCompraMercado, Transacao } from "@/types";

const ENTRADA: EntradaCompraMercado = {
  data: "2026-12-01",
  origem: "ifood",
  linhas: [
    { nome: "Arroz", embalagem: { valor: 1, unidade: "kg" }, quantidade: 2, precoPorEmbalagem: 10 },
    { nome: "Sal", embalagem: { valor: 1, unidade: "kg" }, quantidade: 1, precoPorEmbalagem: 5 },
  ],
  taxas: [{ descricao: "Entrega", valor: 8 }],
  descontos: [{ descricao: "Cupom", valor: 3 }],
};

const OPCOES = { contaId: "c1", cartaoId: null, categoriaId: "alimentacao", confirmada: true };

function sequencia() {
  let n = 0;
  return () => `id${++n}`;
}

function vazio(): EstadoCompraDespesa {
  return { produtosMercado: [], comprasMercado: [], transacoes: [] };
}

function outra(id: string, p: Partial<Transacao> = {}): Transacao {
  return {
    id, tipo: "despesa", tipoRecorrencia: "unica", descricao: "Outra", valor: 50, data: "2026-12-02",
    categoriaId: "x", subtipoId: null, contaId: "c1", cartaoId: null, parcelaAtual: 1, totalParcelas: 1,
    grupoParcelaId: null, intervaloDias: null, criadoEm: "2026-12-02T10:00:00Z", confirmada: true, ...p,
  };
}

function registrado() {
  const estado = registrarCompraComDespesa(vazio(), ENTRADA, OPCOES, { novoId: sequencia(), agora: "2026-12-01T12:00:00Z" });
  return { estado, compra: estado.comprasMercado[0], despesa: estado.transacoes[0] };
}

describe("registrarCompraComDespesa", () => {
  it("cria a compra e a despesa ligada com o total da compra", () => {
    const { estado, compra, despesa } = registrado();
    expect(estado.comprasMercado).toHaveLength(1);
    expect(estado.transacoes).toHaveLength(1);
    expect(despesa).toMatchObject({
      tipo: "despesa",
      tipoRecorrencia: "unica",
      descricao: "Compra de mercado (iFood)",
      valor: 30,
      data: "2026-12-01",
      contaId: "c1",
      cartaoId: null,
      categoriaId: "alimentacao",
      confirmada: true,
      compraMercadoId: compra.id,
      criadoEm: "2026-12-01T12:00:00Z",
    });
    expect(despesa.id).not.toBe(compra.id);
  });
  it("respeita a escolha de não confirmada", () => {
    const e = registrarCompraComDespesa(vazio(), ENTRADA, { ...OPCOES, confirmada: false }, { novoId: sequencia(), agora: "x" });
    expect(e.transacoes[0].confirmada).toBe(false);
  });
});

describe("montarDespesaDaCompra e sincronizarDespesa", () => {
  it("monta a despesa sem id nem criadoEm", () => {
    const { compra } = registrado();
    const d = montarDespesaDaCompra(compra, OPCOES);
    expect(d.valor).toBe(30);
    expect("id" in d).toBe(false);
  });
  it("sincronizar atualiza valor e data e preserva conta e categoria", () => {
    const { compra, despesa } = registrado();
    const alterada: CompraMercado = {
      ...compra,
      data: "2026-12-05",
      itens: [{ ...compra.itens[0], quantidade: 1 }],
      taxas: [],
      descontos: [],
    };
    const s = sincronizarDespesa({ ...despesa, contaId: "c9", categoriaId: "outra" }, alterada);
    expect(s).toMatchObject({ valor: 10, data: "2026-12-05", contaId: "c9", categoriaId: "outra" });
  });
});

describe("substituirCompraComDespesa", () => {
  it("atualiza a despesa ligada e não mexe nas outras transações", () => {
    const { estado, compra } = registrado();
    const base = { ...estado, transacoes: [...estado.transacoes, outra("o1")] };
    const nova = substituirCompraComDespesa(base, compra.id, { ...ENTRADA, data: "2026-12-10", taxas: [] }, sequencia());
    const ligada = nova.transacoes.find((t) => t.compraMercadoId === compra.id)!;
    expect(ligada.valor).toBe(22);
    expect(ligada.data).toBe("2026-12-10");
    expect(nova.transacoes.find((t) => t.id === "o1")).toEqual(outra("o1"));
  });
});

describe("remoções", () => {
  it("removerCompraComDespesa apaga a compra e a despesa ligada", () => {
    const { estado, compra } = registrado();
    const base = { ...estado, transacoes: [...estado.transacoes, outra("o1")] };
    const nova = removerCompraComDespesa(base, compra.id);
    expect(nova.comprasMercado).toEqual([]);
    expect(nova.transacoes.map((t) => t.id)).toEqual(["o1"]);
    expect(nova.produtosMercado).toEqual([]);
  });
  it("removerDespesaDaCompra pode manter ou apagar a compra", () => {
    const { estado, compra, despesa } = registrado();
    const mantendo = removerDespesaDaCompra(estado, despesa.id, false);
    expect(mantendo.transacoes).toEqual([]);
    expect(mantendo.comprasMercado).toHaveLength(1);
    const apagando = removerDespesaDaCompra(estado, despesa.id, true);
    expect(apagando.transacoes).toEqual([]);
    expect(apagando.comprasMercado.find((c) => c.id === compra.id)).toBeUndefined();
  });
  it("despesa sem compra ligada é apagada sem mexer nas compras", () => {
    const { estado } = registrado();
    const base = { ...estado, transacoes: [...estado.transacoes, outra("o1")] };
    const nova = removerDespesaDaCompra(base, "o1", true);
    expect(nova.comprasMercado).toHaveLength(1);
    expect(nova.transacoes).toHaveLength(1);
  });
});

describe("alinharDatasDasCompras", () => {
  it("a compra acompanha a data da despesa ligada", () => {
    const { estado, compra, despesa } = registrado();
    const r = alinharDatasDasCompras([{ ...despesa, data: "2026-11-30" }], estado.comprasMercado);
    expect(r.find((c) => c.id === compra.id)!.data).toBe("2026-11-30");
  });
  it("devolve a mesma lista quando nada mudou", () => {
    const { estado, despesa } = registrado();
    expect(alinharDatasDasCompras([despesa], estado.comprasMercado)).toBe(estado.comprasMercado);
  });
});

describe("contaPadrao", () => {
  const contas = [{ id: "c1" }, { id: "c2" }] as Conta[];
  it("usa a conta da transação mais recente", () => {
    const ts = [outra("a", { contaId: "c1", criadoEm: "2026-12-01T00:00:00Z" }), outra("b", { contaId: "c2", criadoEm: "2026-12-03T00:00:00Z" })];
    expect(contaPadrao(ts, contas)).toBe("c2");
  });
  it("cai na primeira conta quando a última não existe mais ou não há transações", () => {
    expect(contaPadrao([outra("a", { contaId: "apagada" })], contas)).toBe("c1");
    expect(contaPadrao([], contas)).toBe("c1");
  });
  it("sem contas devolve vazio", () => {
    expect(contaPadrao([], [])).toBe("");
  });
});

describe("opcoesPadraoDespesa", () => {
  const cat = (id: string, tipo: "despesa" | "receita" | "ambos") => ({ id, nome: id, cor: "#000", icone: "x", tipo });
  const contas = [{ id: "c1" }, { id: "c2" }] as Conta[];

  it("usa a conta mais recente, Alimentação e confirmada ligada", () => {
    const r = opcoesPadraoDespesa({
      transacoes: [outra("a", { contaId: "c2" })],
      contas,
      categorias: [cat("salario", "receita"), cat(CATEGORIA_ALIMENTACAO, "despesa"), cat("lazer", "despesa")],
    });
    expect(r).toEqual({ contaId: "c2", cartaoId: null, categoriaId: CATEGORIA_ALIMENTACAO, confirmada: true });
  });
  it("sem Alimentação usa a primeira categoria de despesa; sem nenhuma, vazio", () => {
    expect(opcoesPadraoDespesa({ transacoes: [], contas, categorias: [cat("salario", "receita"), cat("lazer", "ambos")] }).categoriaId).toBe("lazer");
    expect(opcoesPadraoDespesa({ transacoes: [], contas, categorias: [] }).categoriaId).toBe("");
  });
});

describe("categoriasDeDespesa", () => {
  it("só despesa ou ambos, sem os subtipos de Alimentação", () => {
    const cat = (id: string, tipo: "despesa" | "receita" | "ambos") => ({ id, nome: id, cor: "#000", icone: "x", tipo });
    const r = categoriasDeDespesa([cat("a", "despesa"), cat("b", "receita"), cat("c", "ambos"), cat(SUBTIPO_IDS[0], "despesa")]);
    expect(r.map((c) => c.id)).toEqual(["a", "c"]);
  });
});
