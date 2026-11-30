import type { ComponentProps } from "react";
import { View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { iconeCategoria } from "@/lib/icones-categoria";

type Props = { cor: string; icone?: string; tamanho?: number };

export function BolinhaCategoria({ cor, icone, tamanho = 40 }: Props) {
  return (
    <View
      style={{ width: tamanho, height: tamanho, borderRadius: tamanho * 0.35, backgroundColor: `${cor}26` }}
      className="items-center justify-center"
    >
      <Ionicons
        name={iconeCategoria(icone) as ComponentProps<typeof Ionicons>["name"]}
        size={tamanho * 0.5}
        color={cor}
      />
    </View>
  );
}
