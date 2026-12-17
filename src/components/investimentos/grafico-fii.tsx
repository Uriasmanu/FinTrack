import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Polyline } from "react-native-svg";
import { formatarMoeda } from "@/lib/calculos";
import type { PontoMensalFii } from "@/lib/calculos-fii";
import { nomeDoMes } from "@/lib/periodo";
import { useCores } from "@/tema";

const ALTURA = 56;
const MARGEM = 8;

function rotuloMes(competencia: string): string {
  const mes = Number(competencia.slice(5, 7)) - 1;
  return nomeDoMes(mes).slice(0, 3);
}

type PontoXY = { x: number; y: number | null };

/** null quebra a linha em segmentos (mês sem dado não vira ponto zero nem interpola). */
function escalar(valores: (number | null)[], largura: number): PontoXY[] {
  const area = Math.max(largura - MARGEM * 2, 0);
  const altura = ALTURA - MARGEM * 2;
  const passo = valores.length > 1 ? area / (valores.length - 1) : 0;
  const conhecidos = valores.filter((v): v is number => v !== null);
  if (conhecidos.length === 0) return valores.map((_, i) => ({ x: MARGEM + i * passo, y: null }));
  const menor = Math.min(...conhecidos);
  const maior = Math.max(...conhecidos);
  const amplitude = maior - menor;
  const piso = amplitude === 0 ? menor - 0.5 : menor - amplitude * 0.15;
  const teto = amplitude === 0 ? maior + 0.5 : maior + amplitude * 0.15;
  return valores.map((v, i) => ({
    x: MARGEM + i * passo,
    y: v === null ? null : MARGEM + altura * (1 - (v - piso) / (teto - piso)),
  }));
}

function segmentosDe(pontos: PontoXY[]): string[] {
  const grupos: string[] = [];
  let atual: string[] = [];
  for (const p of pontos) {
    if (p.y === null) {
      if (atual.length > 1) grupos.push(atual.join(" "));
      atual = [];
      continue;
    }
    atual.push(`${p.x},${p.y}`);
  }
  if (atual.length > 1) grupos.push(atual.join(" "));
  return grupos;
}

type PropsLinha = {
  titulo: string;
  valores: (number | null)[];
  largura: number;
  cor: string;
  selecionado: number;
  onSelecionar: (i: number) => void;
};

const ALTURA_COMPACTA = 22;

function MiniLinha({ titulo, valores, largura, cor, selecionado, onSelecionar }: PropsLinha) {
  const pontos = escalar(valores, largura);
  const segmentos = segmentosDe(pontos);
  const valorSelecionado = valores[selecionado];
  const comValor = valores.filter((v): v is number => v !== null).length;

  return (
    <View className="gap-4">
      <View className="gap-0.5">
        <Text className="text-[10px] font-semibold uppercase tracking-wide text-suave" numberOfLines={1}>
          {titulo}
        </Text>
        <Text className="text-xs font-semibold text-texto">
          {valorSelecionado === null ? "sem dado" : formatarMoeda(valorSelecionado)}
        </Text>
      </View>
      {largura === 0 ? (
        <View style={{ height: comValor >= 2 ? ALTURA : ALTURA_COMPACTA }} />
      ) : comValor === 0 ? (
        <View style={{ height: ALTURA_COMPACTA }} className="justify-center">
          <Text className="text-[10px] text-suave">sem histórico suficiente</Text>
        </View>
      ) : comValor === 1 ? (
        <View style={{ height: ALTURA_COMPACTA }} className="flex-row items-center">
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: cor }} />
        </View>
      ) : (
        <Svg width={largura} height={ALTURA}>
          {segmentos.map((s, i) => (
            <Polyline key={i} points={s} fill="none" stroke={cor} strokeWidth={2.5} strokeLinejoin="round" />
          ))}
          {pontos.map((p, i) =>
            p.y === null ? null : (
              <Circle key={i} cx={p.x} cy={p.y} r={i === selecionado ? 6 : 4} fill={cor} onPress={() => onSelecionar(i)} />
            )
          )}
        </Svg>
      )}
    </View>
  );
}

export function GraficoFii({ pontos }: { pontos: PontoMensalFii[] }) {
  const cores = useCores();
  const [largura, setLargura] = useState(0);
  const [selecionado, setSelecionado] = useState(pontos.length - 1);

  return (
    <View className="gap-5" onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
      <MiniLinha
        titulo="Preço da cota"
        valores={pontos.map((p) => p.precoCota)}
        largura={largura}
        cor={cores.marca}
        selecionado={selecionado}
        onSelecionar={setSelecionado}
      />
      <View style={{ marginTop: 44 }}>
        <MiniLinha
          titulo="Dividendo por cota"
          valores={pontos.map((p) => p.dividendoPorCota)}
          largura={largura}
          cor={cores.receita}
          selecionado={selecionado}
          onSelecionar={setSelecionado}
        />
      </View>
      <View className="flex-row justify-between px-1">
        {pontos.map((p, i) => (
          <Text key={p.competencia} className={`text-[10px] ${i === selecionado ? "font-bold text-texto" : "text-suave"}`}>
            {rotuloMes(p.competencia)}
          </Text>
        ))}
      </View>
    </View>
  );
}
