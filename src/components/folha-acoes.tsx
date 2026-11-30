import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

type Acao = { texto: string; onPress: () => void; perigo?: boolean };

type Props = {
  visivel: boolean;
  acoes: Acao[];
  onFechar: () => void;
};

function Folha({ acoes, onFechar }: Omit<Props, "visivel">) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View className="flex-1 justify-end">
      <Pressable style={StyleSheet.absoluteFill} className="bg-black/50" onPress={onFechar} />
      <View className="gap-1 rounded-t-3xl bg-superficie p-4" style={{ paddingBottom: bottom + 16 }}>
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
  );
}

export function FolhaAcoes({ visivel, acoes, onFechar }: Props) {
  return (
    <Modal visible={visivel} transparent animationType="slide" onRequestClose={onFechar}>
      <SafeAreaProvider>
        <Folha acoes={acoes} onFechar={onFechar} />
      </SafeAreaProvider>
    </Modal>
  );
}
