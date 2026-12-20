import { useState } from "react";
import { Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { alertar } from "@/components/confirmacao";
import { Campo } from "@/components/campo";
import { Chips } from "@/components/chips";
import { ModalFormulario } from "@/components/modal-formulario";
import { Seletor } from "@/components/seletor";
import { rotuloConta } from "@/lib/rotulos";
import { valorDigitado, validarCartao } from "@/lib/validacao";
import type { Cartao, Conta } from "@/types";

type Props = {
  inicial?: Cartao;
  contas: Conta[];
  onFechar: () => void;
  onSalvar: (dados: {
    nome: string;
    bandeira: string;
    limite: number;
    diaFechamento: number;
    diaVencimento: number;
    contaId: string;
  }) => Promise<void>;
};

const BANDEIRAS = ["Visa", "Mastercard", "Elo", "Amex", "Outro"] as const;

export function FormularioCartao({ inicial, contas, onFechar, onSalvar }: Props) {
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [bandeira, setBandeira] = useState<(typeof BANDEIRAS)[number]>(
    (BANDEIRAS as readonly string[]).includes(inicial?.bandeira ?? "") ? (inicial!.bandeira as (typeof BANDEIRAS)[number]) : "Visa"
  );
  const [limite, setLimite] = useState(inicial ? String(inicial.limite).replace(".", ",") : "0");
  const [diaFechamento, setDiaFechamento] = useState(String(inicial?.diaFechamento ?? 1));
  const [diaVencimento, setDiaVencimento] = useState(String(inicial?.diaVencimento ?? 10));
  const [contaId, setContaId] = useState(inicial?.contaId ?? contas[0]?.id ?? "");
  const [erros, setErros] = useState<ReturnType<typeof validarCartao>>({});
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    const encontrados = validarCartao({
      nome,
      limite,
      diaFechamento: Number(diaFechamento),
      diaVencimento: Number(diaVencimento),
      contaId,
    });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setSalvando(true);
    try {
      await onSalvar({
        nome: nome.trim(),
        bandeira,
        limite: limite.trim() === "" ? 0 : valorDigitado(limite),
        diaFechamento: Number(diaFechamento),
        diaVencimento: Number(diaVencimento),
        contaId,
      });
      onFechar();
    } catch {
      void alertar("Não foi possível salvar", "O cartão não foi salvo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">
        {inicial ? "Editar cartão" : "Novo cartão"}
      </Text>
      <Campo rotulo="Nome" valor={nome} onChangeText={setNome} erro={erros.nome} placeholder="Ex: Nubank, Inter..." />
      <View className="gap-1.5">
        <Text className="text-xs font-semibold uppercase tracking-wide text-suave">Bandeira</Text>
        <Chips<(typeof BANDEIRAS)[number]>
          opcoes={BANDEIRAS.map((b) => ({ valor: b, texto: b }))}
          valor={bandeira}
          onChange={setBandeira}
        />
      </View>
      <Campo rotulo="Limite (R$)" valor={limite} onChangeText={setLimite} erro={erros.limite} teclado="decimal-pad" />
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Campo rotulo="Dia de fechamento" valor={diaFechamento} onChangeText={setDiaFechamento} erro={erros.diaFechamento} teclado="number-pad" />
        </View>
        <View className="flex-1">
          <Campo rotulo="Dia de vencimento" valor={diaVencimento} onChangeText={setDiaVencimento} erro={erros.diaVencimento} teclado="number-pad" />
        </View>
      </View>
      <Seletor
        rotulo="Conta debitada no vencimento"
        valor={contaId}
        opcoes={contas.map((c) => ({ valor: c.id, texto: rotuloConta(c) }))}
        onChange={setContaId}
        erro={erros.contaId}
      />
      <Botao titulo={salvando ? "Salvando..." : inicial ? "Salvar" : "Cadastrar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
