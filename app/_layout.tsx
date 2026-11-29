import "../src/polyfills";
import "../global.css";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { Stack } from "expo-router";
import { useFinanceStore } from "@/stores/useFinanceStore";

export default function RootLayout() {
  const dados = useFinanceStore((s) => s.dados);

  useEffect(() => {
    void useFinanceStore.getState().inicializar();
  }, []);

  if (!dados) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: "FinTrack" }} />
      <Stack.Screen name="configuracoes" options={{ title: "Configurações" }} />
    </Stack>
  );
}
