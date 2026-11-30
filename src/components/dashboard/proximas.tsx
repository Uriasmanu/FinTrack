import { Alert, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Cartao } from "@/components/cartao";
import { BolinhaCategoria } from "@/components/icone-categoria";
import { formatarData, formatarMoeda } from "@/lib/calculos";
import type { Periodo } from "@/lib/periodo";
import { proximasTransacoes } from "@/lib/resumo-mensal";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { Categoria, Transacao } from "@/types";

type Props = { transacoes: Transacao[]; categorias: Categoria[]; periodo: Periodo; hoje: string };

export function Proximas({ transacoes, categorias, periodo, hoje }: Props) {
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
        <Text className="text-sm font-semibold text-suave">Próximas transações</Text>
        <Pressable onPress={() => router.push("/transacoes" as never)}>
          <Text className="text-sm font-semibold text-marca">Ver extrato</Text>
        </Pressable>
      </View>
      {lista.length === 0 ? (
        <Text className="text-suave">Nenhuma transação pendente</Text>
      ) : (
        lista.map((t) => {
          const categoria = categorias.find((c) => c.id === t.categoriaId);
          return (
            <View key={t.id} className="flex-row items-center gap-3 py-1.5">
              <BolinhaCategoria cor={categoria?.cor ?? "#6B7280"} icone={categoria?.icone} />
              <View className="flex-1">
                <Text className="font-semibold text-texto" numberOfLines={1}>
                  {t.descricao}
                  {t.tipoRecorrencia === "parcelado" && t.totalParcelas > 1 ? `  ${t.parcelaAtual}/${t.totalParcelas}` : ""}
                </Text>
                <Text className="text-xs text-suave">{formatarData(t.data)}</Text>
              </View>
              <View className="items-end gap-1">
                <Text className={`font-semibold ${t.tipo === "receita" ? "text-receita" : "text-despesa"}`}>
                  {t.tipo === "receita" ? "+" : "−"} {formatarMoeda(t.valor)}
                </Text>
                <Pressable onPress={() => void efetivar(t.id)} className="rounded-full bg-marca-clara px-3 py-1 active:opacity-80">
                  <Text className="text-xs font-bold text-marca">Efetivar</Text>
                </Pressable>
              </View>
            </View>
          );
        })
      )}
    </Cartao>
  );
}
