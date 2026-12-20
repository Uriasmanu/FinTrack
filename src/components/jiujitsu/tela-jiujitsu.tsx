import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BarraInferiorAbas } from "@/components/barra-inferior-abas";
import { Botao } from "@/components/botao";
import { Cartao } from "@/components/cartao";
import { FolhaSessao } from "@/components/jiujitsu/folha-sessao";
import { FolhaTecnica } from "@/components/jiujitsu/folha-tecnica";
import { Radar } from "@/components/jiujitsu/radar";
import { EscolhaProduto } from "@/components/mercado/escolha-produto";
import { Seletor } from "@/components/seletor";
import { hojeISO } from "@/lib/datas";
import {
  CATALOGO_TECNICAS_BJJ,
  CONTEXTOS_TECNICA,
  dominioPorTipo,
  eixosDoTipo,
  eixosFinalizacoes,
  mediaPorTipo,
  PONTAS_FINALIZACOES,
  PONTAS_MAXIMAS,
  PONTAS_MINIMAS,
  ROTULOS_CONTEXTO,
  ROTULOS_TIPO_TECNICA,
  resumoJiujitsu,
  rotuloDiasAtras,
  semanaJiujitsu,
  serieGeralNoContexto,
  TIPOS_TECNICA,
  tecnicasDoTipo,
  ultimaSessaoAnterior,
  type ContextoRadar,
  type NotaRadar,
} from "@/lib/jiujitsu";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";
import type { Tecnica, TipoTecnica } from "@/types";

type AbaPrincipal = "geral" | "placar";

function numero(n: number): string {
  return String(Math.round(n * 10) / 10).replace(".", ",");
}

function Estatistica({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <View className="flex-1 items-center rounded-2xl border border-borda bg-superficie p-3">
      <Text className="text-xl font-extrabold text-marca" numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      <Text className="text-center text-[9.5px] uppercase text-suave">{rotulo}</Text>
    </View>
  );
}

