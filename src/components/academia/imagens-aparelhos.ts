import type { ImageSourcePropType } from "react-native";

/** require() precisa de caminho estático; por isso esse mapa fica separado da lib pura em @/lib/academia. */
export const IMAGENS_APARELHOS: Partial<Record<string, ImageSourcePropType>> = {
  "supino-reto": require("../../../assets/exercicios/supino-reto.webp"),
  "supino-inclinado": require("../../../assets/exercicios/supino-inclinado.png"),
  "peck-deck": require("../../../assets/exercicios/peck-deck.png"),
  "puxada-frente": require("../../../assets/exercicios/puxada-frente.png"),
  "remada-baixa": require("../../../assets/exercicios/remada-baixa.png"),
  "leg-press": require("../../../assets/exercicios/leg-press.webp"),
  "cadeira-extensora": require("../../../assets/exercicios/cadeira-extensora.webp"),
  "mesa-flexora": require("../../../assets/exercicios/mesa-flexora.webp"),
  desenvolvimento: require("../../../assets/exercicios/desenvolvimento.png"),
  "elevacao-lateral": require("../../../assets/exercicios/elevacao-lateral.png"),
  "rosca-polia": require("../../../assets/exercicios/rosca-polia.png"),
  "triceps-polia": require("../../../assets/exercicios/triceps-polia.jpg"),
};
