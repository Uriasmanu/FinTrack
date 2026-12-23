import { Text, View } from "react-native";
import { formatarMoeda } from "@/lib/calculos";
import type { Periodo } from "@/lib/periodo";
import { totaisDoMes } from "@/lib/resumo-mensal";
import { saldoCorrenteAte } from "@/lib/saldos";
import type { DadosApp } from "@/types";

type Props = { dados: Pick<DadosApp, "contas" | "transacoes">; periodo: Periodo; hoje: string };

function Total({ rotulo, valor, cor = "text-texto" }: { rotulo: string; valor: number; cor?: string }) {
  return (
    <View className="gap-0.5">
      <Text className="text-xs text-suave">{rotulo}</Text>
      <Text className={`text-base font-bold ${cor}`}>{formatarMoeda(valor)}</Text>
    </View>
  );
}

export function SaldoCorrente({ dados, periodo, hoje }: Props) {
  const totais = totaisDoMes(dados.transacoes, periodo);

  return (
    <View className="rounded-[20px] border border-borda bg-superficie p-4">
      <Text className="text-xs text-suave">Saldo em conta corrente</Text>
      <Text className="text-[30px] font-bold text-texto" numberOfLines={1} adjustsFontSizeToFit>
        {formatarMoeda(saldoCorrenteAte(dados, hoje))}
      </Text>
      <View className="mt-3 flex-row flex-wrap justify-between gap-2">
        <Total rotulo="Receitas" valor={totais.receitas} cor="text-receita" />
        <Total rotulo="Despesas" valor={totais.despesas} cor="text-despesa" />
        <Total rotulo="Sobra" valor={totais.receitas - totais.despesas} />
      </View>
    </View>
  );
}
