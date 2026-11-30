import type { ColorValue } from "react-native";
import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useCores } from "@/tema";

type Icone = keyof typeof Ionicons.glyphMap;

function icone(nome: Icone) {
  return ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name={nome} size={size} color={color} />;
}

export default function AbasLayout() {
  const cores = useCores();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: cores.superficie },
        headerTintColor: cores.texto,
        tabBarStyle: { backgroundColor: cores.superficie },
        tabBarActiveTintColor: cores.destaque,
        sceneStyle: { backgroundColor: cores.fundo },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Início", tabBarIcon: icone("home-outline") }} />
      <Tabs.Screen name="transacoes" options={{ title: "Transações", tabBarIcon: icone("swap-vertical-outline") }} />
      <Tabs.Screen name="contas" options={{ title: "Contas", tabBarIcon: icone("wallet-outline") }} />
      <Tabs.Screen name="mais" options={{ title: "Mais", tabBarIcon: icone("menu-outline") }} />
    </Tabs>
  );
}
