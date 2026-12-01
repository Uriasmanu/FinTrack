import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Polygon, Text as SvgText, TSpan } from "react-native-svg";
import { CONFIANCA_MAXIMA, type EixoRadar } from "@/lib/jiujitsu";
import { pontosDoRadar, quebrarRotulo } from "@/lib/radar";
import { useCores } from "@/tema";

const LADO_MAXIMO = 320;
const MARGEM_ROTULO = 72;
const MAX_CARACTERES_LINHA = 9;
const ALTURA_LINHA = 12;
const ANEIS = [2.5, 5, 7.5, 10];

export function Radar({ eixos }: { eixos: EixoRadar[] }) {
  const cores = useCores();
  const [largura, setLargura] = useState(0);
  const [selecionado, setSelecionado] = useState<string | null>(null);

  const lado = Math.min(largura, LADO_MAXIMO);
  const centro = lado / 2;
  const raio = Math.max(centro - MARGEM_ROTULO, 0);
  const valores = eixos.map((e) => e.valor);
  const pontos = pontosDoRadar(valores, CONFIANCA_MAXIMA, raio);
  const pontas = pontosDoRadar(valores.map(() => CONFIANCA_MAXIMA), CONFIANCA_MAXIMA, raio);
  const rotulos = pontosDoRadar(valores.map(() => CONFIANCA_MAXIMA), CONFIANCA_MAXIMA, raio + 18);
  const atual = eixos.find((e) => e.id === selecionado);

  return (
    <View className="items-center gap-2" onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
      {lado > 0 ? (
        <Svg width={lado} height={lado}>
          {ANEIS.map((a) => (
            <Polygon
              key={a}
              points={pontosDoRadar(valores.map(() => a), CONFIANCA_MAXIMA, raio)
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
          <Polygon
            points={pontos.map((p) => `${centro + p.x},${centro + p.y}`).join(" ")}
            fill={cores.marca}
            fillOpacity={0.25}
            stroke={cores.marca}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          {pontos.map((p, i) => (
            <Circle key={`ponto-${i}`} cx={centro + p.x} cy={centro + p.y} r={eixos[i].id === selecionado ? 6 : 4} fill={cores.marca} />
          ))}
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
      {atual ? (
        <Text className="text-sm font-semibold text-texto">
          {atual.rotulo} · {String(Math.round(atual.valor * 10) / 10).replace(".", ",")}
        </Text>
      ) : null}
    </View>
  );
}
