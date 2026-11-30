import type { ReactNode } from "react";
import { Modal, ScrollView, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

type Props = { onFechar: () => void; children: ReactNode };

function Conteudo({ children }: { children: ReactNode }) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-fundo"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: top + 16, paddingBottom: bottom + 16 }}
    >
      <View className="gap-4 p-4">{children}</View>
    </ScrollView>
  );
}

/** O Modal do Android precisa do próprio SafeAreaProvider para medir as margens da janela dele. */
export function ModalFormulario({ onFechar, children }: Props) {
  return (
    <Modal visible animationType="slide" onRequestClose={onFechar}>
      <SafeAreaProvider>
        <Conteudo>{children}</Conteudo>
      </SafeAreaProvider>
    </Modal>
  );
}
