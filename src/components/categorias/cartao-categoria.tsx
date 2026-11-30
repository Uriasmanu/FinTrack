import { Pressable, Text, View } from "react-native";
import type { Categoria } from "@/types";

const ROTULO_TIPO = { receita: "Receita", despesa: "Despesa", ambos: "Ambos" } as const;

type Props = { categoria: Categoria; quantidade: number; onPress: () => void };

export function CartaoCategoria({ categoria, quantidade, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-xl border border-neutral-200 bg-white p-4 active:opacity-80 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <View style={{ backgroundColor: categoria.cor }} className="h-4 w-4 rounded-full" />
      <View className="flex-1">
        <Text className="font-medium text-neutral-900 dark:text-neutral-100">{categoria.nome}</Text>
        <Text className="text-xs text-neutral-500">
          {ROTULO_TIPO[categoria.tipo]} · {quantidade} transação(ões)
        </Text>
      </View>
    </Pressable>
  );
}
