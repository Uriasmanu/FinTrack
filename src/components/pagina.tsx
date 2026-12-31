import type { ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  type ScrollViewProps,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCores } from "@/tema";

/** ScrollView que termina acima da barra de navegação; use comRodape quando um rodapé já reserva esse espaço. */
export function RolagemSegura({
  style,
  contentContainerStyle,
  comRodape,
  ...props
}: ScrollViewProps & { comRodape?: boolean }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      {...props}
      style={[style, { marginBottom: comRodape ? 0 : bottom }]}
      contentContainerStyle={[contentContainerStyle, { paddingBottom: 16 }]}
    />
  );
}

export function Pagina({ children }: { children: ReactNode }) {
  const { top } = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-fundo" style={{ paddingTop: top }}>
      {children}
    </View>
  );
}

type CabecalhoProps = { titulo: string; onAdicionar?: () => void };

export function Cabecalho({ titulo, onAdicionar }: CabecalhoProps) {
  const cores = useCores();
  return (
    <View className="flex-row items-center justify-between px-4 pb-2 pt-3">
      <Text className="text-3xl font-bold tracking-tight text-texto">
        {titulo}
      </Text>
      {onAdicionar ? (
        <Pressable
          onPress={onAdicionar}
          accessibilityLabel={`Adicionar em ${titulo}`}
          className="h-11 w-11 items-center justify-center rounded-2xl bg-marca active:opacity-80"
        >
          <Ionicons name="add" size={26} color={cores.marcaSobre} />
        </Pressable>
      ) : null}
    </View>
  );
}
