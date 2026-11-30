import { useState } from "react";
import { Text } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { ModalFormulario } from "@/components/modal-formulario";
import { SeletorData } from "@/components/seletor-data";
import { hojeISO } from "@/lib/datas";
import { valorDigitado } from "@/lib/validacao";

type Props = {
  onFechar: () => void;
  onSalvar: (dados: { data: string; psi?: number }) => Promise<void>;
};

export function FolhaCalibragem({ onFechar, onSalvar }: Props) {
  const [data, setData] = useState(hojeISO());
  const [psi, setPsi] = useState("");
  const [erro, setErro] = useState<string | undefined>();
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    const pressao = psi.trim() ? valorDigitado(psi) : undefined;
    if (pressao !== undefined && !(pressao > 0)) {
      setErro("Informe uma pressão válida ou deixe vazio.");
      return;
    }
    setSalvando(true);
    try {
      await onSalvar({ data, psi: pressao });
      onFechar();
    } catch {
      setErro("Não foi possível salvar a calibragem.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">Registrar calibragem</Text>
      <SeletorData rotulo="Data" valor={data} onChange={setData} />
      <Campo rotulo="Pressão (PSI)" valor={psi} onChangeText={setPsi} teclado="decimal-pad" placeholder="Opcional" erro={erro} />
      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
