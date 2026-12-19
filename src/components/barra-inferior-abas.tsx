import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCores } from "@/tema";

type NomeIcone = ComponentProps<typeof Ionicons>["name"];

type Props<T extends string> = {
  opcoes: { valor: T; texto: string; icone: NomeIcone }[];
  valor: T;
  onChange: (valor: T) => void;
};

/** Barra de abas fixa, no mesmo estilo da navegação raiz do app (ver app/(tabs)/_layout.tsx). */
export function BarraInferiorAbas<T extends string>({ opcoes, valor, onChange }: Props<T>) {
  const cores = useCores();
  const { bottom } = useSafeAreaInsets();

  return (
    <View
      className="flex-row items-center border-t border-borda bg-superficie px-3 pt-2"
      style={{ paddingBottom: Math.max(bottom, 8) }}
    >
      {opcoes.map((o) => {
        const selecionada = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            onPress={() => onChange(o.valor)}
            accessibilityRole="button"
            accessibilityLabel={o.texto}
            className="flex-1 items-center gap-1 py-1"
          >
            <Ionicons name={o.icone} size={24} color={selecionada ? cores.marca : cores.suave} />
            <Text className={`text-[11px] ${selecionada ? "font-bold text-marca" : "text-suave"}`}>{o.texto}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
