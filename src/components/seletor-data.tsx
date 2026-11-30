import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import Ionicons from "@expo/vector-icons/Ionicons";
import { formatarData } from "@/lib/calculos";
import { hojeISO } from "@/lib/datas";
import { useCores } from "@/tema";

type Props = { rotulo: string; valor: string; onChange: (data: string) => void; erro?: string };

function paraDate(texto: string): Date {
  const [ano, mes, dia] = (texto || hojeISO()).split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

export function SeletorData({ rotulo, valor, onChange, erro }: Props) {
  const cores = useCores();
  const [aberto, setAberto] = useState(false);

  return (
    <View className="gap-1.5">
      <Text className="text-xs font-semibold uppercase tracking-wide text-suave">{rotulo}</Text>
      <Pressable
        onPress={() => setAberto(true)}
        className="flex-row items-center justify-between rounded-2xl border border-borda bg-superficie px-4 py-3.5"
      >
        <Text className="text-base text-texto">{valor ? formatarData(valor) : "Selecione"}</Text>
        <Ionicons name="calendar-outline" size={18} color={cores.suave} />
      </Pressable>
      {erro ? <Text className="text-xs text-despesa">{erro}</Text> : null}
      {aberto ? (
        <DateTimePicker
          value={paraDate(valor)}
          mode="date"
          onChange={(_evento, data) => {
            setAberto(false);
            if (data) onChange(hojeISO(data));
          }}
        />
      ) : null}
    </View>
  );
}
