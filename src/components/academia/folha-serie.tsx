import { useState } from "react";
import { Text } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { ModalFormulario } from "@/components/modal-formulario";
import { hojeISO } from "@/lib/datas";
import type { AparelhoAcademia } from "@/lib/academia";
import type { EntradaSerieAcademia, SerieAcademia } from "@/types";

type Props = {
  aparelho: AparelhoAcademia;
  treinoId: string;
  numeroSugerido: number;
  ultimaVez?: SerieAcademia;
  execucaoId?: string;
  onFechar: () => void;
  onSalvar: (entrada: EntradaSerieAcademia) => Promise<void>;
};

function paraNumero(texto: string): number {
  return Number(texto.replace(",", "."));
}

export function FolhaSerie({ aparelho, treinoId, numeroSugerido, ultimaVez, execucaoId, onFechar, onSalvar }: Props) {
  const [carga, setCarga] = useState("");
  const [reps, setReps] = useState("");
  const [numeroSerie, setNumeroSerie] = useState(String(numeroSugerido));
  const [erro, setErro] = useState<string | undefined>();
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    const cargaNum = paraNumero(carga);
    const repsNum = paraNumero(reps);
    const serieNum = Number(numeroSerie);
    if (!(cargaNum >= 0)) {
      setErro("Informe a carga.");
      return;
    }
    if (!(repsNum > 0)) {
      setErro("Informe as repetições.");
      return;
    }
    if (!(Number.isInteger(serieNum) && serieNum > 0)) {
      setErro("Número de série inválido.");
      return;
    }
    setSalvando(true);
    try {
      await onSalvar({
        treinoId,
        aparelhoId: aparelho.id,
        data: hojeISO(),
        carga: cargaNum,
        reps: repsNum,
        serie: serieNum,
        ...(execucaoId ? { execucaoId } : {}),
      });
      onFechar();
    } catch {
      setErro("Não foi possível salvar a série.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">Registrar série</Text>
      <Text className="text-base text-suave">{aparelho.nome}</Text>
      {ultimaVez ? (
        <Text className="text-xs text-suave">
          Última vez ({ultimaVez.data}): {ultimaVez.carga}kg × {ultimaVez.reps} (série {ultimaVez.serie})
        </Text>
      ) : null}
      <Campo rotulo="Carga (kg)" valor={carga} onChangeText={setCarga} teclado="decimal-pad" placeholder="40" />
      <Campo rotulo="Repetições" valor={reps} onChangeText={setReps} teclado="number-pad" placeholder="10" />
      <Campo rotulo="Série nº" valor={numeroSerie} onChangeText={setNumeroSerie} teclado="number-pad" erro={erro} />
      <Botao titulo={salvando ? "Salvando..." : "Salvar série"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
