import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { Cartao } from "@/components/cartao";
import { Chips } from "@/components/chips";
import { FolhaTecnica } from "@/components/jiujitsu/folha-tecnica";
import { Radar } from "@/components/jiujitsu/radar";
import { RolagemSegura } from "@/components/pagina";
import {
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
  serieGeralNoContexto,
  TIPOS_TECNICA,
  tecnicasDoTipo,
  type ContextoRadar,
  type NotaRadar,
} from "@/lib/jiujitsu";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";
import type { Tecnica, TipoTecnica } from "@/types";

type Aba = "geral" | "placar" | TipoTecnica;

function numero(n: number): string {
  return String(Math.round(n * 10) / 10).replace(".", ",");
}

export default function Jiujitsu() {
  const dados = useFinanceStore((s) => s.dados);
  const adicionarTecnica = useFinanceStore((s) => s.adicionarTecnica);
  const editarTecnica = useFinanceStore((s) => s.editarTecnica);
  const excluirTecnica = useFinanceStore((s) => s.excluirTecnica);
  const [aba, setAba] = useState<Aba>("geral");
  const [contextoEscolhido, setContextoEscolhido] = useState<ContextoRadar>("base");
  const [defesaAtiva, setDefesaAtiva] = useState(false);
  const contexto: NotaRadar = defesaAtiva ? "defesa" : contextoEscolhido;
  const [folha, setFolha] = useState<{ tecnica?: Tecnica } | null>(null);

  const tecnicas = dados?.tecnicas;
  const geral = useMemo(() => (tecnicas && tecnicas.length > 0 ? serieGeralNoContexto(tecnicas, contexto) : null), [tecnicas, contexto]);
  const base = useMemo(() => (tecnicas ? serieGeralNoContexto(tecnicas, "base") : null), [tecnicas]);
  const dominio = useMemo(() => (tecnicas ? dominioPorTipo(tecnicas) : null), [tecnicas]);
  const medias = useMemo(() => (tecnicas ? mediaPorTipo(tecnicas) : null), [tecnicas]);
  const doTipo = useMemo(
    () => (tecnicas && aba !== "geral" && aba !== "placar" ? eixosDoTipo(tecnicas, aba, contexto) : null),
    [tecnicas, aba, contexto]
  );
  const placar = useMemo(() => (tecnicas ? eixosFinalizacoes(tecnicas) : null), [tecnicas]);
  const cores = useCores();
  if (!dados || !tecnicas || !medias || !base || !dominio) return null;

  const opcoes: { valor: Aba; texto: string }[] = [
    { valor: "geral", texto: "Geral" },
    { valor: "placar", texto: "Placar" },
    ...TIPOS_TECNICA.map((t) => ({ valor: t as Aba, texto: ROTULOS_TIPO_TECNICA[t] })),
  ];
  const comContagem = tecnicasDoTipo(tecnicas, "finalizacao").filter((t) => t.finalizei || t.finalizaram);

  return (
    <RolagemSegura className="flex-1 bg-fundo" contentContainerClassName="gap-3 p-4">
      <Chips<Aba> opcoes={opcoes} valor={aba} onChange={setAba} />
      {aba !== "placar" ? (
        <Chips<"execucao" | "defesa">
          opcoes={[
            { valor: "execucao", texto: "Execução" },
            { valor: "defesa", texto: "Defesa" },
          ]}
          valor={defesaAtiva ? "defesa" : "execucao"}
          onChange={(v) => setDefesaAtiva(v === "defesa")}
        />
      ) : null}
      {aba !== "placar" && !defesaAtiva ? (
        <Chips<ContextoRadar>
          opcoes={[{ valor: "base", texto: ROTULOS_CONTEXTO.base }, ...CONTEXTOS_TECNICA.map((c) => ({ valor: c as ContextoRadar, texto: ROTULOS_CONTEXTO[c] }))]}
          valor={contextoEscolhido}
          onChange={setContextoEscolhido}
        />
      ) : null}

      {aba === "geral" ? (
        <>
          <Cartao>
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
          <Cartao>
            {TIPOS_TECNICA.map((t) => (
              <View key={t} className="flex-row items-center justify-between py-1">
                <Text className="text-base text-texto">{ROTULOS_TIPO_TECNICA[t]}</Text>
                <Text className="text-sm text-suave">
                  média {numero(medias[t].media)} · {medias[t].quantidade} {medias[t].quantidade === 1 ? "técnica" : "técnicas"}
                </Text>
              </View>
            ))}
          </Cartao>
        </>
      ) : aba === "placar" ? (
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
      ) : (
        <>
          <Cartao>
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
            {tecnicasDoTipo(tecnicas, aba).map((t) => (
              <Pressable key={t.id} onPress={() => setFolha({ tecnica: t })} className="flex-row items-center justify-between py-2 active:opacity-70">
                <Text className="flex-1 text-base text-texto">{t.nome}</Text>
                <Text className="text-base font-semibold text-texto">
                  {t.soDefesa ? "Só defesa" : t.confianca}
                  {t.defesa !== undefined ? ` · D ${t.defesa}` : ""}
                </Text>
              </Pressable>
            ))}
            {tecnicasDoTipo(tecnicas, aba).length === 0 ? <Text className="text-sm text-suave">Nenhuma técnica cadastrada.</Text> : null}
          </Cartao>
        </>
      )}

      {folha ? (
        <FolhaTecnica
          tecnica={folha.tecnica}
          tipoInicial={aba === "geral" || aba === "placar" ? "guarda" : aba}
          onFechar={() => setFolha(null)}
          onSalvar={(entrada) => (folha.tecnica ? editarTecnica(folha.tecnica.id, entrada) : adicionarTecnica(entrada))}
          onExcluir={folha.tecnica ? () => excluirTecnica(folha.tecnica!.id) : undefined}
        />
      ) : null}
    </RolagemSegura>
  );
}
