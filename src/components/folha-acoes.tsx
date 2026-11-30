import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  visivel: boolean;
  acoes: { texto: string; onPress: () => void; perigo?: boolean }[];
  onFechar: () => void;
};

export function FolhaAcoes({ visivel, acoes, onFechar }: Props) {
  return (
    <Modal visible={visivel} transparent animationType="slide" onRequestClose={onFechar}>
      <View className="flex-1 justify-end">
        <Pressable style={StyleSheet.absoluteFill} className="bg-black/50" onPress={onFechar} />
        <View className="gap-1 rounded-t-2xl bg-white p-4 dark:bg-neutral-900">
          {acoes.map((a) => (
            <Pressable
              key={a.texto}
              onPress={() => {
                onFechar();
                a.onPress();
              }}
              className="rounded-lg p-4 active:bg-neutral-100 dark:active:bg-neutral-800"
            >
              <Text className={`text-base ${a.perigo ? "text-red-600" : "text-neutral-900 dark:text-neutral-100"}`}>
                {a.texto}
              </Text>
            </Pressable>
          ))}
          <Pressable onPress={onFechar} className="rounded-lg p-4">
            <Text className="text-center text-base text-neutral-500">Cancelar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
