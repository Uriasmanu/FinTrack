import type { ComponentProps } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Tabs, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";

type NomeIcone = ComponentProps<typeof Ionicons>["name"];
type BarraProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

const ABAS: Record<string, { titulo: string; ativo: NomeIcone; inativo: NomeIcone }> = {
  index: { titulo: "Início", ativo: "home", inativo: "home-outline" },
  transacoes: { titulo: "Extrato", ativo: "list", inativo: "list-outline" },
  mercado: { titulo: "Mercado", ativo: "cart", inativo: "cart-outline" },
  investimentos: { titulo: "Investimentos", ativo: "trending-up", inativo: "trending-up-outline" },
  mais: { titulo: "Mais", ativo: "ellipsis-horizontal-circle", inativo: "ellipsis-horizontal-circle-outline" },
};

function BarraAbas({ state, navigation }: BarraProps) {
  const cores = useCores();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const temConta = useFinanceStore((s) => (s.dados?.contas.length ?? 0) > 0);
  const focada = state.routes[state.index]?.name;

  function irPara(nome: string) {
    const rota = state.routes.find((r) => r.name === nome);
    if (!rota) return;
    const evento = navigation.emit({ type: "tabPress", target: rota.key, canPreventDefault: true });
    if (!evento.defaultPrevented) navigation.navigate(nome as never);
  }

  function lancar() {
    if (temConta) {
      router.push("/transacoes/nova" as never);
      return;
    }
    Alert.alert("Cadastre uma conta", "Para lançar uma transação, crie uma conta primeiro.");
    router.push("/contas" as never);
  }

  function aba(nome: string) {
    const { titulo, ativo, inativo } = ABAS[nome];
    const selecionada = focada === nome;
    return (
      <Pressable
        onPress={() => irPara(nome)}
        accessibilityRole="button"
        accessibilityLabel={titulo}
        className="flex-1 items-center gap-1 py-1"
      >
        <Ionicons name={selecionada ? ativo : inativo} size={24} color={selecionada ? cores.marca : cores.suave} />
        <Text className={`text-[11px] ${selecionada ? "font-bold text-marca" : "text-suave"}`}>{titulo}</Text>
      </Pressable>
    );
  }

  return (
    <View
      className="flex-row items-center border-t border-borda bg-superficie px-3 pt-2"
      style={{ paddingBottom: Math.max(bottom, 8) }}
    >
      {aba("index")}
      {aba("transacoes")}
      <View className="w-20 items-center">
        <Pressable
          onPress={lancar}
          accessibilityLabel="Nova transação"
          className="h-14 w-14 items-center justify-center rounded-[20px] bg-marca active:opacity-80"
        >
          <Ionicons name="add" size={30} color={cores.marcaSobre} />
        </Pressable>
      </View>
      {aba("mercado")}
      {aba("investimentos")}
      {aba("mais")}
    </View>
  );
}

export default function AbasLayout() {
  const cores = useCores();
  return (
    <Tabs
      tabBar={(props) => <BarraAbas {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: cores.fundo } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="transacoes" />
      <Tabs.Screen name="mercado" />
      <Tabs.Screen name="investimentos" />
      <Tabs.Screen name="mais" />
    </Tabs>
  );
}
