import { registrarDividendoComReceita } from "@/lib/fii-transacoes";
import type { EntradaDividendoFii } from "@/lib/fii";
import { afterEach, describe, it, expect, vi, beforeEach } from "vitest";
import { parseBackup } from "@/lib/backup";
import type { DadosApp, Transacao } from "@/types";

vi.mock("@/lib/storage", () => ({
  storage: {
    carregarDados: vi.fn(),
    salvarDados: vi.fn().mockResolvedValue(true),
    lerTokenBrapi: vi.fn().mockReturnValue(undefined),
    salvarTokenBrapi: vi.fn(),
  },
}));

import { storage } from "@/lib/storage";
import { useFinanceStore } from "@/stores/useFinanceStore";

afterEach(() => {
  vi.unstubAllGlobals();
});

function tx(p: Partial<Transacao>): Transacao {
  return {
    id: "t", tipo: "despesa", tipoRecorrencia: "unica", descricao: "", valor: 10,
    data: "2026-11-05", categoriaId: "cat", subtipoId: null, contaId: "c1", cartaoId: null,
    parcelaAtual: 1, totalParcelas: 1, grupoParcelaId: null, intervaloDias: null,
    criadoEm: "", confirmada: true, ...p,
  };
}

function dadosBase(): DadosApp {
  return parseBackup(
    JSON.stringify({
      transacoes: [tx({ id: "a", contaId: "c1" }), tx({ id: "b", contaId: "c1" }), tx({ id: "c", contaId: "c2" })],
      contas: [
        { id: "c1", banco: "Itaú", saldoInicial: 100, tipo: "corrente" },
        { id: "c2", banco: "VR", saldoInicial: 50, tipo: "ticket" },
      ],
    })
  )!;
}

describe("inicializar", () => {
  beforeEach(() => {
    useFinanceStore.setState({ dados: null });
    vi.mocked(storage.carregarDados).mockReset();
  });

  it("depois de uma falha ao carregar, uma nova chamada ainda inicializa a store", async () => {
    vi.mocked(storage.carregarDados).mockRejectedValueOnce(new Error("falha"));
    await expect(useFinanceStore.getState().inicializar()).rejects.toThrow("falha");

    vi.mocked(storage.carregarDados).mockResolvedValueOnce(parseBackup('{"transacoes": []}')!);
    await useFinanceStore.getState().inicializar();

    expect(useFinanceStore.getState().dados).not.toBeNull();
  });
});

describe("ações do MVP", () => {
  beforeEach(() => {
    useFinanceStore.setState({ dados: dadosBase() });
    vi.mocked(storage.salvarDados).mockReset();
    vi.mocked(storage.salvarDados).mockResolvedValue(true);
  });

  it("excluirConta remove a conta e só as transações dela", async () => {
    await useFinanceStore.getState().excluirConta("c1");
    const d = useFinanceStore.getState().dados!;
    expect(d.contas.map((c) => c.id)).toEqual(["c2"]);
    expect(d.transacoes.map((t) => t.id)).toEqual(["c"]);
  });

  it("substituirTransacoes troca a lista e grava uma vez", async () => {
    await useFinanceStore.getState().substituirTransacoes([tx({ id: "z" })]);
    expect(useFinanceStore.getState().dados!.transacoes.map((t) => t.id)).toEqual(["z"]);
    expect(storage.salvarDados).toHaveBeenCalledTimes(1);
  });

  it("substituirTransacoes reverte e rejeita quando a gravação falha", async () => {
    vi.mocked(storage.salvarDados).mockResolvedValue(false);
    await expect(useFinanceStore.getState().substituirTransacoes([])).rejects.toThrow();
    expect(useFinanceStore.getState().dados!.transacoes).toHaveLength(3);
  });

  it("adicionarConta rejeita e reverte quando a gravação falha", async () => {
    vi.mocked(storage.salvarDados).mockResolvedValue(false);
    await expect(
      useFinanceStore.getState().adicionarConta({ banco: "Nova", saldoInicial: 0, tipo: "corrente" })
    ).rejects.toThrow();
    expect(useFinanceStore.getState().dados!.contas).toHaveLength(2);
  });

  it("adicionarCategoria rejeita e reverte quando a gravação falha", async () => {
    vi.mocked(storage.salvarDados).mockResolvedValue(false);
    await expect(
      useFinanceStore.getState().adicionarCategoria({ nome: "X", cor: "#000", icone: "Circle", tipo: "ambos" })
    ).rejects.toThrow();
    expect(useFinanceStore.getState().dados!.categorias).toHaveLength(0);
  });

  it("adicionarTransacao rejeita e reverte quando a gravação falha", async () => {
    vi.mocked(storage.salvarDados).mockResolvedValue(false);
    const { id: _id, criadoEm: _c, ...dados } = tx({ id: "nova" });
    await expect(useFinanceStore.getState().adicionarTransacao(dados)).rejects.toThrow();
    expect(useFinanceStore.getState().dados!.transacoes).toHaveLength(3);
  });
});

