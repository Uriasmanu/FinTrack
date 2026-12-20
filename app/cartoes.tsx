import { useState } from "react";
import { Text, View } from "react-native";
import { FolhaAcoes } from "@/components/folha-acoes";
import { Botao } from "@/components/botao";
import { RolagemSegura } from "@/components/pagina";
import { alertar, confirmar } from "@/components/confirmacao";
import { CartaoCredito } from "@/components/cartoes/cartao-credito";
import { FormularioCartao } from "@/components/cartoes/formulario-cartao";
import { hojeISO } from "@/lib/datas";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { Cartao } from "@/types";

export default function TelaCartoes() {
  const dados = useFinanceStore((s) => s.dados);
  const adicionarCartao = useFinanceStore((s) => s.adicionarCartao);
  const editarCartao = useFinanceStore((s) => s.editarCartao);
  const excluirCartao = useFinanceStore((s) => s.excluirCartao);

  const [selecionado, setSelecionado] = useState<Cartao | null>(null);
  const [formulario, setFormulario] = useState<{ cartao?: Cartao } | null>(null);
  if (!dados) return null;

  const hoje = hojeISO();

  async function excluir(cartao: Cartao) {
    const quantidade = dados!.transacoes.filter((t) => t.cartaoId === cartao.id).length;
    const mensagem =
      quantidade > 0
        ? `Este cartão tem ${quantidade} compra(s) vinculada(s); todas serão removidas. Esta ação não pode ser desfeita.`
        : "Tem certeza que deseja excluir este cartão? Esta ação não pode ser desfeita.";
    if (!(await confirmar("Excluir cartão", mensagem, "Excluir"))) return;
    try {
      await excluirCartao(cartao.id);
    } catch {
      void alertar("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  const acoes = selecionado
    ? [
        { texto: "Editar", onPress: () => setFormulario({ cartao: selecionado }) },
        { texto: "Excluir", perigo: true, onPress: () => void excluir(selecionado) },
      ]
    : [];

  return (
    <View className="flex-1 bg-fundo">
      <RolagemSegura contentContainerClassName="gap-3 p-4">
        <Botao
          titulo="Novo cartão"
          onPress={() => setFormulario({})}
          desabilitado={dados.contas.length === 0}
        />
        {dados.contas.length === 0 ? (
          <Text className="text-center text-suave">Cadastre uma conta antes de criar um cartão</Text>
        ) : null}
        {dados.cartoes.length === 0 ? (
          <Text className="text-center text-suave">Nenhum cartão cadastrado</Text>
        ) : (
          dados.cartoes.map((cartao) => (
            <CartaoCredito
              key={cartao.id}
              cartao={cartao}
              transacoes={dados.transacoes}
              hoje={hoje}
              onPress={() => setSelecionado(cartao)}
            />
          ))
        )}
        <FolhaAcoes visivel={selecionado !== null} acoes={acoes} onFechar={() => setSelecionado(null)} />
        {formulario ? (
          <FormularioCartao
            key={formulario.cartao?.id ?? "novo"}
            inicial={formulario.cartao}
            contas={dados.contas}
            onFechar={() => setFormulario(null)}
            onSalvar={(campos) =>
              formulario.cartao ? editarCartao(formulario.cartao.id, campos) : adicionarCartao(campos)
            }
          />
        ) : null}
      </RolagemSegura>
    </View>
  );
}
