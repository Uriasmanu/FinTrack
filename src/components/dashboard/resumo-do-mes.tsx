import { Text, View } from "react-native";
import { Cartao } from "@/components/cartao";
import { formatarMoeda } from "@/lib/calculos";
import type { Periodo } from "@/lib/periodo";
import { resumoMensal } from "@/lib/resumo-mensal";
import type { Transacao } from "@/types";

type Props = { transacoes: Transacao[]; periodo: Periodo; hoje: string };

function Linha({ rotulo, valor, cor }: { rotulo: string; valor: string; cor?: string }) {
  return (
    <View className="flex-row justify-between">
      <Text className="text-neutral-600 dark:text-neutral-400">{rotulo}</Text>
      <Text className={`font-medium ${cor ?? "text-neutral-900 dark:text-neutral-100"}`}>{valor}</Text>
    </View>
  );
}

export function ResumoDoMes({ transacoes, periodo, hoje }: Props) {
  const r = resumoMensal(transacoes, periodo, hoje);
  const corEconomia = r.percentualEconomia > 0 ? "text-green-600" : r.percentualEconomia < 0 ? "text-red-600" : undefined;

  return (
    <Cartao>
      <Text className="text-sm text-neutral-500 dark:text-neutral-400">Resumo mensal</Text>
      <Linha rotulo="Transações no mês" valor={String(r.quantidade)} />
      <Linha rotulo="Média de gasto por dia" valor={formatarMoeda(r.mediaGastoDiario)} />
      <Linha rotulo="Maior transação" valor={formatarMoeda(r.maiorTransacao)} />
      <Linha rotulo="Economia" valor={`${r.percentualEconomia.toFixed(1)}%`} cor={corEconomia} />
    </Cartao>
  );
}