function comDividendo(ativoId: string, entrada: EntradaDividendoFii) {
  const dados = useFinanceStore.getState().dados!;
  const ids = { novoId: () => `div-${entrada.competencia}`, agora: "2026-12-01T00:00:00Z" };
  const novo = registrarDividendoComReceita(dados, ativoId, entrada, { contaId: "c1", confirmada: true }, ids);
  useFinanceStore.setState({ dados: { ...dados, ...novo } });
}

describe("FII", () => {
  beforeEach(() => {
    useFinanceStore.setState({ dados: dadosBase() });
    vi.mocked(storage.salvarDados).mockReset();
    vi.mocked(storage.salvarDados).mockResolvedValue(true);
  });

  it("registrarCompraFii com preço gera a despesa ligada; sem preço não gera", async () => {
    await useFinanceStore.getState().adicionarAtivoFii({ ticker: "XPTO11", segmento: "tijolo", diaDividendo: 15 });
    const ativoId = useFinanceStore.getState().dados!.ativosFii[0].id;

    await useFinanceStore.getState().registrarCompraFii(ativoId, { data: "2026-12-01", quantidadeCotas: 10, precoCota: 100 }, { contaId: "c1", confirmada: true });
    expect(useFinanceStore.getState().dados!.transacoes.filter((t) => t.compraFiiId)).toHaveLength(1);

    await useFinanceStore.getState().registrarCompraFii(ativoId, { data: "2025-01-10", quantidadeCotas: 5, precoCota: null }, { contaId: "c1", confirmada: true });
    expect(useFinanceStore.getState().dados!.transacoes.filter((t) => t.compraFiiId)).toHaveLength(1);
    expect(useFinanceStore.getState().dados!.ativosFii[0].compras).toHaveLength(2);
  });

  it("excluirAtivoFii remove o ativo e as transações das compras e dividendos ligados", async () => {
    await useFinanceStore.getState().adicionarAtivoFii({ ticker: "XPTO11", segmento: "tijolo", diaDividendo: 15 });
    const ativoId = useFinanceStore.getState().dados!.ativosFii[0].id;
    await useFinanceStore.getState().registrarCompraFii(ativoId, { data: "2026-12-01", quantidadeCotas: 10, precoCota: 100 }, { contaId: "c1", confirmada: true });
    comDividendo(ativoId, { competencia: "2026-12", dataRecebimento: "2026-12-10", valorPorCota: 1 });

    await useFinanceStore.getState().excluirAtivoFii(ativoId);
    const d = useFinanceStore.getState().dados!;
    expect(d.ativosFii).toEqual([]);
    expect(d.transacoes.filter((t) => t.compraFiiId || t.dividendoFiiId)).toEqual([]);
  });

  it("adicionarAtivoFii rejeita e reverte quando a gravação falha", async () => {
    vi.mocked(storage.salvarDados).mockResolvedValue(false);
    await expect(
      useFinanceStore.getState().adicionarAtivoFii({ ticker: "XPTO11", segmento: "tijolo", diaDividendo: 15 })
    ).rejects.toThrow();
    expect(useFinanceStore.getState().dados!.ativosFii).toHaveLength(0);
  });

  it("atualizarCotacoesFii sobrescreve o preço e mescla o histórico de dividendos, sem gerar transação", async () => {
    vi.mocked(storage.lerTokenBrapi).mockReturnValue("token");
    await useFinanceStore.getState().adicionarAtivoFii({ ticker: "XPTO11", segmento: "tijolo", diaDividendo: 15 });
    const ativoId = useFinanceStore.getState().dados!.ativosFii[0].id;
    comDividendo(ativoId, { competencia: "2026-11", dataRecebimento: "2026-11-10", valorPorCota: 1 });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          results: [
            {
              symbol: "XPTO11",
              regularMarketPrice: 102.3,
              dividendsData: {
                cashDividends: [
                  { rate: 1.1, paymentDate: "2026-11-10" },
                  { rate: 1.2, paymentDate: "2026-12-10" },
                ],
              },
            },
          ],
        }),
      })
    );

    const resultado = await useFinanceStore.getState().atualizarCotacoesFii();
    expect(resultado.atualizados).toBe(1);

    const ativo = useFinanceStore.getState().dados!.ativosFii[0];
    expect(ativo.precoAtualCota).toBe(102.3);
    expect(ativo.precoAtualCotaDaApi).toBe(true);
    expect(ativo.dividendos.find((d) => d.competencia === "2026-11")?.valorPorCota).toBe(1.1);
    expect(ativo.dividendos.find((d) => d.competencia === "2026-11")?.daApi).toBe(true);
    expect(ativo.dividendos.find((d) => d.competencia === "2026-12")?.valorPorCota).toBe(1.2);
    expect(ativo.dividendos.find((d) => d.competencia === "2026-12")?.daApi).toBe(true);
    expect(useFinanceStore.getState().dados!.transacoes.filter((t) => t.dividendoFiiId)).toHaveLength(1);

    await useFinanceStore.getState().editarAtivoFii(ativoId, { precoAtualCota: 50, precoAtualCotaDaApi: false });
    expect(useFinanceStore.getState().dados!.ativosFii[0].precoAtualCotaDaApi).toBe(false);
  });

  it("atualizarCotacoesFii sem token não altera nada", async () => {
    vi.mocked(storage.lerTokenBrapi).mockReturnValue(undefined);
    await useFinanceStore.getState().adicionarAtivoFii({ ticker: "XPTO11", segmento: "tijolo", diaDividendo: 15 });
    const antes = useFinanceStore.getState().dados!.ativosFii[0];

    const resultado = await useFinanceStore.getState().atualizarCotacoesFii();
    expect(resultado.atualizados).toBe(0);
    expect(resultado.erro).toContain("token");
    expect(useFinanceStore.getState().dados!.ativosFii[0]).toEqual(antes);
  });
});

