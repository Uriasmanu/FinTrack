import type { ReactNode } from "react";
import { View } from "react-native";

export function Cartao({ children }: { children: ReactNode }) {
  return <View className="gap-2 rounded-[20px] border border-borda bg-superficie p-4">{children}</View>;
}
