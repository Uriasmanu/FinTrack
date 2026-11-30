import { Text, View } from "react-native";
import { Cartao } from "@/components/cartao";
import { formatarMoeda } from "@/lib/calculos";
import { mesAnterior, type Periodo } from "@/lib/periodo";
import { totaisDoMes, variacaoPercentual } from "@/lib/resumo-mensal";
import type { Transacao } from "@/types";

type Props = { transacoes: Transacao[]; periodo: Periodo };

function Variacao({ valor, bomQuandoSobe }: { valor: number; bomQuandoSobe: boolean }) {
  if (valor === 0) return null;
  const bom = bomQuandoSobe ? valor >= 0 : valor <= 0;
  return (
    <Text className={`text-xs ${bom ? "text-green-600" : "text-red-600"}`}>
      {valor >= 0 ? "▲" : "▼"} {Math.abs(valor).toFixed(1)}%
    </Text>
  );
}

export function ReceitasDespesas({ transacoes, periodo }: Props) {
  const atual = totaisDoMes(transacoes, periodo);
  const anterior = totaisDoMes(transacoes, mesAnterior(periodo));
  const temBase = anterior.receitas !== 0 || anterior.despesas !== 0;
  const percentualGuardado = atual.receitas > 0 ? (atual.guardado / atual.receitas) * 100 : 0;

  return (
    <Cartao>
      <Text className="text-sm text-neutral-500 dark:text-neutral-400">Receitas vs despesas</Text>
      <View className="flex-row justify-between">
        <View>
          <Text className="text-xs text-neutral-500">Receitas</Text>
          <Text className="text-lg font-bold text-green-600">{formatarMoeda(atual.receitas)}</Text>
          {temBase ? <Variacao valor={variacaoPercentual(atual.receitas, anterior.receitas)} bomQuandoSobe /> : null}
        </View>
        <View className="items-end">
          <Text className="text-xs text-neutral-500">Despesas</Text>
          <Text className="text-lg font-bold text-red-600">{formatarMoeda(atual.despesas)}</Text>
          {temBase ? (
            <Variacao valor={variacaoPercentual(atual.despesas, anterior.despesas)} bomQuandoSobe={false} />
          ) : null}
        </View>
      </View>
      <Text className="text-xs text-neutral-500 dark:text-neutral-400">
        Guardado: {formatarMoeda(atual.guardado)} ({percentualGuardado.toFixed(1)}% da receita)
      </Text>
    </Cartao>
  );
}
