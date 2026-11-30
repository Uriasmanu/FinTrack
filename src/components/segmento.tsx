import { Pressable, Text, View } from "react-native";

type Props<T extends string> = {
  opcoes: { valor: T; texto: string; classeAtiva?: string }[];
  valor: T;
  onChange: (valor: T) => void;
};

export function Segmento<T extends string>({ opcoes, valor, onChange }: Props<T>) {
  return (
    <View className="flex-row rounded-2xl bg-elevada p-1">
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            onPress={() => onChange(o.valor)}
            className={`flex-1 rounded-xl py-2.5 ${ativo ? "bg-superficie" : ""}`}
          >
            <Text
              className={`text-center text-sm ${ativo ? `font-bold ${o.classeAtiva ?? "text-texto"}` : "text-suave"}`}
            >
              {o.texto}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
