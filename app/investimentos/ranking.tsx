import { Text, View } from "react-native";
import { RolagemSegura } from "@/components/pagina";
import { rankingPorDy } from "@/lib/calculos-fii";
import { useFinanceStore } from "@/stores/useFinanceStore";

export default function RankingDy() {
  const dados = useFinanceStore((s) => s.dados);
  if (!dados) return null;

  const ranking = rankingPorDy(dados.ativosFii.filter((a) => a.ativo));
  const maiorDy = ranking[0]?.dy ?? 0;

  return (
    <RolagemSegura contentContainerClassName="gap-3 p-4">
      {ranking.length === 0 ? (
        <Text className="py-6 text-center text-suave">Cadastre um ativo com dividendo esperado para ver o ranking.</Text>
      ) : (
        <>
          <Text className="text-xs font-bold uppercase text-suave">Ranking por DY</Text>
          <Text className="text-xs leading-5 text-suave">
            DY (Dividend Yield) mostra quanto o ativo paga de dividendos em relação ao preço da cota. Aqui é o último dividendo por
            cota ÷ preço atual × 12 meses, em %.
          </Text>
          {ranking.map(({ ativo, dy }, i) => (
            <View
              key={ativo.id}
              className="flex-row items-center gap-3 rounded-[14px] border border-borda bg-superficie px-3.5 py-[11px]"
            >
              <Text className="w-[18px] text-[12.5px] font-extrabold text-suave">{i + 1}</Text>
              <Text className="flex-1 text-[13px] font-bold text-texto">{ativo.ticker}</Text>
              <View className="h-[7px] overflow-hidden rounded bg-elevada" style={{ flex: 1.6 }}>
                <View className="h-full bg-marca" style={{ width: `${maiorDy > 0 ? (dy / maiorDy) * 100 : 0}%` }} />
              </View>
              <Text className="w-12 text-right text-xs font-bold text-receita">{dy.toFixed(1).replace(".", ",")}%</Text>
            </View>
          ))}
        </>
      )}
    </RolagemSegura>
  );
}
