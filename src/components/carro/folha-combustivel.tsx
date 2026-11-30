import { useState } from "react";
import { Text } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { ModalFormulario } from "@/components/modal-formulario";
import { valorDigitado } from "@/lib/validacao";
import type { Transacao } from "@/types";

export type CamposAbastecimento = { valor: number; litros?: number; kmRodados?: number };

type Props = {
  transacao: Transacao;
  onFechar: () => void;
  onSalvar: (campos: CamposAbastecimento) => void;
  onPular: () => void;
};

function texto(numero: number | undefined): string {
  return numero ? String(numero).replace(".", ",") : "";
}

export function FolhaCombustivel({ transacao, onFechar, onSalvar, onPular }: Props) {
  const [valor, setValor] = useState(texto(transacao.valor));
  const [litros, setLitros] = useState(texto(transacao.litros));
  const [km, setKm] = useState(texto(transacao.kmRodados));
  const [erro, setErro] = useState<string | null>(null);

  function salvar() {
    const novoValor = valorDigitado(valor);
    const novosLitros = litros.trim() ? valorDigitado(litros) : undefined;
    const novoKm = km.trim() ? valorDigitado(km) : undefined;
    if (!(novoValor > 0) || (novosLitros !== undefined && !(novosLitros > 0)) || (novoKm !== undefined && !(novoKm > 0))) {
      setErro("Confira o valor, os litros e o Km: use números maiores que zero.");
      return;
    }
    onSalvar({ valor: novoValor, litros: novosLitros, kmRodados: novoKm });
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">Abastecimento</Text>
      <Text className="text-sm text-suave">Anote os litros e o Km do hodômetro parcial para ver o consumo.</Text>
      <Campo rotulo="Valor pago" valor={valor} onChangeText={setValor} teclado="decimal-pad" />
      <Campo rotulo="Litros" valor={litros} onChangeText={setLitros} teclado="decimal-pad" placeholder="Opcional" />
      <Campo rotulo="Km rodados" valor={km} onChangeText={setKm} teclado="decimal-pad" placeholder="Opcional" />
      {erro ? <Text className="text-sm text-despesa">{erro}</Text> : null}
      <Botao titulo="Salvar e efetivar" onPress={salvar} />
      <Botao titulo="Pular e só efetivar" variante="secundario" onPress={onPular} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
