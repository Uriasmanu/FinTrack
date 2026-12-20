import { Text, View } from "react-native";
import { RolagemSegura } from "@/components/pagina";
import { rankingPorDy, variacaoDividendo } from "@/lib/calculos-fii";
import { classeVariacaoFii, textoVariacaoFii } from "@/lib/fii-formato";
import { useFinanceStore } from "@/stores/useFinanceStore";

const ESTILO_SINAL = {
  firme: { borda: "border-receita", barra: "bg-receita", texto: "text-receita" },
  cautela: { borda: "border-despesa", barra: "bg-despesa", texto: "text-despesa" },
  semHistorico: { borda: "border-alerta", barra: "bg-alerta", texto: "text-alerta" },
} as const;

function sinalDoDividendo(tipo: ReturnType<typeof variacaoDividendo>["tipo"]): keyof typeof ESTILO_SINAL {
  if (tipo === "subiu" || tipo === "estavel") return "firme";
  if (tipo === "desceu") return "cautela";
  return "semHistorico";
}

function Legenda({ cor, texto }: { cor: string; texto: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <View className={`h-2 w-2 rounded-full ${cor}`} />
      <Text className="text-xs text-suave">{texto}</Text>
    </View>
  );
}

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
          <Text className="text-xs leading-5 text-suave">
            Para decidir um aporte, olhe os dois juntos: DY alto com dividendo estável ou subindo é mais confiável do que DY alto
            com dividendo caindo, que pode ser só um mês atípico ou a cota que desvalorizou.
          </Text>
          <View className="gap-1">
            <Legenda cor="bg-receita" texto="Dividendo estável ou subindo" />
            <Legenda cor="bg-despesa" texto="Dividendo caindo: cautela" />
            <Legenda cor="bg-alerta" texto="Sem histórico suficiente" />
          </View>
          {ranking.map(({ ativo, dy }, i) => {
            const variacao = variacaoDividendo(ativo);
            const estilo = ESTILO_SINAL[sinalDoDividendo(variacao.tipo)];
            return (
            <View key={ativo.id} className={`gap-1.5 rounded-[14px] border bg-superficie px-3.5 py-[11px] ${estilo.borda}`}>
              <View className="flex-row items-center gap-3">
                <Text className="w-[18px] text-[12.5px] font-extrabold text-suave">{i + 1}</Text>
                <Text className="flex-1 text-[13px] font-bold text-texto">{ativo.ticker}</Text>
                <View className="h-[7px] overflow-hidden rounded bg-elevada" style={{ flex: 1.6 }}>
                  <View className={`h-full ${estilo.barra}`} style={{ width: `${maiorDy > 0 ? (dy / maiorDy) * 100 : 0}%` }} />
                </View>
                <Text className={`w-12 text-right text-xs font-bold ${estilo.texto}`}>{dy.toFixed(1).replace(".", ",")}%</Text>
              </View>
              <View className="flex-row items-center justify-between pl-[30px]">
                <Text className="text-[11px] text-suave">Dividendo vs mês anterior</Text>
                <Text className={`text-[11px] font-semibold ${classeVariacaoFii(variacao)}`}>
                  {textoVariacaoFii(variacao)}
                </Text>
              </View>
            </View>
            );
          })}
        </>
      )}
    </RolagemSegura>
  );
}
