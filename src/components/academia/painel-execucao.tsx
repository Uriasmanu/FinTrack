import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Botao } from "@/components/botao";
import { Cartao } from "@/components/cartao";
import { confirmar } from "@/components/confirmacao";
import { EscolhaProduto } from "@/components/mercado/escolha-produto";
import {
  aparelhoPorId,
  CATALOGO_APARELHOS,
  descreverSerie,
  formatarDuracao,
  formatarHorario,
  proximaSerie,
  ROTULOS_GRUPO,
  ultimaSerie,
  type AparelhoAcademia,
} from "@/lib/academia";
import { hojeISO } from "@/lib/datas";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";
import type { ExecucaoTreino, SerieAcademia } from "@/types";

const PASSO_CARGA = 2.5;
const PASSO_REPS = 1;
const PASSO_MINUTOS = 5;
const MINUTOS_INICIAIS = 20;

function numero(n: number): string {
  return n % 1 === 0 ? String(n) : String(n.toFixed(1)).replace(".", ",");
}

type ContadorProps = { rotulo: string; valor: string; onMenos: () => void; onMais: () => void };

function Contador({ rotulo, valor, onMenos, onMais }: ContadorProps) {
  return (
    <View className="flex-1 items-center gap-1.5 rounded-2xl bg-elevada py-3">
      <Text className="text-[10px] font-semibold uppercase tracking-wide text-suave">{rotulo}</Text>
      <View className="flex-row items-center gap-3">
        <Pressable onPress={onMenos} className="h-8 w-8 items-center justify-center rounded-full bg-borda active:opacity-70">
          <Text className="text-lg font-bold text-texto">−</Text>
        </Pressable>
        <Text className="w-12 text-center text-xl font-bold text-texto">{valor}</Text>
        <Pressable onPress={onMais} className="h-8 w-8 items-center justify-center rounded-full bg-borda active:opacity-70">
          <Text className="text-lg font-bold text-texto">+</Text>
        </Pressable>
      </View>
    </View>
  );
}

type LinhaExercicioProps = {
  aparelho: AparelhoAcademia;
  execucao: ExecucaoTreino;
  series: SerieAcademia[];
  extra: boolean;
  onRemover: () => void;
};

