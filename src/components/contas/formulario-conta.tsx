import { useState } from "react";
import { Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { alertar } from "@/components/confirmacao";
import { Campo } from "@/components/campo";
import { Chips } from "@/components/chips";
import { ModalFormulario } from "@/components/modal-formulario";
import { ROTULO_TIPO_CONTA } from "@/lib/rotulos";
import { valorDigitado, validarConta } from "@/lib/validacao";
import type { Conta, TipoConta } from "@/types";

type Props = {
  inicial?: Conta;
  onFechar: () => void;
  onSalvar: (dados: { banco: string; saldoInicial: number; tipo: TipoConta; meta: number | undefined }) => Promise<void>;
};

const TIPOS = (Object.keys(ROTULO_TIPO_CONTA) as TipoConta[]).map((valor) => ({
  valor,
  texto: ROTULO_TIPO_CONTA[valor],
}));

export function FormularioConta({ inicial, onFechar, onSalvar }: Props) {
  const [banco, setBanco] = useState(inicial?.banco ?? "");
  const [saldoInicial, setSaldoInicial] = useState(inicial ? String(inicial.saldoInicial).replace(".", ",") : "0");
  const [tipo, setTipo] = useState<TipoConta>(inicial?.tipo ?? "corrente");
  const [meta, setMeta] = useState(inicial?.meta ? String(inicial.meta).replace(".", ",") : "");
  const [erroMeta, setErroMeta] = useState<string | undefined>();
  const [erros, setErros] = useState<ReturnType<typeof validarConta>>({});
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    const encontrados = validarConta({ banco, saldoInicial });
    setErros(encontrados);
    const metaNumero = meta.trim() === "" ? undefined : valorDigitado(meta);
    const metaInvalida = metaNumero !== undefined && (!Number.isFinite(metaNumero) || metaNumero <= 0);
    setErroMeta(metaInvalida ? "Informe um valor maior que zero, ou deixe em branco" : undefined);
    if (Object.keys(encontrados).length > 0 || metaInvalida) return;

    setSalvando(true);
    try {
      await onSalvar({
        banco: banco.trim(),
        saldoInicial: saldoInicial.trim() === "" ? 0 : valorDigitado(saldoInicial),
        tipo,
        meta: metaNumero,
      });
      onFechar();
    } catch {
      void alertar("Não foi possível salvar", "A conta não foi salva.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">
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
      <Campo
        rotulo="Meta de saldo (opcional)"
        valor={meta}
        onChangeText={setMeta}
        erro={erroMeta}
        teclado="decimal-pad"
        placeholder="Ex: 1600"
      />
      <View className="gap-1.5">
        <Text className="text-xs font-semibold uppercase tracking-wide text-suave">Tipo</Text>
        <Chips<TipoConta> opcoes={TIPOS} valor={tipo} onChange={setTipo} />
        {tipo === "investimento" ? (
          <Text className="text-xs text-suave">O controle de cotas e dividendos fica na aba Investimentos.</Text>
        ) : null}
      </View>
      <Botao titulo={salvando ? "Salvando..." : inicial ? "Salvar" : "Cadastrar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
