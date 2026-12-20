import { Pressable, Text, View } from "react-native";
import { formatarMoeda } from "@/lib/calculos";
import { precoAtualCota, quantidadeCotasAtual, valorPosicao, variacaoPrecoCota } from "@/lib/calculos-fii";
import { rotuloSegmentoFii } from "@/lib/fii-formato";
import type { AtivoFii } from "@/types";

export function LinhaAtivoFii({ ativo, onPress }: { ativo: AtivoFii; onPress: () => void }) {
  const cotas = quantidadeCotasAtual(ativo);
  const posicao = valorPosicao(ativo);
  const preco = precoAtualCota(ativo);
  const variacao = variacaoPrecoCota(ativo);

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between rounded-[14px] border border-borda bg-superficie px-3.5 py-[11px] active:opacity-80"
    >
      <View className="flex-row items-center gap-2.5">
        <Text className="text-[13.5px] font-extrabold text-texto">{ativo.ticker}</Text>
        <Text className="rounded-full bg-elevada px-2 py-0.5 text-[9px] uppercase text-suave">{rotuloSegmentoFii(ativo.segmento)}</Text>
        {variacao.tipo === "subiu" ? (
          <Text className="rounded-full bg-receita/15 px-2 py-0.5 text-[11px] font-bold text-receita">▲</Text>
        ) : variacao.tipo === "desceu" ? (
          <Text className="rounded-full bg-despesa/15 px-2 py-0.5 text-[11px] font-bold text-despesa">▼</Text>
        ) : null}
      </View>
      <View className="items-end">
        <Text className="text-[11.5px] text-suave">{cotas} cota(s){preco === null ? "" : ` · ${formatarMoeda(preco)}/cota`}</Text>
        <Text className="text-[13px] font-bold text-receita">{posicao === null ? "—" : formatarMoeda(posicao)}</Text>
      </View>
    </Pressable>
  );
}
