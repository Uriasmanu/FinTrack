import { useColorScheme } from "nativewind";

/** Hex dos mesmos tokens de global.css, para quem não aceita classe (cabeçalhos, ícones). */
export const PALETAS = {
  claro: {
    fundo: "#f5f5f9",
    superficie: "#ffffff",
    elevada: "#ecebf3",
    borda: "#e2e1ec",
    texto: "#1a1a26",
    suave: "#67667a",
    marca: "#4338ca",
    marcaSobre: "#ffffff",
    marcaClara: "#e3e1f8",
    receita: "#1b8a57",
    despesa: "#c4452f",
    alerta: "#b27414",
    azul: "#2563eb",
    naval: "#1e3a8a",
    navalFundo: "#e1e8f7",
  },
  escuro: {
    fundo: "#0e0e14",
    superficie: "#16161e",
    elevada: "#1e1e28",
    borda: "#292935",
    texto: "#eeeef5",
    suave: "#9696a8",
    marca: "#a5a0ff",
    marcaSobre: "#17154a",
    marcaClara: "#25224d",
    receita: "#4cc58a",
    despesa: "#ef7b66",
    alerta: "#e0a94a",
    azul: "#60a5fa",
    naval: "#6087dc",
    navalFundo: "#111a33",
  },
} as const;

export function useCores() {
  const { colorScheme } = useColorScheme();
  const escuro = colorScheme === "dark";
  return { escuro, ...PALETAS[escuro ? "escuro" : "claro"] };
}
