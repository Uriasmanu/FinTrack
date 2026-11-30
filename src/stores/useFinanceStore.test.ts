import { describe, it, expect, vi, beforeEach } from "vitest";
import { parseBackup } from "@/lib/backup";
import type { DadosApp, Transacao } from "@/types";

vi.mock("@/lib/storage", () => ({
  storage: { carregarDados: vi.fn(), salvarDados: vi.fn().mockResolvedValue(true) },
}));

import { storage } from "@/lib/storage";
import { useFinanceStore } from "@/stores/useFinanceStore";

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
