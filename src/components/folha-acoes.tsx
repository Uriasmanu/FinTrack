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
        <View className="gap-1 rounded-t-3xl bg-superficie p-4 pb-8">
          <View className="mb-2 h-1 w-10 self-center rounded-full bg-borda" />
          {acoes.map((a) => (
            <Pressable
              key={a.texto}
              onPress={() => {
                onFechar();
                a.onPress();
              }}
              className="rounded-2xl p-4 active:bg-elevada"
            >
              <Text className={`text-base font-medium ${a.perigo ? "text-despesa" : "text-texto"}`}>{a.texto}</Text>
            </Pressable>
          ))}
          <Pressable onPress={onFechar} className="rounded-2xl p-4">
            <Text className="text-center text-base text-suave">Cancelar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
