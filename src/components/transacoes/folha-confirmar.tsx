import { useState } from "react";
import { Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { ModalFormulario } from "@/components/modal-formulario";
import { SeletorData } from "@/components/seletor-data";
import { ehDespesaDeCombustivel } from "@/lib/carro";
import { hojeISO } from "@/lib/datas";
import { entradaConfirmacaoValida, montarConfirmacao } from "@/lib/confirmacao";
import { valorDigitado } from "@/lib/validacao";
import type { Transacao } from "@/types";

type Props = {
  transacao: Transacao;
  onFechar: () => void;
  onConfirmar: (campos: Partial<Transacao>) => void;
};

function texto(numero: number | undefined): string {
  return numero ? String(numero).replace(".", ",") : "";
}

export function FolhaConfirmar({ transacao, onFechar, onConfirmar }: Props) {
  const combustivel = ehDespesaDeCombustivel(transacao);
  const [valor, setValor] = useState(texto(transacao.valor));
  const [data, setData] = useState(hojeISO());
  const [litros, setLitros] = useState(texto(transacao.litros));
  const [km, setKm] = useState(texto(transacao.kmRodados));
  const [erro, setErro] = useState<string | null>(null);

  function confirmar() {
    const novoValor = valorDigitado(valor);
    const novosLitros = litros.trim() ? valorDigitado(litros) : undefined;
    const novoKm = km.trim() ? valorDigitado(km) : undefined;
    const camposOpcionaisInvalidos =
      combustivel && ((novosLitros !== undefined && !(novosLitros > 0)) || (novoKm !== undefined && !(novoKm > 0)));
    if (!entradaConfirmacaoValida({ valor: novoValor, data }) || camposOpcionaisInvalidos) {
      setErro("Confira o valor, a data e, no combustível, os litros e o Km.");
      return;
    }
    onConfirmar(montarConfirmacao(transacao, { valor: novoValor, data, litros: novosLitros, kmRodados: novoKm }));
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <View className="gap-1">
        <Text className="text-2xl font-bold tracking-tight text-texto">Confirmar</Text>
        <Text className="text-sm text-suave" numberOfLines={1}>
          {transacao.descricao}
        </Text>
      </View>
      <Campo rotulo="Valor" valor={valor} onChangeText={setValor} teclado="decimal-pad" />
      <SeletorData rotulo="Data" valor={data} onChange={setData} />
      {combustivel ? (
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Campo rotulo="Litros" valor={litros} onChangeText={setLitros} teclado="decimal-pad" placeholder="Opcional" />
          </View>
          <View className="flex-1">
            <Campo rotulo="Km rodados" valor={km} onChangeText={setKm} teclado="decimal-pad" placeholder="Opcional" />
          </View>
        </View>
      ) : null}
      {erro ? <Text className="text-sm text-despesa">{erro}</Text> : null}
      <Botao titulo="Confirmar" onPress={confirmar} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
