import type { ComponentProps } from "react";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ModalFormulario } from "@/components/modal-formulario";
import { confirmar } from "@/components/confirmacao";
import { GraficoFii } from "@/components/investimentos/grafico-fii";
import { formatarMoeda, formatarData } from "@/lib/calculos";
import {
  dividendoEsperadoTotal,
  dyAnualAtual,
  precoAtualCota,
  quantidadeCotasAtual,
  serieMensalFii,
  valorPosicao,
} from "@/lib/calculos-fii";
import { rotuloSegmentoFii } from "@/lib/fii-formato";
import { useCores } from "@/tema";
import type { AtivoFii } from "@/types";

type Props = {
  ativo: AtivoFii;
  onFechar: () => void;
  onComprar: () => void;
  onRegistrarDividendo: () => void;
  onEditar: () => void;
  onExcluir: () => void;
  onExcluirCompra: (compraId: string) => Promise<void>;
  onExcluirDividendo: (dividendoId: string) => Promise<void>;
};

type Aba = "compras" | "dividendos";
type NomeIcone = ComponentProps<typeof Ionicons>["name"];

export function VisaoAtivoFii({
  ativo,
  onFechar,
  onComprar,
  onRegistrarDividendo,
  onEditar,
  onExcluir,
  onExcluirCompra,
  onExcluirDividendo,
}: Props) {
  const cores = useCores();
  const [aba, setAba] = useState<Aba>("compras");

  const posicao = valorPosicao(ativo);
  const preco = precoAtualCota(ativo);
  const cotas = quantidadeCotasAtual(ativo);
  const dy = dyAnualAtual(ativo);
  const pontos = serieMensalFii(ativo);

  async function excluirCompra(id: string) {
    if (!(await confirmar("Excluir compra", "A despesa ligada a ela, se houver, também será removida.", "Excluir"))) return;
    try {
      await onExcluirCompra(id);
    } catch {
      Alert.alert("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  async function excluirDividendo(id: string) {
    if (!(await confirmar("Excluir dividendo", "A receita ligada a ele, se houver, também será removida.", "Excluir"))) return;
    try {
      await onExcluirDividendo(id);
    } catch {
      Alert.alert("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  const compras = [...ativo.compras].sort((a, b) => b.data.localeCompare(a.data));
  const dividendos = [...ativo.dividendos].sort((a, b) => b.competencia.localeCompare(a.competencia));

  return (
    <ModalFormulario onFechar={onFechar}>
      <View className="flex-row items-center justify-between">
        <Pressable
          onPress={onFechar}
          className="h-9 w-9 items-center justify-center rounded-full border border-borda bg-superficie active:opacity-80"
        >
          <Ionicons name="arrow-back" size={18} color={cores.texto} />
        </Pressable>
        <Text className="rounded-full bg-elevada px-2 py-0.5 text-[10px] font-semibold uppercase text-suave">
          {rotuloSegmentoFii(ativo.segmento)}
        </Text>
      </View>

      <View>
        <Text className="text-2xl font-bold tracking-tight text-texto">{ativo.ticker}</Text>
        <Text className="text-xs text-suave">
          Cota atual <Text className="font-semibold text-texto">{preco === null ? "—" : formatarMoeda(preco)}</Text> · {cotas} cota(s)
        </Text>
      </View>

      <View className="flex-row gap-2">
        <View className="flex-1 justify-between gap-3 rounded-[20px] border border-borda bg-superficie p-4">
          <View>
            <Text className="text-xs text-suave">Posição</Text>
            <Text className="text-2xl font-bold" style={{ color: ativo.precoAtualCotaDaApi ? cores.azul : cores.texto }}>
              {posicao === null ? "não informada" : formatarMoeda(posicao)}
            </Text>
          </View>
          <GraficoFii pontos={pontos} />
        </View>
        <View className="gap-2">
          <View className="flex-1 justify-center gap-1 rounded-[20px] border border-borda bg-superficie p-3">
            <Text className="text-xs text-suave">DY anual</Text>
            <Text className="text-lg font-bold text-texto">{dy === null ? "—" : `${dy.toFixed(1)}%`}</Text>
          </View>
          <View className="flex-1 justify-center gap-1 rounded-[20px] border border-borda bg-superficie p-3">
            <Text className="text-xs text-suave">Dividendo esperado</Text>
            <Text className="text-lg font-bold text-texto">{formatarMoeda(dividendoEsperadoTotal(ativo))}</Text>
          </View>
        </View>
      </View>

      <View className="flex-row gap-2">
        <AcaoRapida icone="add-circle-outline" rotulo="Comprar" onPress={onComprar} />
        <AcaoRapida icone="cash-outline" rotulo="Dividendo" onPress={onRegistrarDividendo} />
        <AcaoRapida icone="create-outline" rotulo="Editar" onPress={onEditar} />
        <AcaoRapida icone="trash-outline" rotulo="Excluir" onPress={onExcluir} cor={cores.despesa} />
      </View>

      <View className="flex-row gap-2">
        <AbaCompacta rotulo="Compras" ativa={aba === "compras"} onPress={() => setAba("compras")} />
        <AbaCompacta rotulo="Dividendos" ativa={aba === "dividendos"} onPress={() => setAba("dividendos")} />
      </View>

      {aba === "compras" ? (
        compras.length === 0 ? (
          <Text className="text-sm text-suave">Nenhuma compra registrada.</Text>
        ) : (
          compras.map((c) => (
            <View key={c.id} className="flex-row items-center justify-between border-b border-dashed border-borda py-2">
              <View>
                <Text className="text-sm text-texto">{c.quantidadeCotas} cota(s)</Text>
                <Text className="text-xs text-suave">{formatarData(c.data)}</Text>
              </View>
              <View className="flex-row items-center gap-3">
                <Text className="text-sm font-bold text-texto">
                  {c.precoCota === null ? "preço não informado" : formatarMoeda(c.precoCota * c.quantidadeCotas)}
                </Text>
                <Pressable onPress={() => void excluirCompra(c.id)}>
                  <Ionicons name="trash-outline" size={16} color={cores.suave} />
                </Pressable>
              </View>
            </View>
          ))
        )
      ) : dividendos.length === 0 ? (
        <Text className="text-sm text-suave">Nenhum dividendo registrado.</Text>
      ) : (
        dividendos.map((d) => (
          <View key={d.id} className="flex-row items-center justify-between border-b border-dashed border-borda py-2">
            <View>
              <Text className="text-sm text-texto">{d.competencia}</Text>
              <Text className="text-xs text-suave">{formatarMoeda(d.valorPorCota)}/cota · {formatarData(d.dataRecebimento)}</Text>
            </View>
            <View className="flex-row items-center gap-3">
              <Text className="text-sm font-bold text-receita">{formatarMoeda(d.valorPorCota * cotas)}</Text>
              <Pressable onPress={() => void excluirDividendo(d.id)}>
                <Ionicons name="trash-outline" size={16} color={cores.suave} />
              </Pressable>
            </View>
          </View>
        ))
      )}
    </ModalFormulario>
  );
}

function AcaoRapida({
  icone,
  rotulo,
  onPress,
  cor,
}: {
  icone: NomeIcone;
  rotulo: string;
  onPress: () => void;
  cor?: string;
}) {
  const cores = useCores();
  const corFinal = cor ?? cores.texto;
  return (
    <Pressable
      onPress={onPress}
      className="flex-1 items-center gap-1 rounded-2xl border border-borda bg-superficie py-3 active:opacity-80"
    >
      <Ionicons name={icone} size={18} color={corFinal} />
      <Text className="text-[10px] font-bold" style={{ color: corFinal }}>
        {rotulo}
      </Text>
    </Pressable>
  );
}

function AbaCompacta({ rotulo, ativa, onPress }: { rotulo: string; ativa: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      className={`rounded-full border px-3 py-1.5 active:opacity-80 ${ativa ? "border-texto bg-texto" : "border-borda bg-superficie"}`}
    >
      <Text className={`text-xs font-bold ${ativa ? "text-fundo" : "text-suave"}`}>{rotulo}</Text>
    </Pressable>
  );
}
