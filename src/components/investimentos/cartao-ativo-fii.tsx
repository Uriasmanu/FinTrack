import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Cartao } from "@/components/cartao";
import {
  dividendoEsperadoPorCota as calcularDividendoEsperadoPorCota,
  precoAtualCota as calcularPrecoAtualCota,
  quantidadeCotasAtual,
  ultimoDividendoPorCota,
  variacaoDividendo,
  variacaoPrecoCota,
} from "@/lib/calculos-fii";
import { classeVariacaoFii, rotuloSegmentoFii, textoVariacaoFii } from "@/lib/fii-formato";
import { formatarMoeda } from "@/lib/calculos";
import { valorDigitado } from "@/lib/validacao";
import { useCores } from "@/tema";
import type { AtivoFii } from "@/types";

type Props = {
  ativo: AtivoFii;
  onPress?: () => void;
  onEditarDividendoEsperado: (valorPorCota: number) => Promise<void>;
  onEditarPrecoAtual: (precoCota: number) => Promise<void>;
};

function formatarValorEditavel(valor: number | null): string {
  return valor === null ? "" : valor.toFixed(2).replace(".", ",");
}

export function CartaoAtivoFii({ ativo, onPress, onEditarDividendoEsperado, onEditarPrecoAtual }: Props) {
  const cores = useCores();
  const cotas = quantidadeCotasAtual(ativo);
  const ultimoDividendo = ultimoDividendoPorCota(ativo);

  const [valorEsperado, setValorEsperado] = useState(() => formatarValorEditavel(calcularDividendoEsperadoPorCota(ativo)));
  const valorEsperadoNumero = valorDigitado(valorEsperado);
  const totalEsperado = Number.isFinite(valorEsperadoNumero) && valorEsperadoNumero >= 0 ? valorEsperadoNumero * cotas : 0;

  function salvarValorEsperado() {
    const valor = valorDigitado(valorEsperado);
    if (!Number.isFinite(valor) || valor < 0) {
      setValorEsperado(formatarValorEditavel(calcularDividendoEsperadoPorCota(ativo)));
      return;
    }
    void onEditarDividendoEsperado(valor);
  }

  const [precoCota, setPrecoCota] = useState(() => formatarValorEditavel(calcularPrecoAtualCota(ativo)));
  const precoCotaNumero = valorDigitado(precoCota);
  const posicao = Number.isFinite(precoCotaNumero) && precoCotaNumero >= 0 ? precoCotaNumero * cotas : null;

  function salvarPrecoCota() {
    const valor = valorDigitado(precoCota);
    if (!Number.isFinite(valor) || valor < 0) {
      setPrecoCota(formatarValorEditavel(calcularPrecoAtualCota(ativo)));
      return;
    }
    void onEditarPrecoAtual(valor);
  }

  return (
    <Pressable onPress={onPress} disabled={!onPress} className="active:opacity-80">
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
          <View className="flex-row items-center gap-2">
            <Text className="text-xs text-suave">R$</Text>
            <TextInput
              value={precoCota}
              onChangeText={setPrecoCota}
              onBlur={salvarPrecoCota}
              onSubmitEditing={salvarPrecoCota}
              keyboardType="decimal-pad"
              placeholder="preço da cota"
              className="text-lg font-bold"
              style={{ minWidth: 70, color: ativo.precoAtualCotaDaApi ? cores.azul : cores.texto }}
            />
          </View>
          <Text className={`text-xs font-semibold ${classeVariacaoFii(variacaoPrecoCota(ativo))}`}>
            {textoVariacaoFii(variacaoPrecoCota(ativo))}
          </Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="text-xs text-suave">Posição</Text>
          <Text className="text-sm font-bold" style={{ color: ativo.precoAtualCotaDaApi ? cores.azul : cores.texto }}>
            {posicao === null ? "—" : formatarMoeda(posicao)}
          </Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="text-xs" style={{ color: ultimoDividendo?.daApi ? cores.azul : cores.suave }}>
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
