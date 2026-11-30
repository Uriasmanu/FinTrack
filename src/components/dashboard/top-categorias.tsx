import { Text, View } from "react-native";
import { Cartao } from "@/components/cartao";
import { formatarMoeda } from "@/lib/calculos";
import type { Periodo } from "@/lib/periodo";
import { topCategoriasDespesa } from "@/lib/resumo-mensal";
import type { Categoria, Transacao } from "@/types";

type Props = { transacoes: Transacao[]; categorias: Categoria[]; periodo: Periodo };

export function TopCategorias({ transacoes, categorias, periodo }: Props) {
  const top = topCategoriasDespesa(transacoes, categorias, periodo);

  return (
    <Cartao>
      <Text className="text-sm text-neutral-500 dark:text-neutral-400">Top categorias</Text>
      {top.length === 0 ? (
        <Text className="text-neutral-500">Nenhuma despesa no mês</Text>
      ) : (
        top.map((c) => (
          <View key={c.categoriaId} className="gap-1">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <View style={{ backgroundColor: c.cor }} className="h-3 w-3 rounded-full" />
                <Text className="text-neutral-900 dark:text-neutral-100">{c.nome}</Text>
              </View>
              <Text className="text-neutral-900 dark:text-neutral-100">
                {formatarMoeda(c.valor)} · {c.percentual.toFixed(0)}%
              </Text>
            </View>
            <View className="h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
              <View style={{ width: `${c.percentual}%`, backgroundColor: c.cor }} className="h-2" />
            </View>
          </View>
        ))
      )}
    </Cartao>
  );
}
