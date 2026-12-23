import { Text, View } from "react-native";
import { formatarMoeda } from "@/lib/calculos";
import type { Periodo } from "@/lib/periodo";
import { resumoMensal } from "@/lib/resumo-mensal";
import type { Transacao } from "@/types";

type Props = { transacoes: Transacao[]; periodo: Periodo; hoje: string };

function Mini({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View className="flex-1 items-center rounded-[14px] border border-borda bg-superficie px-1 py-3">
      <Text className="text-xs text-suave">{rotulo}</Text>
      <Text className="text-sm font-bold text-texto" numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
    </View>
  );
}

export function ResumoDoMes({ transacoes, periodo, hoje }: Props) {
  const r = resumoMensal(transacoes, periodo, hoje);

  return (
    <View className="flex-row gap-2.5">
      <Mini rotulo="Média/dia" valor={formatarMoeda(r.mediaGastoDiario)} />
      <Mini rotulo="Maior transação" valor={formatarMoeda(r.maiorTransacao)} />
      <Mini rotulo="Economia" valor={`${r.percentualEconomia.toFixed(1).replace(".", ",")}%`} />
    </View>
  );
}
