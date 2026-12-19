import { View } from "react-native";
import Body, { type ExtendedBodyPart } from "react-native-body-highlighter";
import { GRUPOS_MUSCULARES, SLUGS_CORPO_RN, type GrupoMuscular, type NivelFadiga } from "@/lib/academia";
import { useCores } from "@/tema";

type Props = {
  fadiga: Record<GrupoMuscular, NivelFadiga>;
  lado: "front" | "back";
};

export function CorpoAcademia({ fadiga, lado }: Props) {
  const cores = useCores();

  const dados: ExtendedBodyPart[] = GRUPOS_MUSCULARES.flatMap((grupo) => {
    const nivel = fadiga[grupo];
    if (nivel === 0) return [];
    return SLUGS_CORPO_RN[grupo].map((slug) => ({ slug, intensity: nivel }));
  });

  return (
    <View style={{ alignItems: "center" }}>
      <Body
        data={dados}
        side={lado}
        scale={1.1}
        colors={[cores.receita, cores.alerta, cores.despesa]}
        defaultFill={cores.elevada}
        border="none"
        hiddenParts={["head", "hair"]}
      />
    </View>
  );
}
