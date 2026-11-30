import { Alert, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Cartao } from "@/components/cartao";
import { formatarData, formatarMoeda } from "@/lib/calculos";
import type { Periodo } from "@/lib/periodo";
import { proximasTransacoes } from "@/lib/resumo-mensal";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { Transacao } from "@/types";

type Props = { transacoes: Transacao[]; periodo: Periodo; hoje: string };

export function Proximas({ transacoes, periodo, hoje }: Props) {
  const router = useRouter();
  const editarTransacao = useFinanceStore((s) => s.editarTransacao);
  const lista = proximasTransacoes(transacoes, periodo, hoje);

  async function efetivar(id: string) {
    try {
      await editarTransacao(id, { confirmada: true });
    } catch {
      Alert.alert("Não foi possível efetivar", "A transação não foi alterada.");
    }
  }

  return (
    <Cartao>
      <View className="flex-row items-center justify-between">
        <Text className="text-sm text-neutral-500 dark:text-neutral-400">Próximas transações</Text>
        <Pressable onPress={() => router.push("/transacoes" as never)}>
          <Text className="text-xs text-blue-600">Ver todas</Text>
        </Pressable>
      </View>
      {lista.length === 0 ? (
        <Text className="text-neutral-500">Nenhuma transação pendente</Text>
      ) : (
        lista.map((t) => (
          <View key={t.id} className="flex-row items-center justify-between gap-2">
            <View className="flex-1">
              <Text className="text-neutral-900 dark:text-neutral-100" numberOfLines={1}>
                {t.descricao}
                {t.tipoRecorrencia === "parcelado" && t.totalParcelas > 1 ? `  ${t.parcelaAtual}/${t.totalParcelas}` : ""}
              </Text>
              <Text className="text-xs text-neutral-500">{formatarData(t.data)}</Text>
            </View>
            <Text className={`font-medium ${t.tipo === "receita" ? "text-green-600" : "text-red-600"}`}>
              {t.tipo === "receita" ? "+" : "−"}
              {formatarMoeda(t.valor)}
            </Text>
            <Pressable onPress={() => void efetivar(t.id)} className="rounded-lg bg-blue-600 px-3 py-2 active:opacity-80">
              <Text className="text-xs font-semibold text-white">Efetivar</Text>
            </Pressable>
          </View>
        ))
      )}
    </Cartao>
  );
}
