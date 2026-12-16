import { useState } from "react";
import { Alert, Text } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { ModalFormulario } from "@/components/modal-formulario";
import { validarAtivoFii } from "@/lib/validacao";
import type { AtivoFii } from "@/types";

type Props = {
  inicial?: AtivoFii;
  onFechar: () => void;
  onSalvar: (dados: { ticker: string; nome: string; diaDividendo: number; observacoes?: string }) => Promise<void>;
};

export function FormularioAtivoFii({ inicial, onFechar, onSalvar }: Props) {
  const [ticker, setTicker] = useState(inicial?.ticker ?? "");
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [diaDividendo, setDiaDividendo] = useState(String(inicial?.diaDividendo ?? 15));
  const [observacoes, setObservacoes] = useState(inicial?.observacoes ?? "");
  const [erros, setErros] = useState<ReturnType<typeof validarAtivoFii>>({});
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    const encontrados = validarAtivoFii({ ticker, nome, diaDividendo: Number(diaDividendo) });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setSalvando(true);
    try {
      await onSalvar({
        ticker: ticker.trim().toUpperCase(),
        nome: nome.trim(),
        diaDividendo: Number(diaDividendo),
        ...(observacoes.trim() ? { observacoes: observacoes.trim() } : {}),
      });
      onFechar();
    } catch {
      Alert.alert("Não foi possível salvar", "O ativo não foi salvo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">{inicial ? "Editar ativo" : "Novo ativo"}</Text>
      <Campo rotulo="Ticker" valor={ticker} onChangeText={setTicker} erro={erros.ticker} placeholder="Ex: XPTO11" />
      <Campo rotulo="Nome" valor={nome} onChangeText={setNome} erro={erros.nome} placeholder="Ex: Fundo Tal" />
      <Campo
        rotulo="Dia do dividendo"
        valor={diaDividendo}
        onChangeText={setDiaDividendo}
        erro={erros.diaDividendo}
        teclado="number-pad"
      />
      <Campo rotulo="Observações" valor={observacoes} onChangeText={setObservacoes} />
      <Botao titulo={salvando ? "Salvando..." : inicial ? "Salvar" : "Cadastrar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
