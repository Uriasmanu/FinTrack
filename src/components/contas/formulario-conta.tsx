import { useState } from "react";
import { Alert, Modal, ScrollView, Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { Chips } from "@/components/chips";
import { ROTULO_TIPO_CONTA } from "@/lib/rotulos";
import { valorDigitado, validarConta } from "@/lib/validacao";
import type { Conta, TipoConta } from "@/types";

type Props = {
  inicial?: Conta;
  onFechar: () => void;
  onSalvar: (dados: { banco: string; saldoInicial: number; tipo: TipoConta }) => Promise<void>;
};

const TIPOS = (Object.keys(ROTULO_TIPO_CONTA) as TipoConta[]).map((valor) => ({
  valor,
  texto: ROTULO_TIPO_CONTA[valor],
}));

export function FormularioConta({ inicial, onFechar, onSalvar }: Props) {
  const [banco, setBanco] = useState(inicial?.banco ?? "");
  const [saldoInicial, setSaldoInicial] = useState(inicial ? String(inicial.saldoInicial).replace(".", ",") : "0");
  const [tipo, setTipo] = useState<TipoConta>(inicial?.tipo ?? "corrente");
  const [erros, setErros] = useState<ReturnType<typeof validarConta>>({});
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    const encontrados = validarConta({ banco, saldoInicial });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setSalvando(true);
    try {
      await onSalvar({
        banco: banco.trim(),
        saldoInicial: saldoInicial.trim() === "" ? 0 : valorDigitado(saldoInicial),
        tipo,
      });
      onFechar();
    } catch {
      Alert.alert("Não foi possível salvar", "A conta não foi salva.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onFechar}>
      <ScrollView className="flex-1 bg-neutral-50 dark:bg-neutral-950" keyboardShouldPersistTaps="handled">
        <View className="gap-4 p-4 pt-12">
          <Text className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
            {inicial ? "Editar conta" : "Nova conta"}
          </Text>
          <Campo rotulo="Banco" valor={banco} onChangeText={setBanco} erro={erros.banco} placeholder="Ex: Nubank, Itaú..." />
          <Campo
            rotulo="Saldo inicial"
            valor={saldoInicial}
            onChangeText={setSaldoInicial}
            erro={erros.saldoInicial}
            teclado="decimal-pad"
          />
          <View className="gap-1">
            <Text className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Tipo</Text>
            <Chips<TipoConta> opcoes={TIPOS} valor={tipo} onChange={setTipo} />
          </View>
          <Botao titulo={salvando ? "Salvando..." : inicial ? "Salvar" : "Cadastrar"} desabilitado={salvando} onPress={() => void salvar()} />
          <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
        </View>
      </ScrollView>
    </Modal>
  );
}
