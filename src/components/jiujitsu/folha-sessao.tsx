import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Botao } from "@/components/botao";
import { ROTULOS_TIPO_TECNICA, TIPOS_TECNICA, tecnicasDoTipo } from "@/lib/jiujitsu";
import { useCores } from "@/tema";
import type { Tecnica } from "@/types";

type Props = {
  tecnicas: Tecnica[];
  selecionadasHoje: string[];
  onFechar: () => void;
  onSalvar: (tecnicaIds: string[]) => Promise<void>;
};

export function FolhaSessao({ tecnicas, selecionadasHoje, onFechar, onSalvar }: Props) {
  const [selecionadas, setSelecionadas] = useState<string[]>(selecionadasHoje);
  const [salvando, setSalvando] = useState(false);
  const cores = useCores();
  const { top, bottom } = useSafeAreaInsets();

  function alternar(id: string) {
    setSelecionadas((atual) => (atual.includes(id) ? atual.filter((a) => a !== id) : [...atual, id]));
  }

  async function salvar() {
    setSalvando(true);
    try {
      await onSalvar(selecionadas);
      onFechar();
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onFechar}>
      <SafeAreaProvider>
        <View className="flex-1 bg-fundo" style={{ paddingTop: top + 16, paddingBottom: bottom + 16 }}>
          <View className="gap-1 px-4 pb-2">
            <Text className="text-2xl font-bold tracking-tight text-texto">Treino de hoje</Text>
            <Text className="text-xs text-suave">Marque as técnicas que você treinou ou rolou hoje.</Text>
          </View>
          <ScrollView className="flex-1 px-4">
            {TIPOS_TECNICA.map((tipo) => {
              const doTipo = tecnicasDoTipo(tecnicas, tipo);
              if (doTipo.length === 0) return null;
              return (
                <View key={tipo} className="gap-1 pb-4">
                  <Text className="text-xs font-semibold uppercase tracking-wide text-suave">{ROTULOS_TIPO_TECNICA[tipo]}</Text>
                  <View className="rounded-2xl border border-borda bg-superficie px-4">
                    {doTipo.map((t, i) => {
                      const marcado = selecionadas.includes(t.id);
                      return (
                        <Pressable
                          key={t.id}
                          onPress={() => alternar(t.id)}
                          className={`flex-row items-center gap-3 py-3 active:opacity-70 ${i > 0 ? "border-t border-borda" : ""}`}
                        >
                          <Ionicons
                            name={marcado ? "checkbox" : "square-outline"}
                            size={22}
                            color={marcado ? cores.marca : cores.suave}
                          />
                          <Text className="flex-1 text-base text-texto">{t.nome}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </ScrollView>
          <View className="gap-3 px-4 pt-3">
            <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
            <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
          </View>
        </View>
      </SafeAreaProvider>
    </Modal>
  );
}
