import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { ModalFormulario } from "@/components/modal-formulario";
import { formatarMoeda } from "@/lib/calculos";
import { avaliarExpressao } from "@/lib/calculadora";

type Props = { valorInicial: string; onFechar: () => void; onUsar: (valor: number) => void };

const TECLAS = [
  ["7", "8", "9", "÷"],
  ["4", "5", "6", "×"],
  ["1", "2", "3", "-"],
  [",", "0", "⌫", "+"],
];

export function CalculadoraValor({ valorInicial, onFechar, onUsar }: Props) {
  const [expressao, setExpressao] = useState(valorInicial.trim());
  const resultado = avaliarExpressao(expressao);

  function tocar(tecla: string) {
    setExpressao((atual) => (tecla === "⌫" ? atual.slice(0, -1) : atual + tecla));
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <View className="items-end gap-1 rounded-2xl bg-superficie p-4">
        <Text className="text-2xl text-texto" numberOfLines={2}>
          {expressao || "0"}
        </Text>
        <Text className="text-sm text-suave">{resultado === null ? "—" : `= ${formatarMoeda(resultado)}`}</Text>
      </View>
      <View className="gap-2">
        {TECLAS.map((linha, i) => (
          <View key={i} className="flex-row gap-2">
            {linha.map((tecla) => (
              <Pressable
                key={tecla}
                onPress={() => tocar(tecla)}
                onLongPress={tecla === "⌫" ? () => setExpressao("") : undefined}
                className="h-16 flex-1 items-center justify-center rounded-2xl bg-elevada active:opacity-80"
              >
                <Text className="text-2xl font-semibold text-texto">{tecla}</Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
      <Botao titulo="Usar valor" desabilitado={resultado === null || resultado <= 0} onPress={() => onUsar(resultado as number)} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
