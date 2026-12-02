import { Switch, Text, View } from "react-native";
import { useCores } from "@/tema";

type Props = {
  rotulo: string;
  valor: boolean;
  onChange: (valor: boolean) => void;
};

/** Thumb muda de cor por estado (suave/marcaSobre), não só o track, para diferenciar ligado de desligado no modo escuro. */
export function Interruptor({ rotulo, valor, onChange }: Props) {
  const cores = useCores();
  return (
    <View className="flex-row items-center justify-between rounded-2xl border border-borda bg-superficie px-4 py-3">
      <Text className="text-base text-texto">{rotulo}</Text>
      <Switch
        value={valor}
        onValueChange={onChange}
        trackColor={{ false: cores.elevada, true: cores.marca }}
        thumbColor={valor ? cores.marcaSobre : cores.suave}
        ios_backgroundColor={cores.elevada}
      />
    </View>
  );
}
