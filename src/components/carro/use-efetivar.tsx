import { useState, type ReactNode } from "react";
import { Alert } from "react-native";
import { FolhaCombustivel, type CamposAbastecimento } from "@/components/carro/folha-combustivel";
import { ehDespesaDeCombustivel } from "@/lib/carro";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { Transacao } from "@/types";

/** Efetiva a transação; em Despesa de Combustível sem Litros ou Km, antes pergunta os dois. */
export function useEfetivar(): { efetivar: (t: Transacao) => void; folha: ReactNode } {
  const editarTransacao = useFinanceStore((s) => s.editarTransacao);
  const [pendente, setPendente] = useState<Transacao | null>(null);

  async function gravar(id: string, campos: Partial<Transacao>) {
    setPendente(null);
    try {
      await editarTransacao(id, { confirmada: true, ...campos });
    } catch {
      Alert.alert("Não foi possível efetivar", "A transação não foi alterada.");
    }
  }

  function efetivar(t: Transacao) {
    if (ehDespesaDeCombustivel(t) && (!t.litros || !t.kmRodados)) setPendente(t);
    else void gravar(t.id, {});
  }

  const folha = pendente ? (
    <FolhaCombustivel
      key={pendente.id}
      transacao={pendente}
      onFechar={() => setPendente(null)}
      onSalvar={(campos: CamposAbastecimento) => void gravar(pendente.id, campos)}
      onPular={() => void gravar(pendente.id, {})}
    />
  ) : null;

  return { efetivar, folha };
}
