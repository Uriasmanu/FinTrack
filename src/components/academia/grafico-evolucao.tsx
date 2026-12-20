import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Defs, Line, LinearGradient, Polygon, Polyline, Stop, Text as SvgText } from "react-native-svg";
import { useCores } from "@/tema";
import type { PontoEvolucao } from "@/lib/academia";

const ALTURA = 180;
const MARGEM_ESQUERDA = 32;
const MARGEM_DIREITA = 12;
const MARGEM_TOPO = 16;
const MARGEM_BASE = 24;

export type MetricaEvolucao = "carga" | "volume";

type Props = { pontos: PontoEvolucao[]; metrica?: MetricaEvolucao; cardio?: boolean };

export function GraficoEvolucao({ pontos, metrica = "carga", cardio = false }: Props) {
  const unidade = cardio ? (metrica === "carga" ? "" : "min") : "kg";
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

  const valor = (p: PontoEvolucao) => (metrica === "carga" ? p.cargaMaxima : p.volume);
  const maximo = Math.max(...pontos.map(valor));
  const topoEscala = maximo > 0 ? maximo * 1.15 : 1;
  const areaLargura = Math.max(largura - MARGEM_ESQUERDA - MARGEM_DIREITA, 0);
  const areaAltura = ALTURA - MARGEM_TOPO - MARGEM_BASE;

  const x = (i: number) => MARGEM_ESQUERDA + (pontos.length === 1 ? areaLargura / 2 : (i / (pontos.length - 1)) * areaLargura);
  const y = (carga: number) => MARGEM_TOPO + areaAltura - (carga / topoEscala) * areaAltura;

  const linha = pontos.map((p, i) => `${x(i)},${y(valor(p))}`).join(" ");
  const base = ALTURA - MARGEM_BASE;
  const area = `${linha} ${x(pontos.length - 1)},${base} ${x(0)},${base}`;
  const ultimo = pontos.length - 1;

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
            {Math.round(topoEscala)}{unidade}
          </SvgText>
          <SvgText x={2} y={ALTURA - MARGEM_BASE + 4} fontSize={10} fill={cores.suave}>
            0{unidade}
          </SvgText>
          <Defs>
            <LinearGradient id="preenchimento" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={cores.marca} stopOpacity={0.35} />
              <Stop offset="1" stopColor={cores.marca} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Polygon points={area} fill="url(#preenchimento)" />
          <Polyline points={linha} fill="none" stroke={cores.marca} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
          {pontos.map((p, i) => (
            <Circle
              key={p.data}
              cx={x(i)}
              cy={y(valor(p))}
              r={i === selecionado || (selecionado === null && i === ultimo) ? 6 : 3.5}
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
          {pontos[selecionado].data} · {cardio
            ? metrica === "carga"
              ? `nível ${Math.round(valor(pontos[selecionado]))}`
              : `${Math.round(valor(pontos[selecionado]))} min`
            : `${Math.round(valor(pontos[selecionado]))}kg${metrica === "volume" ? " de volume" : ""}`}
        </Text>
      ) : null}
    </View>
  );
}
