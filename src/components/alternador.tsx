import { Pressable, Text, View } from "react-native";

type Props<T extends string> = {
  opcoes: { valor: T; texto: string }[];
  valor: T;
  onChange: (valor: T) => void;
};

export function Alternador<T extends string>({ opcoes, valor, onChange }: Props<T>) {
  return (
    <View className="flex-row rounded-xl border border-borda bg-superficie p-[3px]">
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            onPress={() => onChange(o.valor)}
            className={`flex-1 rounded-[9px] py-2 ${ativo ? "bg-marca" : ""}`}
          >
            <Text className={`text-center text-xs font-bold ${ativo ? "text-marca-sobre" : "text-suave"}`}>{o.texto}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
