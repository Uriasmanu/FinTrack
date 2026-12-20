import { useState } from "react";
import { Text } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { alertar } from "@/components/confirmacao";
import { ModalFormulario } from "@/components/modal-formulario";
import { Seletor } from "@/components/seletor";
import { opcoesSegmentoFii } from "@/lib/fii-formato";
import { validarAtivoFii, valorDigitado } from "@/lib/validacao";
import type { AtivoFii, SegmentoFii } from "@/types";

type Props = {
  inicial?: AtivoFii;
  onFechar: () => void;
  onSalvar: (dados: {
    ticker: string;
    segmento: SegmentoFii;
    diaDividendo: number;
    observacoes?: string;
    precoAtualCota?: number;
    precoAtualCotaDaApi?: boolean;
  }) => Promise<void>;
};

export function FormularioAtivoFii({ inicial, onFechar, onSalvar }: Props) {
  const [ticker, setTicker] = useState(inicial?.ticker ?? "");
  const [segmento, setSegmento] = useState<SegmentoFii>(inicial?.segmento ?? "tijolo");
  const [diaDividendo, setDiaDividendo] = useState(String(inicial?.diaDividendo ?? 15));
  const [observacoes, setObservacoes] = useState(inicial?.observacoes ?? "");
  const [precoAtualCota, setPrecoAtualCota] = useState(
    inicial?.precoAtualCota !== undefined ? String(inicial.precoAtualCota).replace(".", ",") : ""
  );
  const [erros, setErros] = useState<ReturnType<typeof validarAtivoFii>>({});
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    const encontrados = validarAtivoFii({ ticker, diaDividendo: Number(diaDividendo), precoAtualCota });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setSalvando(true);
    try {
      const novoPreco = precoAtualCota.trim() ? valorDigitado(precoAtualCota) : undefined;
      await onSalvar({
        ticker: ticker.trim().toUpperCase(),
        segmento,
        diaDividendo: Number(diaDividendo),
        ...(observacoes.trim() ? { observacoes: observacoes.trim() } : {}),
        ...(novoPreco !== undefined ? { precoAtualCota: novoPreco } : {}),
        ...(novoPreco !== undefined && novoPreco !== inicial?.precoAtualCota ? { precoAtualCotaDaApi: false } : {}),
      });
      onFechar();
    } catch {
      void alertar("Não foi possível salvar", "O ativo não foi salvo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">{inicial ? "Editar ativo" : "Novo ativo"}</Text>
      <Campo rotulo="Ticker" valor={ticker} onChangeText={setTicker} erro={erros.ticker} placeholder="Ex: XPTO11" />
      <Seletor rotulo="Segmento" valor={segmento} opcoes={opcoesSegmentoFii} onChange={setSegmento} />
      <Campo
        rotulo="Dia do dividendo"
        valor={diaDividendo}
        onChangeText={setDiaDividendo}
        erro={erros.diaDividendo}
        teclado="number-pad"
      />
      <Campo
        rotulo="Preço atual da cota (R$)"
        valor={precoAtualCota}
        onChangeText={setPrecoAtualCota}
        erro={erros.precoAtualCota}
        teclado="decimal-pad"
        placeholder="Opcional, usado pra calcular a posição"
      />
      <Campo rotulo="Observações" valor={observacoes} onChangeText={setObservacoes} />
      <Botao titulo={salvando ? "Salvando..." : inicial ? "Salvar" : "Cadastrar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
