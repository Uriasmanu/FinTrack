import { Pressable, Text } from "react-native";

type Props = {
  titulo: string;
  onPress: () => void;
  variante?: "primario" | "secundario" | "perigo";
  desabilitado?: boolean;
};

const FUNDO = {
  primario: "bg-marca",
  secundario: "bg-elevada",
  perigo: "bg-despesa",
};

const TEXTO = {
  primario: "text-marca-sobre",
  secundario: "text-texto",
  perigo: "text-white",
};

export function Botao({ titulo, onPress, variante = "primario", desabilitado }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desabilitado}
      className={`rounded-2xl px-4 py-4 active:opacity-80 ${FUNDO[variante]} ${desabilitado ? "opacity-50" : ""}`}
    >
      <Text className={`text-center text-base font-bold ${TEXTO[variante]}`}>{titulo}</Text>
    </Pressable>
  );
}
