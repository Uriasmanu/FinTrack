import { Pressable, Text } from "react-native";

type Props = {
  titulo: string;
  onPress: () => void;
  variante?: "primario" | "secundario" | "perigo";
  desabilitado?: boolean;
};

const FUNDO = {
  primario: "bg-blue-600",
  secundario: "bg-neutral-200 dark:bg-neutral-800",
  perigo: "bg-red-600",
};

export function Botao({ titulo, onPress, variante = "primario", desabilitado }: Props) {
  const claro = variante === "secundario";
  return (
    <Pressable
      onPress={onPress}
      disabled={desabilitado}
      className={`rounded-xl p-4 active:opacity-80 ${FUNDO[variante]} ${desabilitado ? "opacity-50" : ""}`}
    >
      <Text className={`text-center font-semibold ${claro ? "text-neutral-900 dark:text-neutral-100" : "text-white"}`}>
        {titulo}
      </Text>
    </Pressable>
  );
}
