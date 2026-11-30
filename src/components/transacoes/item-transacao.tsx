import { Pressable, Text, View } from "react-native";
import { formatarMoeda } from "@/lib/calculos";
import { rotuloConta } from "@/lib/rotulos";
import type { Categoria, Conta, Transacao } from "@/types";

type Props = {
  transacao: Transacao;
  categoria?: Categoria;
  conta?: Conta;
  subtipo?: Categoria;
  saldoAcumulado: number;
  onPress: () => void;
};

export function ItemTransacao({ transacao: t, categoria, conta, subtipo, saldoAcumulado, onPress }: Props) {
  const recorrente = t.tipoRecorrencia === "recorrente" || t.tipoRecorrencia === "recorrente_personalizado";
  const receita = t.tipo === "receita";

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 border-b border-neutral-200 bg-white px-4 py-3 active:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:active:bg-neutral-800"
    >
      <View className={`h-9 w-9 items-center justify-center rounded-full ${receita ? "bg-green-100" : "bg-red-100"}`}>
        <Text className={`font-bold ${receita ? "text-green-700" : "text-red-700"}`}>
          {recorrente ? "↻" : receita ? "R" : "D"}
        </Text>
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="text-neutral-900 dark:text-neutral-100" numberOfLines={1}>
          {t.descricao}
          {t.tipoRecorrencia === "parcelado" && t.totalParcelas > 1 ? `  ${t.parcelaAtual}/${t.totalParcelas}` : ""}
        </Text>
        <View className="flex-row flex-wrap items-center gap-x-2">
          {categoria ? (
            <Text style={{ color: categoria.cor }} className="text-xs">
              {categoria.nome}
            </Text>
          ) : null}
          {subtipo ? (
            <Text style={{ color: subtipo.cor }} className="text-xs">
              {subtipo.nome}
            </Text>
          ) : null}
          {conta ? <Text className="text-xs text-neutral-500">{rotuloConta(conta)}</Text> : null}
          {t.confirmada ? <Text className="text-xs text-green-600">✓ Efetivada</Text> : <Text className="text-xs text-amber-600">Pendente</Text>}
        </View>
      </View>
      <View className="items-end">
        <Text className={`font-semibold ${receita ? "text-green-600" : "text-red-600"}`}>
          {t.valor === 0 ? "" : receita ? "+" : "−"}
          {formatarMoeda(t.valor)}
        </Text>
        <Text className="text-xs text-neutral-500">Saldo {formatarMoeda(saldoAcumulado)}</Text>
      </View>
    </Pressable>
  );
}
