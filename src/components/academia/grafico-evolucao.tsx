import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Polyline, Text as SvgText } from "react-native-svg";
import { useCores } from "@/tema";
import type { PontoEvolucao } from "@/lib/academia";

const ALTURA = 180;
const MARGEM_ESQUERDA = 32;
const MARGEM_DIREITA = 12;
const MARGEM_TOPO = 16;
const MARGEM_BASE = 24;

type Props = { pontos: PontoEvolucao[] };

export function GraficoEvolucao({ pontos }: Props) {
  const cores = useCores();
  const [largura, setLargura] = useState(0);
  const [selecionado, setSelecionado] = useState<number | null>(null);

  if (pontos.length === 0) {
    return (
      <View className="items-center justify-center" style={{ height: ALTURA }}>
        <Text className="text-sm text-suave">Nenhuma série registrada ainda nesse aparelho.</Text>
      </View>
    );
  }

  const cargaMaxima = Math.max(...pontos.map((p) => p.cargaMaxima));
  const topoEscala = cargaMaxima > 0 ? cargaMaxima * 1.15 : 1;
  const areaLargura = Math.max(largura - MARGEM_ESQUERDA - MARGEM_DIREITA, 0);
  const areaAltura = ALTURA - MARGEM_TOPO - MARGEM_BASE;

  const x = (i: number) => MARGEM_ESQUERDA + (pontos.length === 1 ? areaLargura / 2 : (i / (pontos.length - 1)) * areaLargura);
  const y = (carga: number) => MARGEM_TOPO + areaAltura - (carga / topoEscala) * areaAltura;

  const linha = pontos.map((p, i) => `${x(i)},${y(p.cargaMaxima)}`).join(" ");

  return (
    <View className="gap-2" onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
      {largura > 0 ? (
        <Svg width={largura} height={ALTURA}>
          <Line x1={MARGEM_ESQUERDA} y1={MARGEM_TOPO} x2={largura - MARGEM_DIREITA} y2={MARGEM_TOPO} stroke={cores.borda} strokeWidth={1} />
          <Line
            x1={MARGEM_ESQUERDA}
            y1={ALTURA - MARGEM_BASE}
            x2={largura - MARGEM_DIREITA}
            y2={ALTURA - MARGEM_BASE}
            stroke={cores.borda}
            strokeWidth={1}
          />
          <SvgText x={2} y={MARGEM_TOPO + 4} fontSize={10} fill={cores.suave}>
            {Math.round(topoEscala)}kg
          </SvgText>
          <SvgText x={2} y={ALTURA - MARGEM_BASE + 4} fontSize={10} fill={cores.suave}>
            0kg
          </SvgText>
          <Polyline points={linha} fill="none" stroke={cores.marca} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
          {pontos.map((p, i) => (
            <Circle
              key={p.data}
              cx={x(i)}
              cy={y(p.cargaMaxima)}
              r={i === selecionado ? 7 : 5}
              fill={cores.marca}
              onPress={() => setSelecionado(i)}
            />
          ))}
          <SvgText x={x(0)} y={ALTURA - 6} fontSize={10} fill={cores.suave} textAnchor="start">
            {pontos[0].data.slice(5)}
          </SvgText>
          {pontos.length > 1 ? (
            <SvgText x={x(pontos.length - 1)} y={ALTURA - 6} fontSize={10} fill={cores.suave} textAnchor="end">
              {pontos[pontos.length - 1].data.slice(5)}
            </SvgText>
          ) : null}
        </Svg>
      ) : (
        <View style={{ height: ALTURA }} />
      )}
      {selecionado !== null ? (
        <Text className="text-center text-sm font-semibold text-texto">
          {pontos[selecionado].data} · {pontos[selecionado].cargaMaxima}kg
        </Text>
      ) : null}
    </View>
  );
}
