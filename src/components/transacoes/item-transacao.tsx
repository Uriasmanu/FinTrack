import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BolinhaCategoria } from "@/components/icone-categoria";
import { formatarMoeda } from "@/lib/calculos";
import { useCores } from "@/tema";
import type { Categoria, Conta, Transacao } from "@/types";

type Props = {
  transacao: Transacao;
  categoria?: Categoria;
  conta?: Conta;
  subtipo?: Categoria;
  primeiro: boolean;
  ultimo: boolean;
  onPress: () => void;
};

export function ItemTransacao({ transacao: t, categoria, conta, subtipo, primeiro, ultimo, onPress }: Props) {
  const cores = useCores();
  const recorrente = t.tipoRecorrencia === "recorrente" || t.tipoRecorrencia === "recorrente_personalizado";
  const receita = t.tipo === "receita";
  const detalhes = [categoria?.nome, subtipo?.nome, conta?.banco].filter(Boolean).join(" · ");

  return (
    <View
      className={`mx-4 overflow-hidden border-x border-borda bg-superficie ${primeiro ? "rounded-t-[20px] border-t" : ""} ${ultimo ? "rounded-b-[20px] border-b" : ""} ${t.confirmada ? "opacity-[0.55]" : ""}`}
    >
      <Pressable
        onPress={onPress}
        className={`flex-row items-center gap-3 px-4 py-3 active:bg-elevada ${primeiro ? "" : "border-t border-borda"}`}
      >
        <BolinhaCategoria cor={categoria?.cor ?? "#6B7280"} icone={categoria?.icone} />
        <View className="flex-1 gap-0.5">
          <Text className="font-semibold text-texto" numberOfLines={1}>
            {t.descricao}
            {t.tipoRecorrencia === "parcelado" && t.totalParcelas > 1 ? `  ${t.parcelaAtual}/${t.totalParcelas}` : ""}
          </Text>
          <View className="flex-row items-center gap-1">
            {recorrente ? <Ionicons name="repeat-outline" size={12} color={cores.suave} /> : null}
            <Text className="flex-1 text-xs text-suave" numberOfLines={1}>
              {detalhes}
            </Text>
          </View>
        </View>
        <View className="items-end gap-1">
          <Text className={`font-semibold ${receita ? "text-receita" : "text-despesa"}`}>
            {t.valor === 0 ? "" : receita ? "+ " : "− "}
            {formatarMoeda(t.valor)}
          </Text>
          {t.confirmada ? null : (
            <View className="rounded-full bg-alerta/15 px-2 py-0.5">
              <Text className="text-[11px] font-bold text-alerta">Pendente</Text>
            </View>
          )}
        </View>
      </Pressable>
    </View>
  );
}
