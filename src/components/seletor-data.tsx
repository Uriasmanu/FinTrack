import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { formatarData } from "@/lib/calculos";
import { hojeISO } from "@/lib/datas";

type Props = { rotulo: string; valor: string; onChange: (data: string) => void; erro?: string };

function paraDate(texto: string): Date {
  const [ano, mes, dia] = (texto || hojeISO()).split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

export function SeletorData({ rotulo, valor, onChange, erro }: Props) {
  const [aberto, setAberto] = useState(false);

  return (
    <View className="gap-1">
      <Text className="text-sm font-medium text-neutral-700 dark:text-neutral-300">{rotulo}</Text>
      <Pressable
        onPress={() => setAberto(true)}
        className="rounded-xl border border-neutral-300 bg-white p-3 dark:border-neutral-700 dark:bg-neutral-900"
      >
        <Text className="text-neutral-900 dark:text-neutral-100">{valor ? formatarData(valor) : "Selecione"}</Text>
      </Pressable>
      {erro ? <Text className="text-xs text-red-600">{erro}</Text> : null}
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
