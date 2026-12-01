import { useState } from "react";
import { Switch, Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { ModalFormulario } from "@/components/modal-formulario";
import { SeletorData } from "@/components/seletor-data";
import { ehDespesaDeCombustivel } from "@/lib/carro";
import { hojeISO } from "@/lib/datas";
import { entradaConfirmacaoValida, montarConfirmacao } from "@/lib/confirmacao";
import { valorDigitado } from "@/lib/validacao";
import { useCores } from "@/tema";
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
  const [precoLitro, setPrecoLitro] = useState(texto(transacao.precoPorLitro));
  const [foraDaReserva, setForaDaReserva] = useState(transacao.foraDaReserva ?? false);
  const cores = useCores();
  const [erro, setErro] = useState<string | null>(null);

  function confirmar() {
    const opcional = (t: string) => (t.trim() ? valorDigitado(t) : undefined);
    const novoValor = valorDigitado(valor);
    const novosLitros = opcional(litros);
    const novoKm = opcional(km);
    const novoPreco = opcional(precoLitro);
    const invalido = (n: number | undefined) => n !== undefined && !(n > 0);
    const camposOpcionaisInvalidos = combustivel && (invalido(novosLitros) || invalido(novoKm) || invalido(novoPreco));
    if (!entradaConfirmacaoValida({ valor: novoValor, data }) || camposOpcionaisInvalidos) {
      setErro("Confira o valor, a data e, no combustível, os litros, o preço por litro e o Km.");
      return;
    }
    onConfirmar(
      montarConfirmacao(transacao, {
        valor: novoValor,
        data,
        litros: novosLitros,
        kmRodados: novoKm,
        precoPorLitro: novoPreco,
        foraDaReserva,
      })
    );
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
        <View className="gap-3">
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Campo rotulo="Litros" valor={litros} onChangeText={setLitros} teclado="decimal-pad" placeholder="Opcional" />
            </View>
            <View className="flex-1">
              <Campo rotulo="Preço por litro" valor={precoLitro} onChangeText={setPrecoLitro} teclado="decimal-pad" placeholder="Opcional" />
            </View>
          </View>
          <Campo rotulo="Km rodados" valor={km} onChangeText={setKm} teclado="decimal-pad" placeholder="Opcional" />
          <View className="flex-row items-center justify-between rounded-2xl border border-borda bg-superficie px-4 py-3">
            <Text className="text-base text-texto">Não foi perto da reserva</Text>
            <Switch
              value={foraDaReserva}
              onValueChange={setForaDaReserva}
              trackColor={{ false: cores.elevada, true: cores.marca }}
              thumbColor={cores.superficie}
            />
          </View>
        </View>
      ) : null}
      {erro ? <Text className="text-sm text-despesa">{erro}</Text> : null}
      <Botao titulo="Confirmar" onPress={confirmar} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
