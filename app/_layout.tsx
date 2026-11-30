import "../src/polyfills";
import "../global.css";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Stack } from "expo-router";
import { useColorScheme } from "nativewind";
import { Botao } from "@/components/botao";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";

export default function RootLayout() {
  const dados = useFinanceStore((s) => s.dados);
  const tema = dados?.config.tema;
  const { setColorScheme } = useColorScheme();
  const cores = useCores();
  const [falhou, setFalhou] = useState(false);
  const [temaPronto, setTemaPronto] = useState(false);

  const iniciar = useCallback(() => {
    setFalhou(false);
    useFinanceStore.getState().inicializar().catch(() => setFalhou(true));
  }, []);

  useEffect(() => {
    iniciar();
  }, [iniciar]);

  useEffect(() => {
    if (!tema) return;
    setColorScheme(tema === "escuro" ? "dark" : "light");
    setTemaPronto(true);
  }, [tema, setColorScheme]);

  if (falhou && !dados) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-white p-6 dark:bg-neutral-950">
        <Text className="text-center text-neutral-900 dark:text-neutral-100">Não foi possível carregar os dados.</Text>
        <Botao titulo="Tentar novamente" onPress={iniciar} />
      </View>
    );
  }

  if (!dados || !temaPronto) {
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
