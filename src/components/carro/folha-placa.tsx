import { useState } from "react";
import { Text } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { ModalFormulario } from "@/components/modal-formulario";

type Props = {
  placaAtual?: string;
  onFechar: () => void;
  onSalvar: (placa: string) => Promise<void>;
};

export function FolhaPlaca({ placaAtual, onFechar, onSalvar }: Props) {
  const [placa, setPlaca] = useState(placaAtual ?? "");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | undefined>();

  async function salvar() {
    setSalvando(true);
    try {
      await onSalvar(placa.trim().toUpperCase());
      onFechar();
    } catch {
      setErro("Não foi possível salvar a placa.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">Editar placa</Text>
      <Campo rotulo="Placa" valor={placa} onChangeText={setPlaca} erro={erro} placeholder="Ex: ABC1D23" />
      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
