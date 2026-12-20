import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Cartao } from "@/components/cartao";
import { alertar } from "@/components/confirmacao";
import { Pagina, Cabecalho } from "@/components/pagina";
import { Segmento } from "@/components/segmento";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";
import type { Tema } from "@/types";

type NomeIcone = ComponentProps<typeof Ionicons>["name"];

function Linha({ texto, destino, icone }: { texto: string; destino: string; icone: NomeIcone }) {
  const router = useRouter();
  const cores = useCores();
  return (
    <Pressable onPress={() => router.push(destino as never)} className="flex-row items-center gap-3 py-2 active:opacity-70">
      <View className="h-10 w-10 items-center justify-center rounded-[14px] bg-marca-clara">
        <Ionicons name={icone} size={20} color={cores.marca} />
      </View>
      <Text className="flex-1 text-base font-medium text-texto">{texto}</Text>
      <Ionicons name="chevron-forward" size={18} color={cores.suave} />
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
      void alertar("Não foi possível trocar o tema", "A alteração não foi salva.");
    }
  }

  return (
    <Pagina>
      <Cabecalho titulo="Mais" />
      <View className="gap-4 p-4">
        <Cartao>
          <Linha texto="Contas" destino="/contas" icone="wallet-outline" />
          <Linha texto="Cartões" destino="/cartoes" icone="card-outline" />
          <Linha texto="Investimentos" destino="/investimentos" icone="trending-up-outline" />
          <Linha texto="Carro" destino="/carro" icone="car-outline" />
          <Linha texto="Jiu-jitsu" destino="/jiujitsu" icone="body-outline" />
          <Linha texto="Academia" destino="/academia" icone="barbell-outline" />
          <Linha texto="Categorias" destino="/categorias" icone="pricetags-outline" />
          <Linha texto="Configurações" destino="/configuracoes" icone="settings-outline" />
        </Cartao>
        <Cartao>
          <Text className="text-sm font-semibold text-suave">Tema</Text>
          <Segmento<Tema>
            opcoes={[
              { valor: "claro", texto: "Claro" },
              { valor: "escuro", texto: "Escuro" },
            ]}
            valor={tema}
            onChange={(t) => void trocarTema(t)}
          />
        </Cartao>
      </View>
    </Pagina>
  );
}
