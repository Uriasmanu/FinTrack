import "../src/polyfills";
import "../global.css";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { Stack } from "expo-router";
import { useColorScheme } from "nativewind";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";

export default function RootLayout() {
  const dados = useFinanceStore((s) => s.dados);
  const tema = dados?.config.tema;
  const { setColorScheme } = useColorScheme();
  const cores = useCores();

  useEffect(() => {
    void useFinanceStore.getState().inicializar();
  }, []);

  useEffect(() => {
    if (tema) setColorScheme(tema === "escuro" ? "dark" : "light");
  }, [tema, setColorScheme]);

  if (!dados) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-neutral-950">
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: cores.superficie },
        headerTintColor: cores.texto,
        contentStyle: { backgroundColor: cores.fundo },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="categorias" options={{ title: "Categorias" }} />
      <Stack.Screen name="configuracoes" options={{ title: "Configurações" }} />
      <Stack.Screen name="transacoes/nova" options={{ title: "Nova transação" }} />
      <Stack.Screen name="transacoes/[id]" options={{ title: "Editar transação" }} />
    </Stack>
  );
}
