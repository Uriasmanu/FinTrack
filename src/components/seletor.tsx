import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useCores } from "@/tema";

type Props<T extends string> = {
  rotulo: string;
  valor: T;
  opcoes: { valor: T; texto: string }[];
  onChange: (valor: T) => void;
  erro?: string;
  desabilitado?: boolean;
};

export function Seletor<T extends string>({ rotulo, valor, opcoes, onChange, erro, desabilitado }: Props<T>) {
  const cores = useCores();
  const [aberto, setAberto] = useState(false);
  const atual = opcoes.find((o) => o.valor === valor);

  return (
    <View className="gap-1.5">
      <Text className="text-xs font-semibold uppercase tracking-wide text-suave">{rotulo}</Text>
      <Pressable
        onPress={() => !desabilitado && setAberto(true)}
        className={`flex-row items-center justify-between rounded-2xl border border-borda bg-superficie px-4 py-3.5 ${desabilitado ? "opacity-50" : ""}`}
      >
        <Text className="flex-1 text-base text-texto" numberOfLines={1}>
          {atual?.texto ?? "Selecione"}
        </Text>
        <Ionicons name="chevron-down" size={18} color={cores.suave} />
      </Pressable>
      {erro ? <Text className="text-xs text-despesa">{erro}</Text> : null}
      <Modal visible={aberto} transparent animationType="fade" onRequestClose={() => setAberto(false)}>
        <View className="flex-1 justify-center p-6">
          <Pressable style={StyleSheet.absoluteFill} className="bg-black/50" onPress={() => setAberto(false)} />
          <View className="max-h-96 rounded-3xl bg-superficie p-2">
            <FlatList
              data={opcoes}
              keyExtractor={(o) => o.valor}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    onChange(item.valor);
                    setAberto(false);
                  }}
                  className="rounded-2xl p-3.5 active:bg-elevada"
                >
                  <Text className={item.valor === valor ? "font-bold text-marca" : "text-texto"}>{item.texto}</Text>
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
