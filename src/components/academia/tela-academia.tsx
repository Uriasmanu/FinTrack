import { useMemo, useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BarraInferiorAbas } from "@/components/barra-inferior-abas";
import { Botao } from "@/components/botao";
import { Cartao } from "@/components/cartao";
import { CorpoAcademia } from "@/components/academia/corpo-academia";
import { FolhaTreino } from "@/components/academia/folha-treino";
import { GraficoEvolucao, type MetricaEvolucao } from "@/components/academia/grafico-evolucao";
import { IMAGENS_APARELHOS } from "@/components/academia/imagens-aparelhos";
import { PainelExecucao } from "@/components/academia/painel-execucao";
import { EscolhaProduto } from "@/components/mercado/escolha-produto";
import { Segmento } from "@/components/segmento";
import {
  CATALOGO_APARELHOS,
  ehCardio,
  JANELA_FADIGA_DIAS,
  JANELA_VOLUME_DIAS,
  META_SERIES_SEMANA_MAX,
  META_SERIES_SEMANA_MIN,
  ROTULOS_GRUPO,
  aparelhoPorId,
  evolucaoPorAparelho,
  execucaoAtivaDoTreino,
  cargasAcademiaPorGrupo,
  descreverSerie,
  formatarDuracao,
  formatarHorario,
  formatarSeries,
  seriesPorGrupo,
  resumoHistoricoAparelho,
  rotuloUltimoTreino,
  ultimaSerie,
} from "@/lib/academia";
import { fadigaAcumulada, GRUPOS_MUSCULARES, type NivelFadiga } from "@/lib/corpo";
import { hojeISO } from "@/lib/datas";
import { cargasJiujitsuPorGrupo } from "@/lib/jiujitsu";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";
import type { TreinoAcademia } from "@/types";

type AbaAcademia = "visao" | "treinos" | "historico" | "catalogo";

const ROTULO_NIVEL: Record<NivelFadiga, string> = { 0: "sem treino", 1: "baixa", 2: "média", 3: "alta" };

function BarraFadiga({ grupo, nivel }: { grupo: string; nivel: NivelFadiga }) {
  const cores = useCores();
  const cor = [cores.elevada, cores.receita, cores.alerta, cores.despesa][nivel];
  const largura = [6, 35, 65, 90][nivel];
  return (
    <View className="flex-row items-center justify-between py-2">
      <Text className="text-base text-texto">{grupo}</Text>
      <View className="flex-row items-center gap-2">
        <View className="h-1.5 w-20 overflow-hidden rounded-full bg-elevada">
          <View style={{ width: `${largura}%`, backgroundColor: cor }} className="h-full rounded-full" />
        </View>
        <Text className="w-12 text-right text-xs text-suave">{ROTULO_NIVEL[nivel]}</Text>
      </View>
    </View>
  );
}

const BARRAS_FREQUENCIA = 7;

type EstatisticaProps = { valor: string; rotulo: string; destaque?: boolean; cor?: string; grande?: boolean };

function Estatistica({ valor, rotulo, destaque, cor, grande }: EstatisticaProps) {
  return (
    <View className={`flex-1 items-center rounded-2xl border border-borda bg-superficie ${grande ? "px-2.5 py-3.25" : "px-2 py-3"}`}>
      <Text
        className={`${grande ? "text-stat-num" : "text-base"} font-extrabold ${cor ?? (destaque ? "text-marca" : "text-texto")}`}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {valor}
      </Text>
      <Text className={`mt-0.5 text-center uppercase text-suave ${grande ? "text-stat-rotulo" : "text-stat-rotulo-sm"}`}>{rotulo}</Text>
    </View>
  );
}

