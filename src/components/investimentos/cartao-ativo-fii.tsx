import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Cartao } from "@/components/cartao";
import {
  dividendoEsperadoPorCota as calcularDividendoEsperadoPorCota,
  precoMedioCota,
  quantidadeCotasAtual,
  ultimoDividendoPorCota,
  variacaoDividendo,
  variacaoPrecoCota,
} from "@/lib/calculos-fii";
import { classeVariacaoFii, rotuloSegmentoFii, textoVariacaoFii } from "@/lib/fii-formato";
import { formatarMoeda } from "@/lib/calculos";
import { valorDigitado } from "@/lib/validacao";
import type { AtivoFii } from "@/types";

type Props = {
  ativo: AtivoFii;
  onPress: () => void;
  onEditarDividendoEsperado: (valorPorCota: number) => Promise<void>;
};

export function CartaoAtivoFii({ ativo, onPress, onEditarDividendoEsperado }: Props) {
  const cotas = quantidadeCotasAtual(ativo);
  const preco = precoMedioCota(ativo);
  const ultimoDividendo = ultimoDividendoPorCota(ativo);
  const [valorEsperado, setValorEsperado] = useState(() => String(calcularDividendoEsperadoPorCota(ativo)).replace(".", ","));
  const valorEsperadoNumero = valorDigitado(valorEsperado);
  const totalEsperado = Number.isFinite(valorEsperadoNumero) && valorEsperadoNumero >= 0 ? valorEsperadoNumero * cotas : 0;

  function salvarValorEsperado() {
    const valor = valorDigitado(valorEsperado);
    if (!Number.isFinite(valor) || valor < 0) {
      setValorEsperado(String(calcularDividendoEsperadoPorCota(ativo)).replace(".", ","));
      return;
    }
    void onEditarDividendoEsperado(valor);
  }

  return (
    <Pressable onPress={onPress} className="active:opacity-80">
      <Cartao>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Text className="text-base font-semibold text-texto">{ativo.ticker}</Text>
            <Text className="rounded-full bg-elevada px-2 py-0.5 text-[10px] font-semibold uppercase text-suave">
              {rotuloSegmentoFii(ativo.segmento)}
            </Text>
          </View>
          <Text className="text-xs text-suave">{cotas} cota(s)</Text>
        </View>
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
        <View className="flex-row items-center justify-between border-t border-borda pt-2">
          <View className="flex-row items-center gap-2">
            <Text className="text-xs text-suave">Dividendo esperado/cota R$</Text>
            <TextInput
              value={valorEsperado}
              onChangeText={setValorEsperado}
              onBlur={salvarValorEsperado}
              onSubmitEditing={salvarValorEsperado}
              keyboardType="decimal-pad"
              className="rounded-xl border border-borda bg-superficie px-2 py-1 text-xs text-texto"
              style={{ minWidth: 56 }}
            />
          </View>
          <Text className="text-sm font-bold text-receita">{formatarMoeda(totalEsperado)}</Text>
        </View>
      </Cartao>
    </Pressable>
  );
}
