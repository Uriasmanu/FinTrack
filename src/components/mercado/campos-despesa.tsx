import { Text, View } from "react-native";
import { Interruptor } from "@/components/interruptor";
import { Seletor } from "@/components/seletor";
import { categoriasDeDespesa, type OpcoesDespesaCompra } from "@/lib/mercado-despesa";
import { rotuloConta } from "@/lib/rotulos";
import { useFinanceStore } from "@/stores/useFinanceStore";

type Props = { opcoes: OpcoesDespesaCompra; onChange: (opcoes: OpcoesDespesaCompra) => void };

/** Campos da Despesa que a Compra de Mercado gera: conta, cartão, categoria e Confirmada. */
export function CamposDespesa({ opcoes, onChange }: Props) {
  const dados = useFinanceStore((s) => s.dados);
  if (!dados) return null;

  return (
    <View className="gap-3">
      <Text className="text-sm font-semibold text-suave">Despesa gerada</Text>
      <Seletor
        rotulo="Conta"
        valor={opcoes.contaId}
        opcoes={dados.contas.map((c) => ({ valor: c.id, texto: rotuloConta(c) }))}
        onChange={(contaId) => onChange({ ...opcoes, contaId })}
      />
      {dados.cartoes.length > 0 ? (
        <Seletor
          rotulo="Cartão"
          valor={opcoes.cartaoId ?? ""}
          opcoes={[{ valor: "", texto: "Nenhum" }, ...dados.cartoes.map((c) => ({ valor: c.id, texto: c.nome }))]}
          onChange={(cartaoId) => onChange({ ...opcoes, cartaoId: cartaoId || null })}
        />
      ) : null}
      <Seletor
        rotulo="Categoria da despesa"
        valor={opcoes.categoriaId}
        opcoes={categoriasDeDespesa(dados.categorias).map((c) => ({ valor: c.id, texto: c.nome }))}
        onChange={(categoriaId) => onChange({ ...opcoes, categoriaId })}
      />
      <Interruptor
        rotulo="Transação efetivada"
        valor={opcoes.confirmada}
        onChange={(confirmada) => onChange({ ...opcoes, confirmada })}
      />
    </View>
  );
}
