import { Pressable, Text, View } from "react-native";

type Props<T extends string> = {
  opcoes: { valor: T; texto: string }[];
  valor: T;
  onChange: (valor: T) => void;
};

export function Chips<T extends string>({ opcoes, valor, onChange }: Props<T>) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            onPress={() => onChange(o.valor)}
            className={`rounded-full border px-3 py-2 ${
              ativo ? "border-blue-600 bg-blue-600" : "border-neutral-300 dark:border-neutral-700"
            }`}
          >
            <Text className={ativo ? "text-white" : "text-neutral-800 dark:text-neutral-200"}>{o.texto}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
