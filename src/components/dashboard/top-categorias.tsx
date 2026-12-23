import { Text, View } from "react-native";
import { formatarMoeda } from "@/lib/calculos";
import type { Periodo } from "@/lib/periodo";
import { topCategoriasDespesa } from "@/lib/resumo-mensal";
import type { Categoria, Transacao } from "@/types";

type Props = { transacoes: Transacao[]; categorias: Categoria[]; periodo: Periodo };

export function TopCategorias({ transacoes, categorias, periodo }: Props) {
  const top = topCategoriasDespesa(transacoes, categorias, periodo, Infinity);

  return (
    <View>
      <Text className="mb-3.5 text-sm font-bold text-texto">Para onde foi o dinheiro</Text>
      {top.length === 0 ? (
        <Text className="py-1 text-[13px] text-suave">Nenhuma despesa no mês</Text>
      ) : (
        top.map((c) => (
          <View key={c.categoriaId}>
            <View className="flex-row items-center justify-between py-1">
              <Text className="flex-1 text-sm font-medium text-texto" numberOfLines={1}>
                {c.nome}
              </Text>
              <Text className="text-xs text-suave">
                {formatarMoeda(c.valor)} · {c.percentual > 0 && c.percentual < 1 ? "menos de 1" : c.percentual.toFixed(0)}% das despesas
              </Text>
            </View>
            <View className="mb-2.5 h-1.5 overflow-hidden rounded bg-elevada">
              <View className="h-full rounded" style={{ width: `${c.percentual}%`, backgroundColor: c.cor }} />
            </View>
          </View>
        ))
      )}
    </View>
  );
}
