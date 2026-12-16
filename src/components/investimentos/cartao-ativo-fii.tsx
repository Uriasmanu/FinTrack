import { Pressable, Text, View } from "react-native";
import { Cartao } from "@/components/cartao";
import {
  precoMedioCota,
  quantidadeCotasAtual,
  ultimoDividendoPorCota,
  variacaoDividendo,
  variacaoPrecoCota,
} from "@/lib/calculos-fii";
import { classeVariacaoFii, textoVariacaoFii } from "@/lib/fii-formato";
import { formatarMoeda } from "@/lib/calculos";
import type { AtivoFii } from "@/types";

export function CartaoAtivoFii({ ativo, onPress }: { ativo: AtivoFii; onPress: () => void }) {
  const cotas = quantidadeCotasAtual(ativo);
  const preco = precoMedioCota(ativo);
  const ultimoDividendo = ultimoDividendoPorCota(ativo);

  return (
    <Pressable onPress={onPress} className="active:opacity-80">
      <Cartao>
        <View className="flex-row items-center justify-between">
          <Text className="text-base font-semibold text-texto">{ativo.ticker}</Text>
          <Text className="text-xs text-suave">{cotas} cota(s)</Text>
        </View>
        <Text className="text-sm text-suave" numberOfLines={1}>
          {ativo.nome}
        </Text>
        <View className="flex-row items-center justify-between">
          <Text className="text-lg font-bold text-texto">
            {preco === null ? "preço não informado" : formatarMoeda(preco)}
          </Text>
          <Text className={`text-xs font-semibold ${classeVariacaoFii(variacaoPrecoCota(ativo))}`}>
            {textoVariacaoFii(variacaoPrecoCota(ativo))}
          </Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="text-xs text-suave">
            {ultimoDividendo ? `Último dividendo: ${formatarMoeda(ultimoDividendo.valorPorCota)}/cota` : "Sem dividendo registrado"}
          </Text>
          <Text className={`text-xs font-semibold ${classeVariacaoFii(variacaoDividendo(ativo))}`}>
            {textoVariacaoFii(variacaoDividendo(ativo))}
          </Text>
        </View>
      </Cartao>
    </Pressable>
  );
}
