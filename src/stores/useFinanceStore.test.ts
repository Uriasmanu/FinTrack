import { describe, it, expect, vi, beforeEach } from "vitest";
import { parseBackup } from "@/lib/backup";

vi.mock("@/lib/storage", () => ({
  storage: { carregarDados: vi.fn(), salvarDados: vi.fn().mockResolvedValue(true) },
}));

import { storage } from "@/lib/storage";
import { useFinanceStore } from "@/stores/useFinanceStore";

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
