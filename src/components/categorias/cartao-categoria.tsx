import { Pressable, Text, View } from "react-native";
import { BolinhaCategoria } from "@/components/icone-categoria";
import type { Categoria } from "@/types";

const ROTULO_TIPO = { receita: "Receita", despesa: "Despesa", ambos: "Ambos" } as const;

type Props = { categoria: Categoria; quantidade: number; onPress: () => void };

export function CartaoCategoria({ categoria, quantidade, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-[20px] border border-borda bg-superficie p-3 active:opacity-80"
    >
      <BolinhaCategoria cor={categoria.cor} icone={categoria.icone} />
      <View className="flex-1">
        <Text className="font-semibold text-texto">{categoria.nome}</Text>
        <Text className="text-xs text-suave">
          {ROTULO_TIPO[categoria.tipo]} · {quantidade} transação(ões)
        </Text>
      </View>
    </Pressable>
  );
}
