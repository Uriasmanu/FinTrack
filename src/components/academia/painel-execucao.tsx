import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { FolhaSerie } from "@/components/academia/folha-serie";
import { Botao } from "@/components/botao";
import { Cartao } from "@/components/cartao";
import { confirmar } from "@/components/confirmacao";
import { EscolhaProduto } from "@/components/mercado/escolha-produto";
import { aparelhoPorId, CATALOGO_APARELHOS, formatarDuracao, proximaSerie, ROTULOS_GRUPO, ultimaSerie, type AparelhoAcademia } from "@/lib/academia";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";
import type { ExecucaoTreino, SerieAcademia } from "@/types";

type Props = {
  execucao: ExecucaoTreino;
  series: SerieAcademia[];
  aparelhoIdsPlanejados: string[];
};

export function PainelExecucao({ execucao, series, aparelhoIdsPlanejados }: Props) {
  const adicionarAparelhoExecucao = useFinanceStore((s) => s.adicionarAparelhoExecucao);
  const removerAparelhoExecucao = useFinanceStore((s) => s.removerAparelhoExecucao);
  const finalizarExecucaoTreino = useFinanceStore((s) => s.finalizarExecucaoTreino);
  const registrarSerieAcademia = useFinanceStore((s) => s.registrarSerieAcademia);

  const [agora, setAgora] = useState(() => Date.now());
  const [folhaSerie, setFolhaSerie] = useState<AparelhoAcademia | null>(null);
  const [escolhendoAparelho, setEscolhendoAparelho] = useState(false);
  const cores = useCores();

  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const decorridoSegundos = Math.max(0, Math.round((agora - new Date(execucao.inicio).getTime()) / 1000));
  const aparelhosDisponiveis = CATALOGO_APARELHOS.filter((a) => !execucao.aparelhoIds.includes(a.id));
  const aparelhosComSerie = execucao.aparelhoIds.filter((id) => series.some((s) => s.execucaoId === execucao.id && s.aparelhoId === id)).length;

  async function finalizar() {
    if (!(await confirmar("Finalizar treino", "Isso encerra a execução de hoje. As séries registradas continuam no histórico.", "Finalizar"))) return;
    await finalizarExecucaoTreino(execucao.id);
  }

  return (
    <>
      <Cartao>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <View className="h-2 w-2 rounded-full bg-despesa" />
            <Text className="text-sm font-semibold text-suave">Treino em andamento</Text>
          </View>
          {execucao.aparelhoIds.length > 0 ? (
            <Text className="text-xs text-suave">
              {aparelhosComSerie}/{execucao.aparelhoIds.length} com série
            </Text>
          ) : null}
        </View>
        <View className="flex-row items-center justify-center gap-2 py-1">
          <Ionicons name="time-outline" size={28} color={cores.texto} />
          <Text className="text-4xl font-bold tabular-nums text-texto">{formatarDuracao(decorridoSegundos)}</Text>
        </View>
      </Cartao>

      <Cartao>
        {execucao.aparelhoIds.map((id, i) => {
          const aparelho = aparelhoPorId(id);
          if (!aparelho) return null;
          const seriesDoAparelho = series.filter((s) => s.execucaoId === execucao.id && s.aparelhoId === id).length;
          const extra = !aparelhoIdsPlanejados.includes(id);
          return (
            <View key={id} className={`flex-row items-center gap-2 py-2.5 ${i > 0 ? "border-t border-borda" : ""}`}>
              <Pressable onPress={() => setFolhaSerie(aparelho)} className="flex-1 flex-row items-center justify-between active:opacity-70">
                <View className="flex-1">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-base text-texto">{aparelho.nome}</Text>
                    {extra ? (
                      <View className="rounded-full bg-elevada px-2 py-0.5">
                        <Text className="text-[10px] font-semibold text-suave">extra de hoje</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text className="text-xs text-suave">
                    {ROTULOS_GRUPO[aparelho.grupo]} ·{" "}
                    {seriesDoAparelho > 0 ? `${seriesDoAparelho} série${seriesDoAparelho > 1 ? "s" : ""}` : "nenhuma série ainda"}
                  </Text>
                </View>
                <Ionicons name={seriesDoAparelho > 0 ? "checkmark-circle" : "add-circle-outline"} size={22} color={cores.marca} />
              </Pressable>
              <Pressable
                onPress={() => void removerAparelhoExecucao(execucao.id, id)}
                accessibilityLabel={`Remover ${aparelho.nome} do treino de hoje`}
                className="p-1 active:opacity-70"
              >
                <Ionicons name="close-circle-outline" size={20} color={cores.suave} />
              </Pressable>
            </View>
          );
        })}
        {execucao.aparelhoIds.length === 0 ? (
          <Text className="py-2 text-sm text-suave">Nenhum aparelho neste treino. Adicione um abaixo pra começar a registrar.</Text>
        ) : null}
      </Cartao>

      <Botao titulo="+ Adicionar exercício" variante="secundario" onPress={() => setEscolhendoAparelho(true)} />
      <Botao titulo="Finalizar treino" onPress={() => void finalizar()} />

      <EscolhaProduto
        visivel={escolhendoAparelho}
        titulo="Adicionar exercício"
        opcoes={aparelhosDisponiveis.map((a) => ({ valor: a.id, texto: a.nome }))}
        onEscolher={(aparelhoId) => {
          void adicionarAparelhoExecucao(execucao.id, aparelhoId);
          setEscolhendoAparelho(false);
        }}
        onFechar={() => setEscolhendoAparelho(false)}
      />

      {folhaSerie ? (
        <FolhaSerie
          aparelho={folhaSerie}
          treinoId={execucao.treinoId}
          numeroSugerido={proximaSerie(series, execucao.id, folhaSerie.id)}
          ultimaVez={ultimaSerie(series, folhaSerie.id, execucao.id)}
          execucaoId={execucao.id}
          onFechar={() => setFolhaSerie(null)}
          onSalvar={registrarSerieAcademia}
        />
      ) : null}
    </>
  );
}
