import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { navegarMes, nomeDoMes, periodoDe, type Periodo } from "@/lib/periodo";
import { hojeISO } from "@/lib/datas";
import { useCores } from "@/tema";

type Props = { periodo: Periodo; onChange: (p: Periodo) => void };

export function SeletorMes({ periodo, onChange }: Props) {
  const cores = useCores();
  const atual = periodoDe(hojeISO());
  const ehMesAtual = atual.mes === periodo.mes && atual.ano === periodo.ano;

  return (
    <View className="flex-row items-center justify-between">
      <Pressable
        onPress={() => onChange(navegarMes(periodo, -1))}
        accessibilityLabel="Mês anterior"
        className="h-10 w-10 items-center justify-center rounded-full border border-borda bg-superficie active:opacity-70"
      >
        <Ionicons name="chevron-back" size={18} color={cores.texto} />
      </Pressable>
      <View className="items-center">
        <Text className="text-lg font-bold text-texto">
          {nomeDoMes(periodo.mes)} {periodo.ano}
        </Text>
        {!ehMesAtual ? (
          <Pressable onPress={() => onChange(atual)}>
            <Text className="text-xs font-semibold text-marca">Voltar para hoje</Text>
          </Pressable>
        ) : null}
      </View>
      <Pressable
        onPress={() => onChange(navegarMes(periodo, 1))}
        accessibilityLabel="Próximo mês"
        className="h-10 w-10 items-center justify-center rounded-full border border-borda bg-superficie active:opacity-70"
      >
        <Ionicons name="chevron-forward" size={18} color={cores.texto} />
      </Pressable>
    </View>
  );
}
