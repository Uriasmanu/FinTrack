import { Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { Cartao } from "@/components/cartao";
import { ModalFormulario } from "@/components/modal-formulario";
import { GraficoFii } from "@/components/investimentos/grafico-fii";
import { formatarMoeda } from "@/lib/calculos";
import { dyAnualAtual, quantidadeCotasAtual, serieMensalFii, valorPosicao } from "@/lib/calculos-fii";
import { rotuloSegmentoFii } from "@/lib/fii-formato";
import { useCores } from "@/tema";
import type { AtivoFii } from "@/types";

type Props = {
  ativo: AtivoFii;
  onFechar: () => void;
  onComprar: () => void;
  onRegistrarDividendo: () => void;
  onEditar: () => void;
  onVerHistorico: () => void;
  onExcluir: () => void;
};

export function VisaoAtivoFii({ ativo, onFechar, onComprar, onRegistrarDividendo, onEditar, onVerHistorico, onExcluir }: Props) {
  const cores = useCores();
  const posicao = valorPosicao(ativo);
  const dy = dyAnualAtual(ativo);
  const pontos = serieMensalFii(ativo);

  return (
    <ModalFormulario onFechar={onFechar}>
      <View className="flex-row items-center gap-2">
        <Text className="text-2xl font-bold tracking-tight text-texto">{ativo.ticker}</Text>
        <Text className="rounded-full bg-elevada px-2 py-0.5 text-[10px] font-semibold uppercase text-suave">
          {rotuloSegmentoFii(ativo.segmento)}
        </Text>
      </View>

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

      <Cartao>
        <GraficoFii pontos={pontos} />
      </Cartao>

      <Botao titulo="Comprar cotas" onPress={onComprar} />
      <Botao titulo="Registrar dividendo" variante="secundario" onPress={onRegistrarDividendo} />
      <Botao titulo="Ver histórico" variante="secundario" onPress={onVerHistorico} />
      <Botao titulo="Editar" variante="secundario" onPress={onEditar} />
      <Botao titulo="Excluir" variante="perigo" onPress={onExcluir} />
      <Botao titulo="Fechar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
