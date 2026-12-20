import { Pressable, Text, View } from "react-native";
import { formatarMoeda } from "@/lib/calculos";
import { posicaoNaFaixa12Meses, precoAtualCota, quantidadeCotasAtual, valorPosicao, variacaoPrecoCota } from "@/lib/calculos-fii";
import { rotuloSegmentoFii } from "@/lib/fii-formato";
import type { AtivoFii } from "@/types";

export function LinhaAtivoFii({ ativo, onPress }: { ativo: AtivoFii; onPress: () => void }) {
  const cotas = quantidadeCotasAtual(ativo);
  const posicao = valorPosicao(ativo);
  const preco = precoAtualCota(ativo);
  const variacao = variacaoPrecoCota(ativo);
  const naFaixa = posicaoNaFaixa12Meses(ativo);

  return (
    <Pressable
      onPress={onPress}
      className="gap-1 rounded-[14px] border border-borda bg-superficie px-3.5 py-[11px] active:opacity-80"
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5">
          <Text className="text-[13.5px] font-extrabold text-texto">{ativo.ticker}</Text>
          <Text className="rounded-full bg-elevada px-2 py-0.5 text-[9px] uppercase text-suave">{rotuloSegmentoFii(ativo.segmento)}</Text>
          {variacao.tipo === "subiu" ? (
            <Text className="rounded-full bg-receita/15 px-2 py-0.5 text-[11px] font-bold text-receita">▲</Text>
          ) : variacao.tipo === "desceu" ? (
            <Text className="rounded-full bg-despesa/15 px-2 py-0.5 text-[11px] font-bold text-despesa">▼</Text>
          ) : null}
        </View>
        <Text className="text-[13px] font-bold text-receita">{posicao === null ? "—" : formatarMoeda(posicao)}</Text>
      </View>
      <Text className="text-[11.5px] text-suave">
        {cotas} cota(s)
        {preco === null ? "" : " · "}
        {preco === null ? null : <Text className="font-bold text-texto">{formatarMoeda(preco)}</Text>}
      </Text>
      {naFaixa !== null && ativo.faixa12Meses ? (
        <View className="mt-1.5">
          <View className="h-1 rounded-full bg-elevada">
            <View
              className="absolute h-2.5 w-2.5 rounded-full bg-receita"
              style={{ top: -3, left: `${naFaixa * 100}%`, marginLeft: -5 }}
            />
          </View>
          <View className="mt-1.5 flex-row justify-between">
            <Text className="text-[10px] text-suave">mín 12m {formatarMoeda(ativo.faixa12Meses.minimo)}</Text>
            <Text className="text-[10px] text-suave">máx 12m {formatarMoeda(ativo.faixa12Meses.maximo)}</Text>
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}
