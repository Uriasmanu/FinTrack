import "../src/polyfills";
import "../global.css";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "nativewind";
import { Botao } from "@/components/botao";
import { ModalDialogo } from "@/components/confirmacao";
import { iniciarLembretes, useAbrirDestinoDoLembrete } from "@/lib/notificacoes";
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

  const pronto = dados !== null;
  useEffect(() => {
    if (!pronto) return;
    return iniciarLembretes();
  }, [pronto]);
  useAbrirDestinoDoLembrete(pronto && temaPronto);

  useEffect(() => {
    if (!tema) return;
    setColorScheme(tema === "escuro" ? "dark" : "light");
    setTemaPronto(true);
  }, [tema, setColorScheme]);

  if (falhou && !dados) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-fundo p-6">
        <Text className="text-center text-texto">Não foi possível carregar os dados.</Text>
        <Botao titulo="Tentar novamente" onPress={iniciar} />
      </View>
    );
  }

  if (!dados || !temaPronto) {
    return (
      <View className="flex-1 items-center justify-center bg-fundo">
        <ActivityIndicator color={cores.marca} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={cores.escuro ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: cores.fundo },
          headerTintColor: cores.texto,
          headerTitleStyle: { fontWeight: "700" },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: cores.fundo },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="contas" options={{ title: "Contas" }} />
        <Stack.Screen name="carro" options={{ title: "Carro" }} />
        <Stack.Screen name="investimentos" options={{ title: "Investimentos" }} />
        <Stack.Screen name="investimentos/ranking" options={{ title: "Ranking por DY" }} />
        <Stack.Screen name="jiujitsu" options={{ title: "Jiu-jitsu" }} />
        <Stack.Screen name="academia" options={{ title: "Academia" }} />
        <Stack.Screen name="mercado/[chave]" options={{ title: "Produto" }} />
        <Stack.Screen name="mercado/historico" options={{ title: "Compras" }} />
        <Stack.Screen name="mercado/compra" options={{ title: "Compra" }} />
        <Stack.Screen name="mercado/importar" options={{ title: "Importar compra" }} />
        <Stack.Screen name="mercado/detalhe-produto" options={{ title: "Produto" }} />
        <Stack.Screen name="mercado/lista" options={{ title: "Lista de Compras" }} />
        <Stack.Screen name="mercado/produtos" options={{ title: "Produtos" }} />
        <Stack.Screen name="categorias" options={{ title: "Categorias" }} />
        <Stack.Screen name="configuracoes" options={{ title: "Configurações" }} />
        <Stack.Screen name="transacoes/nova" options={{ title: "Nova transação" }} />
        <Stack.Screen name="transacoes/[id]" options={{ title: "Editar transação" }} />
      </Stack>
      <ModalDialogo />
    </>
  );
}
