import { memo } from "react";
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from "react-native-svg";
import {
  ARTE_ALTURA,
  ARTE_LARGURA,
  ELEMENTOS_ARTE,
  PALETA_ARTE,
  SOMBRA_ARTE,
} from "@/components/carro/carro-208-arte";
import { useCores } from "@/tema";

type Props = { largura: number };

function Carro208Base({ largura }: Props) {
  const { escuro } = useCores();
  const cores: Record<string, string> = PALETA_ARTE[escuro ? "escuro" : "claro"];

  return (
    <Svg
      width={largura}
      height={(largura * ARTE_ALTURA) / ARTE_LARGURA}
      viewBox={`0 0 ${ARTE_LARGURA} ${ARTE_ALTURA}`}
      accessibilityLabel="Peugeot 208 em vista isométrica"
    >
      <Defs>
        <RadialGradient id="sombra-carro" cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0" stopColor="#000000" stopOpacity={escuro ? 0.55 : 0.24} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={SOMBRA_ARTE.cx} cy={SOMBRA_ARTE.cy} rx={SOMBRA_ARTE.rx} ry={SOMBRA_ARTE.ry} fill="url(#sombra-carro)" />
      {ELEMENTOS_ARTE.map((e, i) => (
        <Path
          key={i}
          d={e.d}
          fill={e.f ? cores[e.f] : "none"}
          fillOpacity={e.o ?? 1}
          stroke={e.s ? cores[e.s] : "none"}
          strokeWidth={e.w ?? 0}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
    </Svg>
  );
}

export const Carro208 = memo(Carro208Base);
