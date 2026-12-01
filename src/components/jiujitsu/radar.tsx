import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Polygon, Text as SvgText, TSpan } from "react-native-svg";
import { CONFIANCA_MAXIMA } from "@/lib/jiujitsu";
import { pontosDoRadar, quebrarRotulo } from "@/lib/radar";
import { useCores } from "@/tema";

const LADO_MAXIMO = 320;
const MARGEM_ROTULO = 72;
const MAX_CARACTERES_LINHA = 9;
const ALTURA_LINHA = 12;
const ANEIS = [0.25, 0.5, 0.75, 1];

export type EixoRadarBase = { id: string; rotulo: string; valor?: number };
export type SerieRadar = { valores: number[]; cor: string; nome?: string };

type Props = {
  eixos: EixoRadarBase[];
  /** Sem séries, desenha uma só com o `valor` de cada eixo. */
  series?: SerieRadar[];
  maximo?: number;
};

function numero(n: number): string {
  return String(Math.round(n * 10) / 10).replace(".", ",");
}

export function Radar({ eixos, series, maximo = CONFIANCA_MAXIMA }: Props) {
  const cores = useCores();
  const [largura, setLargura] = useState(0);
  const [selecionado, setSelecionado] = useState<string | null>(null);

  const lado = Math.min(largura, LADO_MAXIMO);
  const centro = lado / 2;
  const raio = Math.max(centro - MARGEM_ROTULO, 0);
  const todasAsSeries = series ?? [{ valores: eixos.map((e) => e.valor ?? 0), cor: cores.marca }];
  const cheios = eixos.map(() => maximo);
  const pontas = pontosDoRadar(cheios, maximo, raio);
  const rotulos = pontosDoRadar(cheios, maximo, raio + 18);
  const indiceAtual = eixos.findIndex((e) => e.id === selecionado);
  const nomeadas = todasAsSeries.some((s) => s.nome);

  return (
    <View className="items-center gap-2" onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
      {lado > 0 ? (
        <Svg width={lado} height={lado}>
          {ANEIS.map((a) => (
            <Polygon
              key={a}
              points={pontosDoRadar(eixos.map(() => a * maximo), maximo, raio)
                .map((p) => `${centro + p.x},${centro + p.y}`)
                .join(" ")}
              fill="none"
              stroke={cores.borda}
              strokeWidth={1}
            />
          ))}
          {pontas.map((p, i) => (
            <Line key={`eixo-${i}`} x1={centro} y1={centro} x2={centro + p.x} y2={centro + p.y} stroke={cores.borda} strokeWidth={1} />
          ))}
          {todasAsSeries.map((serie, s) => {
            const pontos = pontosDoRadar(serie.valores, maximo, raio);
            return (
              <Polygon
                key={`serie-${s}`}
                points={pontos.map((p) => `${centro + p.x},${centro + p.y}`).join(" ")}
                fill={serie.cor}
                fillOpacity={0.2}
                stroke={serie.cor}
                strokeWidth={2}
                strokeLinejoin="round"
              />
            );
          })}
          {todasAsSeries.map((serie, s) =>
            pontosDoRadar(serie.valores, maximo, raio).map((p, i) => (
              <Circle key={`ponto-${s}-${i}`} cx={centro + p.x} cy={centro + p.y} r={i === indiceAtual ? 6 : 4} fill={serie.cor} />
            ))
          )}
          {rotulos.map((p, i) => {
            const linhas = quebrarRotulo(eixos[i].rotulo, MAX_CARACTERES_LINHA);
            return (
              <SvgText
                key={`rotulo-${i}`}
                y={centro + p.y + 4 - ((linhas.length - 1) * ALTURA_LINHA) / 2}
                fontSize={11}
                fill={cores.suave}
                textAnchor={Math.abs(p.x) < 1 ? "middle" : p.x > 0 ? "start" : "end"}
              >
                {linhas.map((linha, j) => (
                  <TSpan key={j} x={centro + p.x} dy={j === 0 ? 0 : ALTURA_LINHA}>
                    {linha}
                  </TSpan>
                ))}
              </SvgText>
            );
          })}
          {pontas.map((p, i) => (
            <Circle key={`toque-${i}`} cx={centro + p.x} cy={centro + p.y} r={18} fill="transparent" onPress={() => setSelecionado(eixos[i].id)} />
          ))}
        </Svg>
      ) : (
        <View style={{ height: LADO_MAXIMO }} />
      )}
      {nomeadas ? (
        <View className="flex-row gap-4">
          {todasAsSeries.map((s, i) => (
            <View key={i} className="flex-row items-center gap-1.5">
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.cor }} />
              <Text className="text-xs text-suave">{s.nome}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {indiceAtual >= 0 ? (
        <Text className="text-sm font-semibold text-texto">
          {eixos[indiceAtual].rotulo} ·{" "}
          {todasAsSeries.map((s) => `${s.nome ? `${s.nome} ` : ""}${numero(s.valores[indiceAtual])}`).join(" · ")}
        </Text>
      ) : null}
    </View>
  );
}
