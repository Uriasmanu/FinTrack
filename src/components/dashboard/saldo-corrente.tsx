import { Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { formatarMoeda } from "@/lib/calculos";
import type { Periodo } from "@/lib/periodo";
import { ritmoDoMes, totaisDoMes, type StatusRitmo } from "@/lib/resumo-mensal";
import { saldoCorrenteAte } from "@/lib/saldos";
import { useCores } from "@/tema";
import type { DadosApp } from "@/types";

type Props = { dados: Pick<DadosApp, "contas" | "transacoes">; periodo: Periodo; hoje: string };

const RAIO = 30;
const CIRCUNFERENCIA = 2 * Math.PI * RAIO;

const SELO: Record<StatusRitmo, { texto: string; legenda: string; classe: string; fundo: string }> = {
  acima: { texto: "▲ Gastando acima do ritmo", legenda: "Acima do ritmo", classe: "text-despesa", fundo: "bg-despesa/15" },
  no_ritmo: { texto: "● No ritmo", legenda: "No ritmo", classe: "text-marca", fundo: "bg-marca/15" },
  abaixo: { texto: "▼ Abaixo do esperado", legenda: "Abaixo do esperado", classe: "text-receita", fundo: "bg-receita/15" },
  sem_receita: { texto: "Sem receitas no mês", legenda: "Sem receitas", classe: "text-suave", fundo: "bg-elevada" },
};

function porcento(fracao: number): string {
  return `${Math.round(fracao * 100)}%`;
}

export function SaldoCorrente({ dados, periodo, hoje }: Props) {
  const cores = useCores();
  const saldoHoje = saldoCorrenteAte(dados, hoje);
  const totais = totaisDoMes(dados.transacoes, periodo);
  const ritmo = ritmoDoMes(totais, periodo, hoje);
  const selo = SELO[ritmo.status];
  const corAnel = { acima: cores.despesa, no_ritmo: cores.marca, abaixo: cores.receita, sem_receita: cores.suave }[ritmo.status];
  const preenchido = Math.min(ritmo.fracaoGasta ?? 0, 1);

  return (
    <View className="rounded-[20px] border border-borda bg-superficie p-5">
      <View className="mb-2.5 flex-row items-center justify-between gap-2">
        <Text className="text-xs text-suave">Saldo em conta corrente</Text>
        <View className={`rounded-full px-2.5 py-1 ${selo.fundo}`}>
          <Text className={`text-[11px] font-bold ${selo.classe}`}>{selo.texto}</Text>
        </View>
      </View>
      <View className="flex-row items-center gap-[18px]">
        <Svg width={72} height={72} viewBox="0 0 72 72">
          <Circle cx={36} cy={36} r={RAIO} fill="none" stroke={cores.borda} strokeWidth={7} />
          <Circle
            cx={36}
            cy={36}
            r={RAIO}
            fill="none"
            stroke={corAnel}
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray={CIRCUNFERENCIA}
            strokeDashoffset={CIRCUNFERENCIA * (1 - preenchido)}
            transform="rotate(-90 36 36)"
          />
        </Svg>
        <View className="flex-1">
          <Text className="text-[30px] font-bold tracking-tight text-texto" numberOfLines={1} adjustsFontSizeToFit>
            {formatarMoeda(saldoHoje)}
          </Text>
          <Text className="mt-1 text-xs text-suave">
            {porcento(ritmo.fracaoMes)} do mês decorrido
            {ritmo.fracaoGasta !== null ? ` · ${porcento(ritmo.fracaoGasta)} já gasto` : ""}
          </Text>
        </View>
      </View>
      <View className="mt-3.5 h-1.5 overflow-hidden rounded bg-elevada">
        <View className="h-full bg-marca" style={{ width: `${ritmo.fracaoMes * 100}%` }} />
      </View>
      <View className="mt-1.5 flex-row justify-between">
        <Text className="text-[11px] text-suave">
          Dia {ritmo.diaAtual} de {ritmo.diasTotais}
        </Text>
        <Text className="text-[11px] text-suave">{selo.legenda}</Text>
      </View>
      <View className="mt-3.5 flex-row gap-7">
        <View className="gap-0.5">
          <Text className="text-[11px] text-suave">Receitas</Text>
          <Text className="text-base font-bold text-receita">{formatarMoeda(totais.receitas)}</Text>
        </View>
        <View className="gap-0.5">
          <Text className="text-[11px] text-suave">Despesas</Text>
          <Text className="text-base font-bold text-despesa">{formatarMoeda(totais.despesas)}</Text>
        </View>
      </View>
    </View>
  );
}
