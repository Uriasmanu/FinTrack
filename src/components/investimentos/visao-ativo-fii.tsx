import type { ComponentProps, ReactNode } from "react";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ModalFormulario } from "@/components/modal-formulario";
import { alertar, confirmar } from "@/components/confirmacao";
import { CartaoAtivoFii } from "@/components/investimentos/cartao-ativo-fii";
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
import type { AtivoFii, CompraFii } from "@/types";

type Props = {
  ativo: AtivoFii;
  onFechar: () => void;
  onComprar: () => void;
  onRegistrarDividendo: () => void;
  onEditar: () => void;
  onExcluir: () => void;
  onEditarDividendoEsperado: (valorPorCota: number) => Promise<void>;
  onEditarPrecoAtual: (precoCota: number) => Promise<void>;
  onEditarCompra: (compra: CompraFii) => void;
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
  onEditarDividendoEsperado,
  onEditarPrecoAtual,
  onEditarCompra,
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
      void alertar("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  async function excluirDividendo(id: string) {
    if (!(await confirmar("Excluir dividendo", "A receita ligada a ele, se houver, também será removida.", "Excluir"))) return;
    try {
      await onExcluirDividendo(id);
    } catch {
      void alertar("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  const compras = [...ativo.compras].sort((a, b) => b.data.localeCompare(a.data));
  const dividendos = [...ativo.dividendos].sort((a, b) => b.competencia.localeCompare(a.competencia));

  function renderizarLinha(key: string, conteudo: ReactNode, ehUltima: boolean) {
    return (
      <View key={key}>
        <View className="flex-row items-center justify-between py-3">{conteudo}</View>
        {ehUltima ? null : <DivisorPontilhado />}
      </View>
    );
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <View className="flex-row items-center justify-between">
        <Pressable
          onPress={onFechar}
          className="h-9 w-9 items-center justify-center rounded-full border border-borda bg-superficie active:opacity-80"
        >
          <Ionicons name="arrow-back" size={18} color={cores.texto} />
        </Pressable>
        <Text className="rounded-full bg-elevada px-4 py-1.5 text-sm font-bold uppercase text-white">
          {rotuloSegmentoFii(ativo.segmento)}
        </Text>
      </View>

      <View>
        <Text className="text-4xl font-bold tracking-tight text-texto">{ativo.ticker}</Text>
        <Text className="text-base text-suave">
          Cota atual <Text className="font-bold text-texto">{preco === null ? "—" : formatarMoeda(preco)}</Text> · {cotas} cota(s)
        </Text>
      </View>

      <View className="flex-row gap-2">
        <View
          className="rounded-[20px] border border-borda bg-superficie p-6"
          style={{ flex: 6 }}
        >
          <View>
            <Text className="text-sm text-suave">Posição</Text>
            <Text className="text-3xl font-bold" style={{ color: ativo.precoAtualCotaDaApi ? cores.azul : cores.texto }}>
              {posicao === null ? "não informada" : formatarMoeda(posicao)}
            </Text>
          </View>
          <View style={{ marginTop: 16 }}>
            <GraficoFii pontos={pontos} />
          </View>
        </View>
        <View className="gap-2" style={{ flex: 4 }}>
          <View className="flex-1 gap-1.5 rounded-[20px] border border-borda bg-superficie p-4">
            <Text className="text-sm text-suave">DY anual</Text>
            <Text className="text-2xl font-bold text-texto">{dy === null ? "—" : `${dy.toFixed(1)}%`}</Text>
          </View>
          <View className="flex-1 gap-1.5 rounded-[20px] border border-borda bg-superficie p-4">
            <Text className="text-sm text-suave">Dividendo esperado</Text>
            <Text className="text-2xl font-bold text-texto">{formatarMoeda(dividendoEsperadoTotal(ativo))}</Text>
          </View>
        </View>
      </View>

      <View className="flex-row gap-2">
        <AcaoRapida icone="add-circle-outline" rotulo="Comprar" onPress={onComprar} />
        <AcaoRapida icone="cash-outline" rotulo="Dividendo" onPress={onRegistrarDividendo} />
        <AcaoRapida icone="create-outline" rotulo="Editar" onPress={onEditar} />
        <AcaoRapida icone="trash-outline" rotulo="Excluir" onPress={onExcluir} cor={cores.despesa} />
      </View>

      <CartaoAtivoFii
        key={ativo.id}
        ativo={ativo}
        onEditarDividendoEsperado={onEditarDividendoEsperado}
        onEditarPrecoAtual={onEditarPrecoAtual}
      />

      <View className="flex-row gap-2">
        <AbaCompacta rotulo="Compras" ativa={aba === "compras"} onPress={() => setAba("compras")} />
        <AbaCompacta rotulo="Dividendos" ativa={aba === "dividendos"} onPress={() => setAba("dividendos")} />
      </View>

      {aba === "compras" ? (
        compras.length === 0 ? (
          <Text className="text-sm text-suave">Nenhuma compra registrada.</Text>
        ) : (
          compras.map((c, i) =>
            renderizarLinha(
              c.id,
              <>
                <View>
                  <Text className="text-base text-texto">{c.quantidadeCotas} cota(s)</Text>
                  <Text className="text-sm text-suave">{formatarData(c.data)}</Text>
                </View>
                <View className="flex-row items-center gap-3">
                  <Text className="text-base font-bold text-texto">
                    {c.precoCota === null ? "preço não informado" : formatarMoeda(c.precoCota * c.quantidadeCotas)}
                  </Text>
                  <Pressable onPress={() => onEditarCompra(c)} accessibilityLabel="Editar compra">
                    <Ionicons name="create-outline" size={18} color={cores.suave} />
                  </Pressable>
                  <Pressable onPress={() => void excluirCompra(c.id)}>
                    <Ionicons name="trash-outline" size={18} color={cores.suave} />
                  </Pressable>
                </View>
              </>,
              i === compras.length - 1
            )
          )
        )
      ) : dividendos.length === 0 ? (
        <Text className="text-sm text-suave">Nenhum dividendo registrado.</Text>
      ) : (
        dividendos.map((d, i) =>
          renderizarLinha(
            d.id,
            <>
              <View>
                <Text className="text-base text-texto">{d.competencia}</Text>
                <Text className="text-sm text-suave">{formatarMoeda(d.valorPorCota)}/cota · {formatarData(d.dataRecebimento)}</Text>
              </View>
              <View className="flex-row items-center gap-3">
                <Text className="text-base font-bold text-receita">{formatarMoeda(d.valorPorCota * cotas)}</Text>
                <Pressable onPress={() => void excluirDividendo(d.id)}>
                  <Ionicons name="trash-outline" size={18} color={cores.suave} />
                </Pressable>
              </View>
            </>,
            i === dividendos.length - 1
          )
        )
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
      className="flex-1 items-center gap-1.5 rounded-2xl border border-borda bg-superficie py-4 active:opacity-80"
    >
      <Ionicons name={icone} size={24} color={corFinal} />
      <Text className="text-xs font-bold" style={{ color: corFinal }}>
        {rotulo}
      </Text>
    </Pressable>
  );
}

function AbaCompacta({ rotulo, ativa, onPress }: { rotulo: string; ativa: boolean; onPress: () => void }) {
  const cores = useCores();
  return (
    <Pressable
      onPress={onPress}
      className={`rounded-full border px-4 py-2 active:opacity-80 ${ativa ? "" : "border-borda bg-superficie"}`}
      style={ativa ? { borderColor: cores.texto, backgroundColor: cores.texto } : undefined}
    >
      <Text
        className={`text-sm font-bold ${ativa ? "" : "text-suave"}`}
        style={ativa ? { color: cores.fundo } : undefined}
      >
        {rotulo}
      </Text>
    </Pressable>
  );
}

function DivisorPontilhado() {
  const cores = useCores();
  return (
    <View className="flex-row flex-wrap overflow-hidden" style={{ height: 1, gap: 4 }}>
      {Array.from({ length: 60 }).map((_, i) => (
        <View key={i} style={{ width: 3, height: 1, backgroundColor: cores.borda }} />
      ))}
    </View>
  );
}
