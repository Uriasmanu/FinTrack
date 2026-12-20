import { useState } from "react";
import { Text } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { alertar, escolher } from "@/components/confirmacao";
import { RolagemSegura } from "@/components/pagina";
import { Formulario } from "@/components/transacoes/formulario";
import { aplicarEdicao, exigeEscopo, type DadosFormTransacao, type EscopoEdicao } from "@/lib/edicao-transacao";
import { useFinanceStore } from "@/stores/useFinanceStore";

export default function EditarTransacao() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const substituirTransacoes = useFinanceStore((s) => s.substituirTransacoes);
  // Fixada na abertura: salvar pode remover a original da store antes do router.back().
  const [original] = useState(() => useFinanceStore.getState().dados?.transacoes.find((t) => t.id === id));

  if (!original) {
    return <Text className="p-4 text-texto">Transação não encontrada</Text>;
  }

  async function gravar(dados: DadosFormTransacao, escopo?: EscopoEdicao) {
    const atuais = useFinanceStore.getState().dados?.transacoes ?? [];
    await substituirTransacoes(aplicarEdicao(atuais, original!, dados, escopo));
    router.back();
  }

  async function gravarComAviso(dados: DadosFormTransacao, escopo: EscopoEdicao) {
    try {
      await gravar(dados, escopo);
    } catch {
      void alertar("Erro ao salvar", "Suas alterações não foram persistidas.");
    }
  }

  async function salvar(dados: DadosFormTransacao) {
    if (!exigeEscopo(original!, dados)) {
      await gravar(dados);
      return;
    }
    escolher(
      "Editar série",
      "Esta transação faz parte de um grupo. Deseja alterar apenas esta ocorrência ou todas as seguintes?",
      [
        { texto: "Só esta", onPress: () => void gravarComAviso(dados, "so_esta") },
        { texto: "Todas as seguintes", onPress: () => void gravarComAviso(dados, "seguintes") },
        { texto: "Cancelar", estilo: "cancelar" },
      ]
    );
  }

  return (
    <RolagemSegura>
      <Formulario
        inicial={original}
        rotuloBotao="Salvar alterações"
        mensagemErro="Suas alterações não foram persistidas."
        onSalvar={salvar}
      />
    </RolagemSegura>
  );
}
