import type { ReactNode } from "react";
import { View } from "react-native";

export function Cartao({ children }: { children: ReactNode }) {
  return (
    <View className="gap-2 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      {children}
    </View>
  );
}
