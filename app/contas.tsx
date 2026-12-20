import { useState } from "react";
import { Text, View } from "react-native";
import { FolhaAcoes } from "@/components/folha-acoes";
import { Botao } from "@/components/botao";
import { RolagemSegura } from "@/components/pagina";
import { alertar, confirmar } from "@/components/confirmacao";
import { CartaoConta } from "@/components/contas/cartao-conta";
import { FormularioConta } from "@/components/contas/formulario-conta";
import { hojeISO } from "@/lib/datas";
import { periodoDe } from "@/lib/periodo";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { Conta } from "@/types";

export default function TelaContas() {
  const dados = useFinanceStore((s) => s.dados);
  const adicionarConta = useFinanceStore((s) => s.adicionarConta);
  const editarConta = useFinanceStore((s) => s.editarConta);
  const excluirConta = useFinanceStore((s) => s.excluirConta);

  const [selecionada, setSelecionada] = useState<Conta | null>(null);
  const [formulario, setFormulario] = useState<{ conta?: Conta } | null>(null);
  if (!dados) return null;

  const hoje = hojeISO();
  const periodo = periodoDe(hoje);

  async function excluir(conta: Conta) {
    const cartoesVinculados = dados!.cartoes.filter((c) => c.contaId === conta.id).length;
    if (cartoesVinculados > 0) {
      void alertar("Não é possível excluir", "Esta conta tem cartão(ões) vinculado(s). Exclua ou migre o(s) cartão(ões) antes.");
      return;
    }
    const quantidade = dados!.transacoes.filter((t) => t.contaId === conta.id).length;
    const mensagem =
      quantidade > 0
        ? `Esta conta tem ${quantidade} transação(ões); todas serão removidas. Esta ação não pode ser desfeita.`
        : "Tem certeza que deseja excluir esta conta? Esta ação não pode ser desfeita.";
    if (!(await confirmar("Excluir conta", mensagem, "Excluir"))) return;
    try {
      await excluirConta(conta.id);
    } catch {
      void alertar("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  const acoes = selecionada
    ? [
        { texto: "Editar", onPress: () => setFormulario({ conta: selecionada }) },
        { texto: "Excluir", perigo: true, onPress: () => void excluir(selecionada) },
      ]
    : [];

  return (
    <View className="flex-1 bg-fundo">
      <RolagemSegura contentContainerClassName="gap-3 p-4">
        <Botao titulo="+ Nova conta" onPress={() => setFormulario({})} />
        {dados.contas.length === 0 ? (
          <Text className="text-center text-suave">Nenhuma conta cadastrada</Text>
        ) : (
          dados.contas.map((conta) => (
            <CartaoConta
              key={conta.id}
              conta={conta}
              transacoes={dados.transacoes}
              hoje={hoje}
              periodo={periodo}
              onPress={() => setSelecionada(conta)}
            />
          ))
        )}
        <FolhaAcoes visivel={selecionada !== null} acoes={acoes} onFechar={() => setSelecionada(null)} />
        {formulario ? (
          <FormularioConta
            key={formulario.conta?.id ?? "nova"}
            inicial={formulario.conta}
            onFechar={() => setFormulario(null)}
            onSalvar={(campos) =>
              formulario.conta ? editarConta(formulario.conta.id, campos) : adicionarConta(campos)
            }
          />
        ) : null}
      </RolagemSegura>
    </View>
  );
}
