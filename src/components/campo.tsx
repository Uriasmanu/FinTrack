import { Text, TextInput, View } from "react-native";
import { useCores } from "@/tema";

type Props = {
  rotulo: string;
  valor: string;
  onChangeText: (texto: string) => void;
  erro?: string;
  teclado?: "default" | "decimal-pad" | "number-pad";
  placeholder?: string;
};

export function Campo({ rotulo, valor, onChangeText, erro, teclado = "default", placeholder }: Props) {
  const cores = useCores();
  return (
    <View className="gap-1.5">
      <Text className="text-xs font-semibold uppercase tracking-wide text-suave">{rotulo}</Text>
      <TextInput
        value={valor}
        onChangeText={onChangeText}
        keyboardType={teclado}
        placeholder={placeholder}
        placeholderTextColor={cores.suave}
        className="rounded-2xl border border-borda bg-superficie px-4 py-3.5 text-base text-texto"
      />
      {erro ? <Text className="text-xs text-despesa">{erro}</Text> : null}
    </View>
  );
}
