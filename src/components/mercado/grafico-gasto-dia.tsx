import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Line, Rect, Text as SvgText } from "react-native-svg";
import { formatarMoeda } from "@/lib/calculos";
import type { GastoDia } from "@/lib/mercado-graficos";
import { useCores } from "@/tema";

const ALTURA = 120;
const BASE = 18;
const FOLGA_LATERAL = 8;
const DIAS_ROTULADOS = [1, 10, 20];

export function GraficoGastoDia({ dias }: { dias: GastoDia[] }) {
  const cores = useCores();
  const [largura, setLargura] = useState(0);
  const [selecionado, setSelecionado] = useState<number | null>(null);

  const maximo = Math.max(...dias.map((d) => d.valor), 0);
  const area = Math.max(largura - FOLGA_LATERAL * 2, 0);
  const passo = dias.length > 0 ? area / dias.length : 0;
  const larguraBarra = Math.max(passo - 2, 1);
  const atual = dias.find((d) => d.dia === selecionado);
  const ultimoDia = dias.length;

  return (
    <View className="gap-1" onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
      {largura > 0 ? (
        <Svg width={largura} height={ALTURA + BASE}>
          <Line x1={FOLGA_LATERAL} y1={ALTURA} x2={largura - FOLGA_LATERAL} y2={ALTURA} stroke={cores.borda} strokeWidth={1} />
          {dias.map((d, i) => {
            const altura = maximo > 0 ? (d.valor / maximo) * (ALTURA - 8) : 0;
            return (
              <Rect
                key={d.dia}
                x={FOLGA_LATERAL + i * passo + 1}
                y={ALTURA - altura}
                width={larguraBarra}
                height={altura}
                rx={2}
                fill={d.dia === selecionado ? cores.marca : cores.marcaClara}
                stroke={cores.marca}
                strokeWidth={d.valor > 0 ? 1 : 0}
                onPress={() => setSelecionado(d.dia)}
              />
            );
          })}
          {[...DIAS_ROTULADOS, ultimoDia].map((dia) => (
            <SvgText
              key={dia}
              x={FOLGA_LATERAL + (dia - 1) * passo + passo / 2}
              y={ALTURA + 13}
              fontSize={10}
              fill={cores.suave}
              textAnchor="middle"
            >
              {dia}
            </SvgText>
          ))}
        </Svg>
      ) : (
        <View style={{ height: ALTURA + BASE }} />
      )}
      <Text className="text-xs text-suave">
        {atual ? `Dia ${atual.dia}: ${formatarMoeda(atual.valor)}` : "Toque numa barra para ver o gasto do dia."}
      </Text>
    </View>
  );
}
