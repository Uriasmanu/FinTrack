import { Alert, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Chips } from "@/components/chips";
import { Cartao } from "@/components/cartao";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { Tema } from "@/types";

function Linha({ texto, destino }: { texto: string; destino: string }) {
  const router = useRouter();
  return (
    <Pressable onPress={() => router.push(destino as never)} className="py-3">
      <Text className="text-base text-neutral-900 dark:text-neutral-100">{texto}</Text>
    </Pressable>
  );
}

export default function Mais() {
  const tema = useFinanceStore((s) => s.dados?.config.tema ?? "claro");
  const atualizarConfig = useFinanceStore((s) => s.atualizarConfig);

  async function trocarTema(novo: Tema) {
    try {
      await atualizarConfig({ tema: novo });
    } catch {
      Alert.alert("Não foi possível trocar o tema", "A alteração não foi salva.");
    }
  }

  return (
    <View className="flex-1 gap-4 p-4">
      <Cartao>
        <Linha texto="Categorias" destino="/categorias" />
        <Linha texto="Configurações" destino="/configuracoes" />
      </Cartao>
      <Cartao>
        <Text className="font-medium text-neutral-900 dark:text-neutral-100">Tema</Text>
        <Chips<Tema>
          opcoes={[
            { valor: "claro", texto: "Claro" },
            { valor: "escuro", texto: "Escuro" },
          ]}
          valor={tema}
          onChange={(t) => void trocarTema(t)}
        />
      </Cartao>
    </View>
  );
}