describe("Transferência", () => {
  beforeEach(() => {
    useFinanceStore.setState({ dados: dadosBase() });
    vi.mocked(storage.salvarDados).mockReset();
    vi.mocked(storage.salvarDados).mockResolvedValue(true);
  });

  it("registrarTransferencia cria as duas pernas ligadas", async () => {
    await useFinanceStore.getState().registrarTransferencia({
      data: "2026-12-01", valor: 50, contaOrigemId: "c1", contaDestinoId: "c2", confirmada: true,
    });
    const transferidas = useFinanceStore.getState().dados!.transacoes.filter((t) => t.transferenciaId);
    expect(transferidas).toHaveLength(2);
    expect(transferidas.map((t) => t.tipo).sort()).toEqual(["despesa", "receita"]);
  });

  it("excluirTransacao numa perna remove a outra também", async () => {
    await useFinanceStore.getState().registrarTransferencia({
      data: "2026-12-01", valor: 50, contaOrigemId: "c1", contaDestinoId: "c2", confirmada: true,
    });
    const [perna] = useFinanceStore.getState().dados!.transacoes.filter((t) => t.transferenciaId);
    await useFinanceStore.getState().excluirTransacao(perna.id);
    expect(useFinanceStore.getState().dados!.transacoes.filter((t) => t.transferenciaId)).toEqual([]);
  });

  it("editarTransacao sincroniza valor e confirmada na outra perna", async () => {
    await useFinanceStore.getState().registrarTransferencia({
      data: "2026-12-01", valor: 50, contaOrigemId: "c1", contaDestinoId: "c2", confirmada: false,
    });
    const [despesa, receita] = useFinanceStore.getState().dados!.transacoes.filter((t) => t.transferenciaId);
    await useFinanceStore.getState().editarTransacao(despesa.id, { valor: 80, confirmada: true });
    const atualizada = useFinanceStore.getState().dados!.transacoes.find((t) => t.id === receita.id)!;
    expect(atualizada.valor).toBe(80);
    expect(atualizada.confirmada).toBe(true);
  });
});
