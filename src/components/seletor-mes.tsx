import { Pressable, Text, View } from "react-native";
import { navegarMes, nomeDoMes, periodoDe, type Periodo } from "@/lib/periodo";
import { hojeISO } from "@/lib/datas";

type Props = { periodo: Periodo; onChange: (p: Periodo) => void };

export function SeletorMes({ periodo, onChange }: Props) {
  const atual = periodoDe(hojeISO());
  const ehMesAtual = atual.mes === periodo.mes && atual.ano === periodo.ano;

  return (
    <View className="flex-row items-center justify-between">
      <Pressable onPress={() => onChange(navegarMes(periodo, -1))} className="p-3">
        <Text className="text-xl text-neutral-900 dark:text-neutral-100">‹</Text>
      </Pressable>
      <View className="items-center">
        <Text className="text-lg font-bold text-neutral-900 dark:text-neutral-100">
          {nomeDoMes(periodo.mes)} {periodo.ano}
        </Text>
        {!ehMesAtual ? (
          <Pressable onPress={() => onChange(atual)}>
            <Text className="text-xs text-blue-600">Hoje</Text>
          </Pressable>
        ) : null}
      </View>
      <Pressable onPress={() => onChange(navegarMes(periodo, 1))} className="p-3">
        <Text className="text-xl text-neutral-900 dark:text-neutral-100">›</Text>
      </Pressable>
    </View>
  );
}
