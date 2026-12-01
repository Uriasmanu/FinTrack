import { useState } from "react";
import { Text } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { ModalFormulario } from "@/components/modal-formulario";
import { valorDigitado } from "@/lib/validacao";

type Props = {
  kmAtual?: number;
  onFechar: () => void;
  onSalvar: (km: number) => Promise<void>;
};

export function FolhaKm({ kmAtual, onFechar, onSalvar }: Props) {
  const [km, setKm] = useState(kmAtual ? String(kmAtual).replace(".", ",") : "");
  const [erro, setErro] = useState<string | undefined>();
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    const valor = valorDigitado(km);
    if (!(valor >= 0)) {
      setErro("Informe o km do hodômetro parcial.");
      return;
    }
    setSalvando(true);
    try {
      await onSalvar(valor);
      onFechar();
    } catch {
      setErro("Não foi possível salvar o km.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">Atualizar km</Text>
      <Text className="text-sm text-suave">Anote o hodômetro parcial de agora, o que você zera a cada abastecimento.</Text>
      <Campo rotulo="Km rodados desde o abastecimento" valor={km} onChangeText={setKm} teclado="decimal-pad" erro={erro} />
      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
