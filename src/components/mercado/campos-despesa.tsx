import { Text, View } from "react-native";
import { Interruptor } from "@/components/interruptor";
import { Seletor } from "@/components/seletor";
import {
  categoriasDeDespesa,
  type OpcoesDespesaCompra,
} from "@/lib/mercado-despesa";
import { rotuloConta } from "@/lib/rotulos";
import { useFinanceStore } from "@/stores/useFinanceStore";

type Props = {
  opcoes: OpcoesDespesaCompra;
  onChange: (opcoes: OpcoesDespesaCompra) => void;
};

/** Campos da Despesa que a Compra de Mercado gera: conta, cartão, categoria e Confirmada. */
export function CamposDespesa({ opcoes, onChange }: Props) {
  const dados = useFinanceStore((s) => s.dados);
  if (!dados) return null;

  function escolherContaOuCartao(valor: string) {
    const [origem, id] = [
      valor.slice(0, valor.indexOf(":")),
      valor.slice(valor.indexOf(":") + 1),
    ];
    if (origem === "cartao") {
      const cartao = dados!.cartoes.find((c) => c.id === id);
      if (cartao)
        onChange({
          ...opcoes,
          cartaoId: id,
          contaId: cartao.contaId,
          confirmada: true,
        });
      return;
    }
    onChange({ ...opcoes, cartaoId: null, contaId: id });
  }

  return (
    <View className="gap-3">
      <Text className="text-sm font-semibold text-suave">Despesa gerada</Text>
      <Seletor
        rotulo="Conta"
        valor={
          opcoes.cartaoId
            ? `cartao:${opcoes.cartaoId}`
            : `conta:${opcoes.contaId}`
        }
        opcoes={[
          ...dados.contas.map((c) => ({
            valor: `conta:${c.id}`,
            texto: rotuloConta(c),
          })),
          ...dados.cartoes.map((c) => ({
            valor: `cartao:${c.id}`,
            texto: `Cartão · ${c.nome}`,
          })),
        ]}
        onChange={escolherContaOuCartao}
      />
      <Seletor
        rotulo="Categoria da despesa"
        valor={opcoes.categoriaId}
        opcoes={categoriasDeDespesa(dados.categorias).map((c) => ({
          valor: c.id,
          texto: c.nome,
        }))}
        onChange={(categoriaId) => onChange({ ...opcoes, categoriaId })}
      />
      {opcoes.cartaoId ? null : (
        <Interruptor
          rotulo="Transação efetivada"
          valor={opcoes.confirmada}
          onChange={(confirmada) => onChange({ ...opcoes, confirmada })}
        />
      )}
    </View>
  );
}