function LinhaExercicio({ aparelho, execucao, series, extra, onRemover }: LinhaExercicioProps) {
  const registrarSerieAcademia = useFinanceStore((s) => s.registrarSerieAcademia);
  const excluirSerieAcademia = useFinanceStore((s) => s.excluirSerieAcademia);
  const cores = useCores();

  const seriesDeHoje = series
    .filter((s) => s.execucaoId === execucao.id && s.aparelhoId === aparelho.id)
    .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));
  const ultima = ultimaSerie(series, aparelho.id, execucao.id);
  const valoresBase = seriesDeHoje[seriesDeHoje.length - 1] ?? ultima;

  const [aberto, setAberto] = useState(false);
  const [carga, setCarga] = useState(valoresBase?.carga ?? 0);
  const [reps, setReps] = useState(valoresBase?.reps || 10);
  const [minutos, setMinutos] = useState(valoresBase?.minutos ?? MINUTOS_INICIAIS);
  const [nivel, setNivel] = useState(valoresBase?.nivel ?? 1);
  const [registrando, setRegistrando] = useState(false);
  const cardio = aparelho.cardio === true;
  const unidadeSerie = cardio ? "registro" : "série";

  async function registrar() {
    setRegistrando(true);
    try {
      await registrarSerieAcademia({
        treinoId: execucao.treinoId,
        aparelhoId: aparelho.id,
        data: hojeISO(),
        carga: cardio ? 0 : carga,
        reps: cardio ? 0 : reps,
        ...(cardio ? { minutos, nivel } : {}),
        serie: proximaSerie(series, execucao.id, aparelho.id),
        execucaoId: execucao.id,
      });
    } finally {
      setRegistrando(false);
    }
  }

  return (
    <View className="rounded-2xl border border-borda bg-superficie">
      <Pressable onPress={() => setAberto((a) => !a)} className="flex-row items-center gap-3 p-3.5 active:opacity-70">
        <View
          className={`h-7 w-7 items-center justify-center rounded-full ${seriesDeHoje.length > 0 ? "bg-receita/20" : "bg-elevada"}`}
        >
          <Ionicons
            name={seriesDeHoje.length > 0 ? "checkmark" : "add"}
            size={15}
            color={seriesDeHoje.length > 0 ? cores.receita : cores.suave}
          />
        </View>
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <Text className="text-base font-semibold text-texto">{aparelho.nome}</Text>
            {extra ? (
              <View className="rounded-full bg-elevada px-2 py-0.5">
                <Text className="text-[10px] font-semibold text-suave">extra de hoje</Text>
              </View>
            ) : null}
          </View>
          <Text className="text-xs text-suave">
            {ROTULOS_GRUPO[aparelho.grupo]} ·{" "}
            {seriesDeHoje.length > 0
              ? `${seriesDeHoje.length} ${unidadeSerie}${seriesDeHoje.length > 1 ? "s" : ""} hoje`
              : `nenhum${cardio ? "" : "a"} ${unidadeSerie} ainda`}
          </Text>
        </View>
        <Ionicons name={aberto ? "chevron-up" : "chevron-down"} size={16} color={cores.suave} />
        <Pressable onPress={onRemover} accessibilityLabel={`Remover ${aparelho.nome} do treino de hoje`} className="p-1 active:opacity-70">
          <Ionicons name="close-circle-outline" size={18} color={cores.suave} />
        </Pressable>
      </Pressable>

      {aberto ? (
        <View className="gap-3 border-t border-borda p-3.5 pt-3">
          {ultima ? (
            <Text className="rounded-xl bg-elevada px-3 py-2 text-xs text-suave">
              Última vez ({ultima.data}): <Text className="font-semibold text-texto">{descreverSerie(ultima)}</Text>
            </Text>
          ) : null}

          {seriesDeHoje.length > 0 ? (
            <View className="gap-1.5">
              {seriesDeHoje.map((s) => (
                <View key={s.id} className="flex-row items-center justify-between rounded-xl bg-elevada px-3 py-2">
                  <Text className="text-xs font-semibold text-suave">{cardio ? "Registro" : "Série"} {s.serie}</Text>
                  <Text className="text-sm font-semibold text-texto">{descreverSerie(s)}</Text>
                  <Pressable onPress={() => void excluirSerieAcademia(s.id)} className="p-1 active:opacity-70">
                    <Ionicons name="trash-outline" size={15} color={cores.suave} />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}

          {cardio ? (
            <View className="flex-row gap-2">
              <Contador rotulo="Tempo (min)" valor={String(minutos)} onMenos={() => setMinutos((m) => Math.max(PASSO_MINUTOS, m - PASSO_MINUTOS))} onMais={() => setMinutos((m) => m + PASSO_MINUTOS)} />
              <Contador rotulo="Nível" valor={String(nivel)} onMenos={() => setNivel((n) => Math.max(0, n - 1))} onMais={() => setNivel((n) => n + 1)} />
            </View>
          ) : (
            <View className="flex-row gap-2">
              <Contador rotulo={aparelho.pesoCorporal ? "Carga extra (kg)" : "Peso (kg)"} valor={numero(carga)} onMenos={() => setCarga((c) => Math.max(0, c - PASSO_CARGA))} onMais={() => setCarga((c) => c + PASSO_CARGA)} />
              <Contador rotulo="Reps" valor={String(reps)} onMenos={() => setReps((r) => Math.max(1, r - PASSO_REPS))} onMais={() => setReps((r) => r + PASSO_REPS)} />
            </View>
          )}

          <Botao
            titulo={registrando ? "Registrando..." : `+ Registrar ${unidadeSerie} ${proximaSerie(series, execucao.id, aparelho.id)}`}
            desabilitado={registrando}
            onPress={() => void registrar()}
          />
        </View>
      ) : null}
    </View>
  );
}

type Props = {
  execucao: ExecucaoTreino;
  series: SerieAcademia[];
  aparelhoIdsPlanejados: string[];
};

export function PainelExecucao({ execucao, series, aparelhoIdsPlanejados }: Props) {
  const adicionarAparelhoExecucao = useFinanceStore((s) => s.adicionarAparelhoExecucao);
  const removerAparelhoExecucao = useFinanceStore((s) => s.removerAparelhoExecucao);
  const finalizarExecucaoTreino = useFinanceStore((s) => s.finalizarExecucaoTreino);

  const [agora, setAgora] = useState(() => Date.now());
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
        <Text className="text-center text-xs text-suave">Início às {formatarHorario(execucao.inicio)}</Text>
        {execucao.aparelhoIds.length > 0 ? (
          <View className="h-1 overflow-hidden rounded-full bg-elevada">
            <View
              className="h-full rounded-full bg-marca"
              style={{ width: `${(aparelhosComSerie / execucao.aparelhoIds.length) * 100}%` }}
            />
          </View>
        ) : null}
      </Cartao>

      <View className="gap-2">
        {execucao.aparelhoIds.map((id) => {
          const aparelho = aparelhoPorId(id);
          if (!aparelho) return null;
          return (
            <LinhaExercicio
              key={id}
              aparelho={aparelho}
              execucao={execucao}
              series={series}
              extra={!aparelhoIdsPlanejados.includes(id)}
              onRemover={() => void removerAparelhoExecucao(execucao.id, id)}
            />
          );
        })}
        {execucao.aparelhoIds.length === 0 ? (
          <Text className="rounded-2xl border border-borda bg-superficie p-4 text-center text-sm text-suave">
            Nenhum aparelho neste treino. Adicione um abaixo pra começar a registrar.
          </Text>
        ) : null}
      </View>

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
    </>
  );
}
