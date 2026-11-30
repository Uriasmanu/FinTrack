import { useColorScheme } from "nativewind";

export function useCores() {
  const { colorScheme } = useColorScheme();
  const escuro = colorScheme === "dark";
  return {
    escuro,
    fundo: escuro ? "#0a0a0a" : "#fafafa",
    superficie: escuro ? "#171717" : "#ffffff",
    texto: escuro ? "#f5f5f5" : "#171717",
    destaque: "#2563eb",
  };
}
