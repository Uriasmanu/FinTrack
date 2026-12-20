import { useState, type ReactNode } from "react";
import { alertar } from "@/components/confirmacao";
import { FolhaConfirmar } from "@/components/transacoes/folha-confirmar";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { Transacao } from "@/types";

/** Confirma a transação perguntando valor e data; só aquela ocorrência é alterada. */
export function useEfetivar(): { efetivar: (t: Transacao) => void; folha: ReactNode } {
  const editarTransacao = useFinanceStore((s) => s.editarTransacao);
  const [pendente, setPendente] = useState<Transacao | null>(null);

  async function gravar(id: string, campos: Partial<Transacao>) {
    setPendente(null);
    try {
      await editarTransacao(id, campos);
    } catch {
      void alertar("Não foi possível confirmar", "A transação não foi alterada.");
    }
  }

  const folha = pendente ? (
    <FolhaConfirmar
      key={pendente.id}
      transacao={pendente}
      onFechar={() => setPendente(null)}
      onConfirmar={(campos) => void gravar(pendente.id, campos)}
    />
  ) : null;

  return { efetivar: setPendente, folha };
}
