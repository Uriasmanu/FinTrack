import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Polyline } from "react-native-svg";
import { formatarConsumo } from "@/lib/carro";
import { formatarData } from "@/lib/calculos";
import { escalarGrafico } from "@/lib/grafico";
import { useCores } from "@/tema";

export type PontoConsumo = { data: string; consumo: number; litros: number; kmRodados: number };

type Props = { pontos: PontoConsumo[]; media: number | null };

const ALTURA = 160;
const MARGEM = 14;

function numero(n: number): string {
  return String(Math.round(n * 10) / 10).replace(".", ",");
}

export function GraficoConsumo({ pontos, media }: Props) {
  const cores = useCores();
  const [largura, setLargura] = useState(0);
  const [selecionado, setSelecionado] = useState<number | null>(null);

  if (pontos.length < 2) {
    return (
      <Text className="py-2 text-sm text-suave">
        Anote Litros e Km em pelo menos 2 abastecimentos para ver o gráfico.
      </Text>
    );
  }

  const area = Math.max(largura - MARGEM * 2, 0);
  const { pontos: xy, yMedia } = escalarGrafico(
    pontos.map((p) => p.consumo),
    media,
    area,
    ALTURA - MARGEM * 2
  );
  const coordenadas = xy.map((p) => ({ x: p.x + MARGEM, y: p.y + MARGEM }));
  const atual = (selecionado !== null ? pontos[selecionado] : undefined) ?? pontos[pontos.length - 1];

  return (
    <View className="gap-2" onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
      {largura > 0 ? (
        <Svg width={largura} height={ALTURA}>
          {yMedia !== null ? (
            <Line
              x1={MARGEM}
              x2={largura - MARGEM}
              y1={yMedia + MARGEM}
              y2={yMedia + MARGEM}
              stroke={cores.suave}
              strokeWidth={1}
              strokeDasharray="5 4"
            />
          ) : null}
          <Polyline
            points={coordenadas.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke={cores.marca}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          {coordenadas.map((p, i) => (
            <Circle key={`ponto-${i}`} cx={p.x} cy={p.y} r={i === (selecionado ?? pontos.length - 1) ? 6 : 4} fill={cores.marca} />
          ))}
          {coordenadas.map((p, i) => (
            <Circle key={`toque-${i}`} cx={p.x} cy={p.y} r={16} fill="transparent" onPress={() => setSelecionado(i)} />
          ))}
        </Svg>
      ) : (
        <View style={{ height: ALTURA }} />
      )}
      <View className="gap-0.5">
        <Text className="text-sm font-semibold text-texto">
          {formatarData(atual.data)} · {formatarConsumo(atual.consumo)}
        </Text>
        <Text className="text-xs text-suave">
          {numero(atual.litros)} L · {numero(atual.kmRodados)} Km
          {media !== null ? ` · média ${formatarConsumo(media)}` : ""}
        </Text>
      </View>
    </View>
  );
}
