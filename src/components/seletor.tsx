import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";

type Props<T extends string> = {
  rotulo: string;
  valor: T;
  opcoes: { valor: T; texto: string }[];
  onChange: (valor: T) => void;
  erro?: string;
};

export function Seletor<T extends string>({ rotulo, valor, opcoes, onChange, erro }: Props<T>) {
  const [aberto, setAberto] = useState(false);
  const atual = opcoes.find((o) => o.valor === valor);

  return (
    <View className="gap-1">
      <Text className="text-sm font-medium text-neutral-700 dark:text-neutral-300">{rotulo}</Text>
      <Pressable
        onPress={() => setAberto(true)}
        className="rounded-xl border border-neutral-300 bg-white p-3 dark:border-neutral-700 dark:bg-neutral-900"
      >
        <Text className="text-neutral-900 dark:text-neutral-100">{atual?.texto ?? "Selecione"}</Text>
      </Pressable>
      {erro ? <Text className="text-xs text-red-600">{erro}</Text> : null}
      <Modal visible={aberto} transparent animationType="fade" onRequestClose={() => setAberto(false)}>
        <View className="flex-1 justify-center p-6">
          <Pressable style={StyleSheet.absoluteFill} className="bg-black/50" onPress={() => setAberto(false)} />
          <View className="max-h-96 rounded-xl bg-white p-2 dark:bg-neutral-900">
            <FlatList
              data={opcoes}
              keyExtractor={(o) => o.valor}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    onChange(item.valor);
                    setAberto(false);
                  }}
                  className="rounded-lg p-3 active:bg-neutral-100 dark:active:bg-neutral-800"
                >
                  <Text
                    className={item.valor === valor ? "font-bold text-blue-600" : "text-neutral-900 dark:text-neutral-100"}
                  >
                    {item.texto}
                  </Text>
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