export function TelaJiujitsu() {
  const dados = useFinanceStore((s) => s.dados);
  const adicionarTecnica = useFinanceStore((s) => s.adicionarTecnica);
  const editarTecnica = useFinanceStore((s) => s.editarTecnica);
  const excluirTecnica = useFinanceStore((s) => s.excluirTecnica);
  const registrarSessaoJiujitsu = useFinanceStore((s) => s.registrarSessaoJiujitsu);
  const [abaPrincipal, setAbaPrincipal] = useState<AbaPrincipal>("geral");
  const [tipoAberto, setTipoAberto] = useState<TipoTecnica | null>(null);
  const [contextoEscolhido, setContextoEscolhido] = useState<ContextoRadar>("base");
  const [defesaAtiva, setDefesaAtiva] = useState(false);
  const contexto: NotaRadar = defesaAtiva ? "defesa" : contextoEscolhido;
  const [folha, setFolha] = useState<{ tecnica?: Tecnica; nomeInicial?: string; tipoInicial?: TipoTecnica } | null>(null);
  const [catalogoAberto, setCatalogoAberto] = useState(false);
  const [folhaSessao, setFolhaSessao] = useState(false);
  const cores = useCores();

  function mudarAbaPrincipal(v: AbaPrincipal) {
    setAbaPrincipal(v);
    setTipoAberto(null);
  }

  const tecnicas = dados?.tecnicas;
  const geral = useMemo(() => (tecnicas && tecnicas.length > 0 ? serieGeralNoContexto(tecnicas, contexto) : null), [tecnicas, contexto]);
  const base = useMemo(() => (tecnicas ? serieGeralNoContexto(tecnicas, "base") : null), [tecnicas]);
  const dominio = useMemo(() => (tecnicas ? dominioPorTipo(tecnicas) : null), [tecnicas]);
  const medias = useMemo(() => (tecnicas ? mediaPorTipo(tecnicas) : null), [tecnicas]);
  const doTipo = useMemo(
    () => (tecnicas && tipoAberto ? eixosDoTipo(tecnicas, tipoAberto, contexto) : null),
    [tecnicas, tipoAberto, contexto]
  );
  const placar = useMemo(() => (tecnicas ? eixosFinalizacoes(tecnicas) : null), [tecnicas]);
  const sessoes = dados?.sessoesJiujitsu;
  const hoje = hojeISO();
  const resumo = useMemo(
    () => (tecnicas && sessoes ? resumoJiujitsu(tecnicas, sessoes, hoje) : null),
    [tecnicas, sessoes, hoje]
  );
  if (!dados || !tecnicas || !medias || !base || !dominio || !resumo) return null;

  const comContagem = tecnicasDoTipo(tecnicas, "finalizacao").filter((t) => t.finalizei || t.finalizaram);
  const mostrarControlesContexto = abaPrincipal === "geral";
  const sessaoHoje = dados.sessoesJiujitsu.find((s) => s.data === hoje);
  const tecnicaIdsHoje = sessaoHoje?.tecnicaIds ?? [];
  const gruposMuscularesHoje = sessaoHoje?.gruposMusculares ?? [];
  const semana = semanaJiujitsu(dados.sessoesJiujitsu, hoje);

  function alternarLuta(lutei: boolean) {
    if (!sessaoHoje) {
      setFolhaSessao(true);
      return;
    }
    void registrarSessaoJiujitsu(sessaoHoje.tecnicaIds, sessaoHoje.gruposMusculares, lutei);
  }

  const controlesRadar = mostrarControlesContexto ? (
    <>
      <View className="flex-row rounded-[14px] bg-elevada p-1">
        {(["execucao", "defesa"] as const).map((v) => {
          const ativo = (v === "defesa") === defesaAtiva;
          return (
            <Pressable
              key={v}
              onPress={() => setDefesaAtiva(v === "defesa")}
              className={`flex-1 rounded-[11px] p-2.5 ${ativo ? "bg-marca" : ""}`}
            >
              <Text className={`text-center text-[13.5px] font-bold ${ativo ? "text-marca-sobre" : "text-suave"}`}>
                {v === "defesa" ? "Defesa" : "Execução"}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {!defesaAtiva ? (
        <Seletor<ContextoRadar>
          rotulo="Contexto"
          opcoes={[{ valor: "base", texto: ROTULOS_CONTEXTO.base }, ...CONTEXTOS_TECNICA.map((c) => ({ valor: c as ContextoRadar, texto: ROTULOS_CONTEXTO[c] }))]}
          valor={contextoEscolhido}
          onChange={setContextoEscolhido}
        />
      ) : null}
    </>
  ) : null;

  return (
    <View className="flex-1 bg-fundo">
      <ScrollView className="flex-1" contentContainerClassName="gap-3 p-4" keyboardShouldPersistTaps="handled">
      {tipoAberto === null ? (
        <View className="gap-2.5 rounded-2xl border border-borda bg-superficie p-4">
          <Pressable onPress={() => setFolhaSessao(true)} className="flex-row items-center justify-between active:opacity-70">
            <View>
              <Text className="text-base font-bold text-texto">Treino de hoje</Text>
              <Text className="text-xs text-suave">
                {tecnicaIdsHoje.length > 0 ? `${tecnicaIdsHoje.length} técnicas marcadas` : "Marque o que você treinou hoje"}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={cores.suave} />
          </Pressable>
          <View className="flex-row gap-2">
            {([false, true] as const).map((v) => {
              const ativo = sessaoHoje ? (sessaoHoje.lutei === true) === v : !v;
              return (
                <Pressable
                  key={String(v)}
                  onPress={() => alternarLuta(v)}
                  className={`flex-1 rounded-xl py-2.5 active:opacity-80 ${ativo ? (v ? "bg-despesa/20 border border-despesa" : "bg-marca") : "bg-elevada"}`}
                >
                  <Text className={`text-center text-sm font-bold ${ativo ? (v ? "text-despesa" : "text-marca-sobre") : "text-suave"}`}>
                    {v ? "Lutei" : "Só posição"}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {abaPrincipal === "geral" && tipoAberto === null ? (
        <>
          <Cartao>
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-bold uppercase text-suave">Semana</Text>
              <Text className="text-xs text-suave">
                {semana.treinos} {semana.treinos === 1 ? "treino" : "treinos"}, {semana.comLuta} com luta
              </Text>
            </View>
            <View className="flex-row gap-1.5">
              {semana.dias.map((d) => (
                <View key={d.data} className="flex-1 items-center gap-1">
                  <View
                    className={`aspect-square w-full rounded-xl ${
                      d.estado === "luta"
                        ? "border border-despesa bg-despesa/25"
                        : d.estado === "posicao"
                          ? "border border-marca bg-marca-clara"
                          : "bg-elevada"
                    } ${d.ehHoje ? "border-2 border-texto" : ""}`}
                  />
                  <Text className={`text-[10px] ${d.ehHoje ? "font-bold text-texto" : "text-suave"}`}>{d.rotulo}</Text>
                </View>
              ))}
            </View>
            <View className="flex-row gap-4">
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-sm border border-marca bg-marca-clara" />
                <Text className="text-xs text-suave">Posição</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-sm border border-despesa bg-despesa/25" />
                <Text className="text-xs text-suave">Luta</Text>
              </View>
            </View>
          </Cartao>
          <View className="flex-row gap-2.5">
            <Estatistica valor={String(resumo.totalTecnicas)} rotulo="Técnicas totais" />
            <Estatistica valor={resumo.confiancaMedia === null ? "—" : numero(resumo.confiancaMedia)} rotulo="Confiança média" />
            <Estatistica
              valor={resumo.diasDesdeUltimoTreino === null ? "—" : rotuloDiasAtras(resumo.diasDesdeUltimoTreino)}
              rotulo="Último treino"
            />
          </View>
        </>
      ) : null}

      {abaPrincipal === "geral" && tipoAberto === null ? (
        <>
          <Cartao>
            {controlesRadar}
            {geral ? (
              <Radar
                eixos={geral.eixos}
                series={
                  contexto === "base"
                    ? [
                        { valores: base.valores, cor: cores.marca, nome: "Média" },
                        { valores: TIPOS_TECNICA.map((t) => dominio[t]), cor: cores.receita, nome: "Domínio" },
                      ]
                    : [
                        { valores: base.valores, cor: cores.suave, nome: contexto === "defesa" ? "Execução" : "Base" },
                        { valores: geral.valores, cor: cores.marca, nome: contexto === "defesa" ? "Defesa" : ROTULOS_CONTEXTO[contexto] },
                      ]
                }
              />
            ) : (
              <Text className="py-2 text-sm text-suave">Escolha um tipo e toque em Nova técnica para começar.</Text>
            )}
            {geral && contexto !== "base" ? (
              <Text className="text-xs text-suave">
                Avaliadas {contexto === "defesa" ? "na defesa" : "neste contexto"}: {geral.avaliadas} de {geral.total}. As sem nota não entram na média.
              </Text>
            ) : null}
            {geral && contexto === "base" ? (
              <Text className="text-xs text-suave">Domínio: técnicas com nota 6 ou mais contra pesados, de 0 a 10 por tipo.</Text>
            ) : null}
          </Cartao>
          {TIPOS_TECNICA.map((t) => (
            <Pressable
              key={t}
              onPress={() => setTipoAberto(t)}
              className="flex-row items-center justify-between rounded-[14px] border border-borda bg-superficie px-[15px] py-[13px] active:opacity-70"
            >
              <Text className="text-sm font-semibold text-texto">{ROTULOS_TIPO_TECNICA[t]}</Text>
              <View className="flex-row items-center gap-1">
                <Text className="text-xs text-suave">
                  {medias[t].quantidade > 0 ? `média ${numero(medias[t].media)} · ` : ""}
                  {medias[t].quantidade} {medias[t].quantidade === 1 ? "técnica" : "técnicas"}
                </Text>
                <Ionicons name="chevron-forward" size={14} color={cores.suave} />
              </View>
            </Pressable>
          ))}
        </>
      ) : abaPrincipal === "placar" ? (
        <>
          <Cartao>
            {placar ? (
              <Radar
                eixos={placar.eixos}
                maximo={placar.maximo}
                series={[
                  { valores: placar.finalizei, cor: cores.receita, nome: "Finalizei" },
                  { valores: placar.finalizaram, cor: cores.despesa, nome: "Finalizaram" },
                ]}
              />
            ) : (
              <Text className="py-2 text-sm text-suave">
                Anote Finalizei ou Finalizaram em pelo menos {PONTAS_MINIMAS} finalizações para ver o radar.
              </Text>
            )}
            {placar && comContagem.length > PONTAS_FINALIZACOES ? (
              <Text className="text-xs text-suave">Mostrando as {PONTAS_FINALIZACOES} com mais registros.</Text>
            ) : null}
          </Cartao>
          <Cartao>
            {comContagem.map((t) => (
              <View key={t.id} className="flex-row items-center justify-between py-1">
                <Text className="flex-1 text-base text-texto">{t.nome}</Text>
                <Text className="text-sm text-suave">
                  Finalizei {t.finalizei ?? 0} · Finalizaram {t.finalizaram ?? 0}
                </Text>
              </View>
            ))}
            {comContagem.length === 0 ? <Text className="text-sm text-suave">Nenhum registro ainda.</Text> : null}
          </Cartao>
        </>
      ) : tipoAberto !== null ? (
        <>
          <Pressable onPress={() => setTipoAberto(null)} className="flex-row items-center gap-1 self-start py-1 active:opacity-70">
            <Ionicons name="chevron-back" size={18} color={cores.marca} />
            <Text className="text-sm font-semibold text-marca">Voltar · {ROTULOS_TIPO_TECNICA[tipoAberto]}</Text>
          </Pressable>
          <Cartao>
            {controlesRadar}
            {doTipo ? (
              <Radar eixos={doTipo.eixos} />
            ) : (
              <Text className="py-2 text-sm text-suave">
                Avalie pelo menos {PONTAS_MINIMAS} técnicas deste tipo neste contexto para ver o radar.
              </Text>
            )}
            {doTipo ? (
              <Text className="text-xs text-suave">
                Avaliadas: {doTipo.avaliadas} de {doTipo.total}.
              </Text>
            ) : null}
            {doTipo?.truncado ? (
              <Text className="text-xs text-suave">Mostrando as {PONTAS_MAXIMAS} de maior Confiança; veja todas na lista.</Text>
            ) : null}
          </Cartao>
          <Botao titulo="Nova técnica" onPress={() => setFolha({})} />
          <Cartao>
            {tecnicasDoTipo(tecnicas, tipoAberto).map((t) => (
              <Pressable key={t.id} onPress={() => setFolha({ tecnica: t })} className="flex-row items-center justify-between py-2 active:opacity-70">
                <Text className="flex-1 text-base text-texto">{t.nome}</Text>
                <Text className="text-base font-semibold text-texto">
                  {t.soDefesa ? "Só defesa" : t.confianca}
                  {t.defesa !== undefined ? ` · D ${t.defesa}` : ""}
                </Text>
              </Pressable>
            ))}
            {tecnicasDoTipo(tecnicas, tipoAberto).length === 0 ? <Text className="text-sm text-suave">Nenhuma técnica cadastrada.</Text> : null}
          </Cartao>
        </>
      ) : null}
      </ScrollView>

      <BarraInferiorAbas<AbaPrincipal>
        opcoes={[
          { valor: "geral", texto: "Geral", icone: "list-outline" },
          { valor: "placar", texto: "Placar", icone: "trophy-outline" },
        ]}
        valor={abaPrincipal}
        onChange={mudarAbaPrincipal}
      />

      {folha ? (
        <FolhaTecnica
          tecnica={folha.tecnica}
          tipoInicial={folha.tipoInicial ?? tipoAberto ?? "guarda"}
          nomeInicial={folha.nomeInicial}
          onFechar={() => setFolha(null)}
          onSalvar={(entrada) => (folha.tecnica ? editarTecnica(folha.tecnica.id, entrada) : adicionarTecnica(entrada))}
          onExcluir={folha.tecnica ? () => excluirTecnica(folha.tecnica!.id) : undefined}
        />
      ) : null}

      {folhaSessao ? (
        <FolhaSessao
          tecnicas={tecnicas}
          selecionadasHoje={tecnicaIdsHoje}
          gruposMuscularesHoje={gruposMuscularesHoje}
          luteiHoje={sessaoHoje?.lutei === true}
          onFechar={() => setFolhaSessao(false)}
          onSalvar={registrarSessaoJiujitsu}
          ultimaSessao={ultimaSessaoAnterior(dados.sessoesJiujitsu, hoje)}
          hoje={hoje}
          onAbrirCatalogo={() => {
            setFolhaSessao(false);
            setCatalogoAberto(true);
          }}
        />
      ) : null}

      <EscolhaProduto
        visivel={catalogoAberto}
        titulo="Técnicas comuns do BJJ"
        opcoes={CATALOGO_TECNICAS_BJJ.map((t, i) => ({ valor: String(i), texto: `${t.nome} · ${ROTULOS_TIPO_TECNICA[t.tipo]}` }))}
        onEscolher={(valor) => {
          const escolhida = CATALOGO_TECNICAS_BJJ[Number(valor)];
          setCatalogoAberto(false);
          setFolha({ nomeInicial: escolhida.nome, tipoInicial: escolhida.tipo });
        }}
        onFechar={() => setCatalogoAberto(false)}
      />

    </View>
  );
}
