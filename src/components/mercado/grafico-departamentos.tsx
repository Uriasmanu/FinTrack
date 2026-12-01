import { Text, View } from "react-native";
import { formatarMoeda } from "@/lib/calculos";
import type { GastoDepartamento } from "@/lib/mercado-graficos";
import { useCores } from "@/tema";

const DEPARTAMENTO_ALERTA = "doces-besteiras";

export function GraficoDepartamentos({ itens }: { itens: GastoDepartamento[] }) {
  const cores = useCores();
  if (itens.length === 0) return <Text className="text-sm text-suave">Sem compras neste mês.</Text>;
  const maior = Math.max(...itens.map((i) => i.valor));

  return (
    <View className="gap-2.5">
      {itens.map((i) => {
        const cor = i.departamentoId === DEPARTAMENTO_ALERTA ? cores.despesa : cores.marca;
        return (
          <View key={i.departamentoId ?? "sem"} className="gap-1">
            <View className="flex-row justify-between">
              <Text className="flex-1 text-sm text-texto" numberOfLines={1}>
                {i.rotulo}
              </Text>
              <Text className="text-sm text-suave">
                {formatarMoeda(i.valor)} · {Math.round(i.percentual)}%
              </Text>
            </View>
            <View className="h-2.5 overflow-hidden rounded-full bg-elevada">
              <View style={{ width: `${(i.valor / maior) * 100}%`, backgroundColor: cor }} className="h-full rounded-full" />
            </View>
          </View>
        );
      })}
    </View>
  );
}
