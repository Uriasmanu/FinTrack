import { Text, View } from "react-native";
import { Cartao } from "@/components/cartao";
import { BolinhaCategoria } from "@/components/icone-categoria";
import { formatarMoeda } from "@/lib/calculos";
import type { Periodo } from "@/lib/periodo";
import { topCategoriasDespesa } from "@/lib/resumo-mensal";
import type { Categoria, Transacao } from "@/types";

type Props = { transacoes: Transacao[]; categorias: Categoria[]; periodo: Periodo };

export function TopCategorias({ transacoes, categorias, periodo }: Props) {
  const top = topCategoriasDespesa(transacoes, categorias, periodo);
  const somaPercentual = top.reduce((total, c) => total + c.percentual, 0);

  return (
    <Cartao>
      <Text className="text-sm font-semibold text-suave">Para onde foi o dinheiro</Text>
      {top.length === 0 ? (
        <Text className="text-suave">Nenhuma despesa no mês</Text>
      ) : (
        <>
          <View className="my-1 h-2.5 flex-row gap-0.5 overflow-hidden rounded-full">
            {top.map((c) => (
              <View key={c.categoriaId} style={{ flex: c.percentual, backgroundColor: c.cor }} />
            ))}
            {somaPercentual < 99.5 ? <View style={{ flex: 100 - somaPercentual }} className="bg-elevada" /> : null}
          </View>
          {top.map((c) => (
            <View key={c.categoriaId} className="flex-row items-center gap-3 py-1.5">
              <BolinhaCategoria cor={c.cor} icone={categorias.find((x) => x.id === c.categoriaId)?.icone} />
              <View className="flex-1">
                <Text className="font-semibold text-texto" numberOfLines={1}>
                  {c.nome}
                </Text>
                <Text className="text-xs text-suave">{c.percentual.toFixed(0)}% das despesas</Text>
              </View>
              <Text className="font-semibold text-texto">{formatarMoeda(c.valor)}</Text>
            </View>
          ))}
        </>
      )}
    </Cartao>
  );
}
