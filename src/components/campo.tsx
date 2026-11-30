import { Text, TextInput, View } from "react-native";

type Props = {
  rotulo: string;
  valor: string;
  onChangeText: (texto: string) => void;
  erro?: string;
  teclado?: "default" | "decimal-pad" | "number-pad";
  placeholder?: string;
};

export function Campo({ rotulo, valor, onChangeText, erro, teclado = "default", placeholder }: Props) {
  return (
    <View className="gap-1">
      <Text className="text-sm font-medium text-neutral-700 dark:text-neutral-300">{rotulo}</Text>
      <TextInput
        value={valor}
        onChangeText={onChangeText}
        keyboardType={teclado}
        placeholder={placeholder}
        placeholderTextColor="#a3a3a3"
        className="rounded-xl border border-neutral-300 bg-white p-3 text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
      />
      {erro ? <Text className="text-xs text-red-600">{erro}</Text> : null}
    </View>
  );
}
