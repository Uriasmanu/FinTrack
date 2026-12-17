import { Alert, Pressable, Text, View } from "react-native";
import { ModalFormulario } from "@/components/modal-formulario";
import { Botao } from "@/components/botao";
import { confirmar } from "@/components/confirmacao";
import { formatarMoeda, formatarData } from "@/lib/calculos";
import { dyAnualAtual, precoMedioCota, quantidadeCotasAtual, valorPosicao } from "@/lib/calculos-fii";
import { rotuloSegmentoFii } from "@/lib/fii-formato";
import { useCores } from "@/tema";
import type { AtivoFii } from "@/types";

type Props = {
  ativo: AtivoFii;
  onFechar: () => void;
  onExcluirCompra: (compraId: string) => Promise<void>;
  onExcluirDividendo: (dividendoId: string) => Promise<void>;
};

export function DetalheAtivoFii({ ativo, onFechar, onExcluirCompra, onExcluirDividendo }: Props) {
  const cores = useCores();
  const posicao = valorPosicao(ativo);
  const dy = dyAnualAtual(ativo);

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

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">{ativo.ticker}</Text>
      <Text className="text-xs font-semibold uppercase text-suave">{rotuloSegmentoFii(ativo.segmento)}</Text>
      <View className="flex-row justify-between rounded-2xl border border-borda bg-superficie p-4">
        <View>
          <Text className="text-xs text-suave">Posição</Text>
          <Text className="text-lg font-bold" style={{ color: ativo.precoAtualCotaDaApi ? cores.azul : cores.texto }}>
            {posicao === null ? "não informada" : formatarMoeda(posicao)}
          </Text>
        </View>
        <View>
          <Text className="text-xs text-suave">Cotas</Text>
          <Text className="text-lg font-bold text-texto">{quantidadeCotasAtual(ativo)}</Text>
        </View>
        <View>
          <Text className="text-xs text-suave">DY anual</Text>
          <Text className="text-lg font-bold text-texto">{dy === null ? "—" : `${dy.toFixed(1)}%`}</Text>
        </View>
      </View>

      <Text className="text-sm font-semibold text-suave">Compras</Text>
      {ativo.compras.length === 0 ? (
        <Text className="text-sm text-suave">Nenhuma compra registrada.</Text>
      ) : (
        [...ativo.compras]
          .sort((a, b) => b.data.localeCompare(a.data))
          .map((c) => (
            <View key={c.id} className="flex-row items-center justify-between rounded-2xl border border-borda bg-superficie p-3">
              <View>
                <Text className="text-sm text-texto">{formatarData(c.data)} · {c.quantidadeCotas} cota(s)</Text>
                <Text className="text-xs text-suave">{c.precoCota === null ? "preço não informado" : formatarMoeda(c.precoCota)}</Text>
              </View>
              <Pressable onPress={() => void excluirCompra(c.id)}>
                <Text className="text-xs font-semibold text-despesa">Excluir</Text>
              </Pressable>
            </View>
          ))
      )}

      <Text className="text-sm font-semibold text-suave">Dividendos</Text>
      {ativo.dividendos.length === 0 ? (
        <Text className="text-sm text-suave">Nenhum dividendo registrado.</Text>
      ) : (
        [...ativo.dividendos]
          .sort((a, b) => b.competencia.localeCompare(a.competencia))
          .map((d) => (
            <View key={d.id} className="flex-row items-center justify-between rounded-2xl border border-borda bg-superficie p-3">
              <View>
                <View className="flex-row items-center gap-1.5">
                  <Text className="text-sm text-texto">{d.competencia} · {formatarData(d.dataRecebimento)}</Text>
                  {d.daApi ? (
                    <Text className="text-[10px] font-semibold uppercase" style={{ color: cores.azul }}>
                      API
                    </Text>
                  ) : null}
                </View>
                <Text className="text-xs" style={{ color: d.daApi ? cores.azul : cores.suave }}>
                  {formatarMoeda(d.valorPorCota)}/cota · total {formatarMoeda(d.valorPorCota * quantidadeCotasAtual(ativo))}
                </Text>
              </View>
              <Pressable onPress={() => void excluirDividendo(d.id)}>
                <Text className="text-xs font-semibold text-despesa">Excluir</Text>
              </Pressable>
            </View>
          ))
      )}

      <Botao titulo="Fechar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
