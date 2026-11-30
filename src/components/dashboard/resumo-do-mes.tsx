import { Text, View } from "react-native";
import { formatarMoeda } from "@/lib/calculos";
import type { Periodo } from "@/lib/periodo";
import { resumoMensal } from "@/lib/resumo-mensal";
import type { Transacao } from "@/types";

type Props = { transacoes: Transacao[]; periodo: Periodo; hoje: string };

function Mini({ rotulo, valor, cor = "text-texto" }: { rotulo: string; valor: string; cor?: string }) {
  return (
    <View className="flex-1 gap-0.5 rounded-2xl border border-borda bg-superficie p-3">
      <Text className="text-xs text-suave">{rotulo}</Text>
      <Text className={`text-base font-bold ${cor}`} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
    </View>
  );
}

export function ResumoDoMes({ transacoes, periodo, hoje }: Props) {
  const r = resumoMensal(transacoes, periodo, hoje);
  const corEconomia = r.percentualEconomia > 0 ? "text-receita" : r.percentualEconomia < 0 ? "text-despesa" : undefined;

  return (
    <View className="gap-2">
      <View className="flex-row gap-3">
        <Mini rotulo="Média por dia" valor={formatarMoeda(r.mediaGastoDiario)} />
        <Mini rotulo="Maior transação" valor={formatarMoeda(r.maiorTransacao)} />
        <Mini rotulo="Economia" valor={`${r.percentualEconomia.toFixed(0)}%`} cor={corEconomia} />
      </View>
      <Text className="px-1 text-xs text-suave">{r.quantidade} transação(ões) efetivada(s) no mês</Text>
    </View>
  );
}
