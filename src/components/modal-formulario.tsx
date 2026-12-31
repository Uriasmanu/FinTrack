import type { ReactNode } from "react";
import { Modal, ScrollView, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

type Props = { onFechar: () => void; children: ReactNode; rodape?: ReactNode };

function Conteudo({ children, rodape }: { children: ReactNode; rodape?: ReactNode }) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-fundo" style={{ paddingTop: top, paddingBottom: rodape ? 0 : bottom }}>
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingVertical: 16 }}
      >
        <View className="gap-4 p-4">{children}</View>
      </ScrollView>
      {rodape ? (
        <View className="gap-2 border-t border-borda bg-superficie px-4 pt-3" style={{ paddingBottom: bottom + 12 }}>
          {rodape}
        </View>
      ) : null}
    </View>
  );
}

/** O Modal do Android precisa do próprio SafeAreaProvider para medir as margens da janela dele. */
export function ModalFormulario({ onFechar, children, rodape }: Props) {
  return (
    <Modal visible animationType="slide" onRequestClose={onFechar}>
      <SafeAreaProvider>
        <Conteudo rodape={rodape}>{children}</Conteudo>
      </SafeAreaProvider>
    </Modal>
  );
}
