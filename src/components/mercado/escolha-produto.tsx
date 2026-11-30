import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  visivel: boolean;
  titulo: string;
  opcoes: { valor: string; texto: string }[];
  onEscolher: (valor: string) => void;
  onFechar: () => void;
};

export function EscolhaProduto({ visivel, titulo, opcoes, onEscolher, onFechar }: Props) {
  return (
    <Modal visible={visivel} transparent animationType="fade" onRequestClose={onFechar}>
      <View className="flex-1 justify-center p-6">
        <Pressable style={StyleSheet.absoluteFill} className="bg-black/50" onPress={onFechar} />
        <View className="max-h-[70%] rounded-3xl bg-superficie p-2">
          <Text className="px-3.5 py-2 text-sm font-semibold text-suave">{titulo}</Text>
          <FlatList
            data={opcoes}
            keyExtractor={(o) => o.valor}
            renderItem={({ item }) => (
              <Pressable onPress={() => onEscolher(item.valor)} className="rounded-2xl p-3.5 active:bg-elevada">
                <Text className="text-texto">{item.texto}</Text>
              </Pressable>
            )}
          />
          <Pressable onPress={onFechar} className="rounded-2xl p-3.5">
            <Text className="text-center text-suave">Cancelar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