export function TelaAcademia() {
  const dados = useFinanceStore((s) => s.dados);
  const criarTreinoAcademia = useFinanceStore((s) => s.criarTreinoAcademia);
  const editarTreinoAcademia = useFinanceStore((s) => s.editarTreinoAcademia);
  const excluirTreinoAcademia = useFinanceStore((s) => s.excluirTreinoAcademia);
  const iniciarExecucaoTreino = useFinanceStore((s) => s.iniciarExecucaoTreino);

  const [aba, setAba] = useState<AbaAcademia>("visao");
  const [lado, setLado] = useState<"front" | "back">("front");
  const [treinoAbertoId, setTreinoAbertoId] = useState<string | null>(null);
  const [folhaTreino, setFolhaTreino] = useState<{ treino?: TreinoAcademia } | null>(null);
  const [aparelhoAberto, setAparelhoAberto] = useState<string | null>(null);
  const [aparelhoEscolhido, setAparelhoEscolhido] = useState<string | null>(null);
  const [escolhendoAparelhoHistorico, setEscolhendoAparelhoHistorico] = useState(false);
  const [metrica, setMetrica] = useState<MetricaEvolucao>("carga");
  const cores = useCores();

  const treinos = dados?.treinosAcademia;
  const series = dados?.seriesAcademia;
  const execucoes = dados?.execucoesTreino;
  const sessoesJiujitsu = dados?.sessoesJiujitsu;
  const hoje = hojeISO();
  const fadiga = useMemo(() => {
    if (!series || !sessoesJiujitsu) return null;
    return fadigaAcumulada(hoje, cargasAcademiaPorGrupo(series), cargasJiujitsuPorGrupo(sessoesJiujitsu));
  }, [series, sessoesJiujitsu, hoje]);

  if (!dados || !treinos || !series || !execucoes || !fadiga) return null;

  const seriesGrupos = seriesPorGrupo(series, hoje);

  const concluidas = execucoes.filter((e) => e.fim);
  const ultimaConcluida = concluidas.reduce<(typeof concluidas)[number] | null>((a, e) => (!a || e.inicio > a.inicio ? e : a), null);
  const aparelhosComHistorico = CATALOGO_APARELHOS.filter((a) => series.some((s) => s.aparelhoId === a.id));
  const aparelhoHistorico = aparelhosComHistorico.find((a) => a.id === aparelhoEscolhido)?.id ?? aparelhosComHistorico[0]?.id ?? null;
  const historico = aparelhoHistorico ? resumoHistoricoAparelho(series, aparelhoHistorico) : null;
  const historicoCardio = aparelhoHistorico ? ehCardio(aparelhoHistorico) : false;
  const treinoAberto = treinoAbertoId ? treinos.find((t) => t.id === treinoAbertoId) ?? null : null;
  const execucaoAberta = treinoAberto ? execucaoAtivaDoTreino(execucoes, treinoAberto.id) : undefined;
  const execucoesPassadas = treinoAberto
    ? execucoes.filter((e) => e.treinoId === treinoAberto.id && e.fim).sort((a, b) => b.inicio.localeCompare(a.inicio))
    : [];

  function mudarAba(v: AbaAcademia) {
    setAba(v);
    setTreinoAbertoId(null);
  }

  return (
    <View className="flex-1 bg-fundo">
      <ScrollView className="flex-1" contentContainerClassName="gap-3 p-4" keyboardShouldPersistTaps="handled">
      {aba === "visao" ? (
        <>
          <Cartao>
            <CorpoAcademia fadiga={fadiga} lado={lado} />
            <Segmento<"front" | "back">
              opcoes={[
                { valor: "front", texto: "Frente" },
                { valor: "back", texto: "Costas" },
              ]}
              valor={lado}
              onChange={setLado}
            />
            <Text className="pt-2 text-xs text-suave">
              Cada série da Academia, cada 10 minutos de cardio e cada treino de Jiu-jitsu marcado somam fadiga no grupo muscular
              (últimos {JANELA_FADIGA_DIAS} dias): quanto mais estímulo, mais escuro. Cada dia sem treinar o grupo baixa um nível.
            </Text>
          </Cartao>

          <Cartao>
            <Text className="pb-1 text-sm font-semibold text-suave">Fadiga por grupo</Text>
            {GRUPOS_MUSCULARES.map((g) => (
              <BarraFadiga key={g} grupo={ROTULOS_GRUPO[g]} nivel={fadiga[g]} />
            ))}
          </Cartao>

          <Cartao>
            <Text className="text-sm font-semibold text-suave">Volume semanal por grupo muscular</Text>
            <Text className="pb-1 text-xs text-suave">
              Séries de musculação nos últimos {JANELA_VOLUME_DIAS} dias (cardio não entra; músculos que ajudam no movimento recebem meia série). Meta:{META_SERIES_SEMANA_MIN} a{" "}
              {META_SERIES_SEMANA_MAX} séries por grupo, bem executadas até a falha mecânica.
            </Text>
            {GRUPOS_MUSCULARES.map((g) => {
              const n = seriesGrupos[g];
              const cor = n > META_SERIES_SEMANA_MAX ? cores.alerta : n >= META_SERIES_SEMANA_MIN ? cores.receita : cores.marca;
              return (
                <View key={g} className="flex-row items-center justify-between gap-3 py-2">
                  <Text className="w-28 text-base text-texto">{ROTULOS_GRUPO[g]}</Text>
                  <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-elevada">
                    <View
                      style={{ width: `${Math.min(n / META_SERIES_SEMANA_MAX, 1) * 100}%`, backgroundColor: cor }}
                      className="h-full rounded-full"
                    />
                  </View>
                  <Text className="w-24 text-right text-xs font-semibold text-suave">
                    {formatarSeries(n)}/{META_SERIES_SEMANA_MIN}-{META_SERIES_SEMANA_MAX}
                  </Text>
                </View>
              );
            })}
          </Cartao>
        </>
      ) : null}

      {aba === "treinos" ? (
        treinoAberto === null ? (
          <>
            <View className="flex-row gap-2.5">
              <Estatistica grande valor={String(treinos.length)} rotulo="Treinos" />
              <Estatistica grande valor={String(concluidas.length)} rotulo="Execuções no total" destaque />
              <Estatistica
                grande
                valor={ultimaConcluida ? rotuloUltimoTreino(ultimaConcluida.data, hoje) : "—"}
                rotulo="Último treino"
              />
            </View>
            <Text className="-mb-0.5 mt-0.5 text-xs font-bold uppercase text-suave">Seus treinos</Text>
            {treinos.map((t) => {
              const execucoesDoTreino = concluidas.filter((e) => e.treinoId === t.id).length;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setTreinoAbertoId(t.id)}
                  className="flex-row items-center gap-3.5 rounded-card-treino border border-borda bg-superficie p-4 active:opacity-70"
                >
                  <View className="h-12 w-12 items-center justify-center rounded-icone-treino bg-marca-clara">
                    <Ionicons name="barbell-outline" size={20} color={cores.marca} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-treino-nome font-extrabold text-texto">{t.nome}</Text>
                    <Text className="mt-0.5 text-xs text-suave">
                      {t.aparelhoIds.length} {t.aparelhoIds.length === 1 ? "aparelho" : "aparelhos"} · {execucoesDoTreino}{" "}
                      {execucoesDoTreino === 1 ? "execução" : "execuções"}
                    </Text>
                    <View className="mt-1.75 flex-row gap-0.5">
                      {Array.from({ length: BARRAS_FREQUENCIA }, (_, i) => (
                        <View key={i} className={`h-1.25 w-3.5 rounded-barra-freq ${i < execucoesDoTreino ? "bg-marca" : "bg-elevada"}`} />
                      ))}
                    </View>
                  </View>
                  <Text className="text-treino-seta text-suave">›</Text>
                </Pressable>
              );
            })}
            {treinos.length === 0 ? <Text className="py-2 text-sm text-suave">Nenhum treino criado ainda.</Text> : null}
            <Pressable
              onPress={() => setFolhaTreino({})}
              className="items-center rounded-card-treino border-tracejado border-dashed border-borda p-5 active:opacity-70"
            >
              <Text className="text-novo-treino font-bold text-marca">＋ Novo treino</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable onPress={() => setTreinoAbertoId(null)} className="flex-row items-center gap-1 self-start py-1 active:opacity-70">
              <Ionicons name="chevron-back" size={18} color={cores.marca} />
              <Text className="text-sm font-semibold text-marca">Meus treinos</Text>
            </Pressable>
            <View className="flex-row items-center justify-between">
              <Text className="text-xl font-bold text-texto">{treinoAberto.nome}</Text>
              {!execucaoAberta ? (
                <Pressable onPress={() => setFolhaTreino({ treino: treinoAberto })} className="p-1 active:opacity-70">
                  <Ionicons name="pencil" size={18} color={cores.suave} />
                </Pressable>
              ) : null}
            </View>

            {!execucaoAberta ? (
              <View className="flex-row gap-2.5">
                <View className="flex-1 items-center gap-0.5 rounded-2xl border border-borda bg-superficie py-3">
                  <Text className="text-xl font-extrabold text-texto">{execucoesPassadas.length}</Text>
                  <Text className="text-[10px] uppercase tracking-wide text-suave">Execuções</Text>
                </View>
                <View className="flex-1 items-center gap-0.5 rounded-2xl border border-borda bg-superficie py-3">
                  <Text className="text-xl font-extrabold text-marca">
                    {execucoesPassadas.length > 0
                      ? formatarDuracao(
                          Math.round(execucoesPassadas.reduce((s, e) => s + (e.duracaoSegundos ?? 0), 0) / execucoesPassadas.length)
                        )
                      : "—"}
                  </Text>
                  <Text className="text-[10px] uppercase tracking-wide text-suave">Duração média</Text>
                </View>
                <View className="flex-1 items-center gap-0.5 rounded-2xl border border-borda bg-superficie py-3">
                  <Text className="text-xl font-extrabold text-texto">
                    {execucoesPassadas.length > 0 ? rotuloUltimoTreino(execucoesPassadas[0].data, hoje) : "—"}
                  </Text>
                  <Text className="text-[10px] uppercase tracking-wide text-suave">Último treino</Text>
                </View>
              </View>
            ) : null}

            {!execucaoAberta ? (
              <Cartao>
                <Text className="pb-1 text-xs font-semibold uppercase tracking-wide text-suave">Exercícios do plano</Text>
                {treinoAberto.aparelhoIds.map((id, i) => {
                  const aparelho = aparelhoPorId(id);
                  if (!aparelho) return null;
                  const ultima = ultimaSerie(series, id);
                  return (
                    <View key={id} className={`flex-row items-center gap-3 py-2.5 ${i > 0 ? "border-t border-borda" : ""}`}>
                      <View className="h-8 w-8 items-center justify-center rounded-xl bg-marca-clara">
                        <Ionicons name="barbell-outline" size={16} color={cores.marca} />
                      </View>
                      <View className="flex-1">
                        <Text className="text-base text-texto">{aparelho.nome}</Text>
                        <Text className="text-xs text-suave">
                          {ROTULOS_GRUPO[aparelho.grupo]}
                          {ultima ? ` · última vez ${descreverSerie(ultima)}` : ""}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </Cartao>
            ) : null}

            {!execucaoAberta ? <Botao titulo="▶  Começar treino" onPress={() => void iniciarExecucaoTreino(treinoAberto.id)} /> : null}

            {execucaoAberta ? (
              <PainelExecucao execucao={execucaoAberta} series={series} aparelhoIdsPlanejados={treinoAberto.aparelhoIds} />
            ) : null}

            {!execucaoAberta && execucoesPassadas.length > 0 ? (
              <Cartao>
                <Text className="pb-1 text-xs font-semibold uppercase tracking-wide text-suave">Histórico de execuções</Text>
                {(() => {
                  const maiorDuracao = Math.max(...execucoesPassadas.map((e) => e.duracaoSegundos ?? 0), 1);
                  return execucoesPassadas.map((e, i) => (
                    <View key={e.id} className={`flex-row items-center gap-3 py-2.5 ${i > 0 ? "border-t border-borda" : ""}`}>
                      <View className="w-28">
                        <Text className="text-sm text-texto">{e.data}</Text>
                        <Text className="text-xs text-suave">
                          {formatarHorario(e.inicio)}
                          {e.fim ? ` – ${formatarHorario(e.fim)}` : ""}
                        </Text>
                      </View>
                      <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-elevada">
                        <View
                          className="h-full rounded-full bg-marca"
                          style={{ width: `${((e.duracaoSegundos ?? 0) / maiorDuracao) * 100}%` }}
                        />
                      </View>
                      <Text className="w-11 text-right text-xs font-semibold text-suave">{formatarDuracao(e.duracaoSegundos ?? 0)}</Text>
                    </View>
                  ));
                })()}
              </Cartao>
            ) : null}
          </>
        )
      ) : null}

      {aba === "historico" && (aparelhoHistorico === null || historico === null) ? (
        <Text className="py-6 text-center text-suave">Nenhum exercício com histórico ainda. Registre séries em um treino para ver a evolução.</Text>
      ) : null}

      {aba === "historico" && aparelhoHistorico !== null && historico !== null ? (
        <>
          <Pressable
            onPress={() => setEscolhendoAparelhoHistorico(true)}
            className="flex-row items-center justify-between rounded-2xl border border-borda bg-superficie p-4 active:opacity-70"
          >
            <View>
              <Text className="text-xs text-suave">Aparelho</Text>
              <Text className="text-base font-semibold text-texto">{aparelhoPorId(aparelhoHistorico)?.nome}</Text>
            </View>
            <Ionicons name="chevron-down" size={18} color={cores.suave} />
          </Pressable>

          <View className="flex-row gap-2.5">
            <Estatistica
              valor={historico.recorde === null || (historicoCardio && historico.recorde === 0) ? "—" : historicoCardio ? `nível ${historico.recorde}` : `${historico.recorde}kg`}
              rotulo="Recorde"
            />
            <Estatistica
              valor={
                historico.variacaoDesdeInicio === null
                  ? "—"
                  : `${historico.variacaoDesdeInicio >= 0 ? "▲" : "▼"} ${Math.abs(Math.round(historico.variacaoDesdeInicio))}%`
              }
              rotulo="Desde o início"
              cor={historico.variacaoDesdeInicio === null ? undefined : historico.variacaoDesdeInicio >= 0 ? "text-receita" : "text-despesa"}
            />
            <Estatistica valor={String(historico.sessoes)} rotulo="Sessões" />
          </View>

          <Cartao>
            <View className="mb-1 flex-row rounded-xl bg-elevada p-[3px]">
              {(["carga", "volume"] as const).map((m) => {
                const ativo = metrica === m;
                return (
                  <Pressable key={m} onPress={() => setMetrica(m)} className={`flex-1 rounded-[10px] p-2 ${ativo ? "bg-marca" : ""}`}>
                    <Text className={`text-center text-[12.5px] font-bold ${ativo ? "text-marca-sobre" : "text-suave"}`}>
                      {m === "carga" ? (historicoCardio ? "Nível máximo" : "Carga máxima") : historicoCardio ? "Tempo total" : "Volume total"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <GraficoEvolucao pontos={evolucaoPorAparelho(series, aparelhoHistorico)} metrica={metrica} cardio={historicoCardio} />
          </Cartao>

          <Cartao>
            <Text className="pb-1 text-xs font-bold uppercase text-suave">Registros</Text>
            {[...series]
              .filter((s) => s.aparelhoId === aparelhoHistorico)
              .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
              .map((s, i) => (
                <View key={s.id} className={`flex-row items-center justify-between py-2 ${i > 0 ? "border-t border-borda" : ""}`}>
                  <Text className="text-sm text-texto">{s.data}</Text>
                  <Text className="text-xs text-suave">
                    {descreverSerie(s)} ({historicoCardio ? "registro" : "série"} {s.serie})
                  </Text>
                </View>
              ))}
            {series.filter((s) => s.aparelhoId === aparelhoHistorico).length === 0 ? (
              <Text className="py-2 text-sm text-suave">Nenhuma série registrada ainda nesse aparelho.</Text>
            ) : null}
          </Cartao>
        </>
      ) : null}

      {aba === "catalogo" ? (
        <Cartao>
          <Text className="pb-2 text-xs text-suave">Referência de grupo muscular e execução, usada para montar os treinos.</Text>
          {CATALOGO_APARELHOS.map((a) => {
            const aberto = aparelhoAberto === a.id;
            return (
              <Pressable
                key={a.id}
                onPress={() => setAparelhoAberto(aberto ? null : a.id)}
                className="border-t border-borda py-2.5 active:opacity-70"
              >
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-sm font-semibold text-texto">{a.nome}</Text>
                    <Text className="text-xs text-suave">{ROTULOS_GRUPO[a.grupo]}</Text>
                  </View>
                  <Ionicons name={aberto ? "chevron-down" : "chevron-forward"} size={16} color={cores.suave} />
                </View>
                {aberto ? (
                  <View className="gap-2 pt-2">
                    {IMAGENS_APARELHOS[a.id] ? (
                      <Image source={IMAGENS_APARELHOS[a.id]} className="h-40 w-full rounded-xl bg-elevada" resizeMode="contain" />
                    ) : null}
                    <Text className="text-xs leading-5 text-suave">{a.execucao}</Text>
                    {a.creditoImagem ? <Text className="text-[10px] text-suave">Imagem: {a.creditoImagem}</Text> : null}
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </Cartao>
      ) : null}
      </ScrollView>

      <BarraInferiorAbas<AbaAcademia>
        opcoes={[
          { valor: "visao", texto: "Visão", icone: "body-outline" },
          { valor: "treinos", texto: "Treinos", icone: "barbell-outline" },
          { valor: "historico", texto: "Histórico", icone: "trending-up-outline" },
          { valor: "catalogo", texto: "Catálogo", icone: "list-outline" },
        ]}
        valor={aba}
        onChange={mudarAba}
      />

      {folhaTreino ? (
        <FolhaTreino
          treino={folhaTreino.treino}
          onFechar={() => setFolhaTreino(null)}
          onSalvar={(entrada) =>
            folhaTreino.treino ? editarTreinoAcademia(folhaTreino.treino.id, entrada) : criarTreinoAcademia(entrada)
          }
          onExcluir={
            folhaTreino.treino
              ? async () => {
                  await excluirTreinoAcademia(folhaTreino.treino!.id);
                  setTreinoAbertoId(null);
                }
              : undefined
          }
        />
      ) : null}

      <EscolhaProduto
        visivel={escolhendoAparelhoHistorico}
        titulo="Escolher aparelho"
        opcoes={aparelhosComHistorico.map((a) => ({ valor: a.id, texto: a.nome }))}
        onEscolher={(id) => {
          setAparelhoEscolhido(id);
          setEscolhendoAparelhoHistorico(false);
        }}
        onFechar={() => setEscolhendoAparelhoHistorico(false)}
      />
    </View>
  );
}
