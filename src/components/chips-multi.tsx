import { Pressable, Text, View } from "react-native";

type Props<T extends string> = {
  opcoes: { valor: T; texto: string }[];
  valores: T[];
  onChange: (valores: T[]) => void;
};

export function ChipsMulti<T extends string>({ opcoes, valores, onChange }: Props<T>) {
  function alternar(valor: T) {
    onChange(valores.includes(valor) ? valores.filter((v) => v !== valor) : [...valores, valor]);
  }

  return (
    <View className="flex-row flex-wrap gap-2">
      {opcoes.map((o) => {
        const ativo = valores.includes(o.valor);
        return (
          <Pressable
            key={o.valor}
            onPress={() => alternar(o.valor)}
            className={`rounded-full border px-4 py-2.5 ${ativo ? "border-marca bg-marca" : "border-borda bg-superficie"}`}
          >
            <Text className={`text-sm ${ativo ? "font-semibold text-marca-sobre" : "text-texto"}`}>{o.texto}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
