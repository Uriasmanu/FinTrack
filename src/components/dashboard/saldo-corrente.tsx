import { Text } from "react-native";
import { Cartao } from "@/components/cartao";
import { formatarMoeda } from "@/lib/calculos";
import { saldoCorrenteAntesDoMes, saldoCorrenteAte, variacaoSaldo } from "@/lib/saldos";
import type { Periodo } from "@/lib/periodo";
import type { DadosApp } from "@/types";

type Props = { dados: Pick<DadosApp, "contas" | "transacoes">; periodo: Periodo; hoje: string };

export function SaldoCorrente({ dados, periodo, hoje }: Props) {
  const saldoHoje = saldoCorrenteAte(dados, hoje);
  const saldoAnterior = saldoCorrenteAntesDoMes(dados, periodo.mes, periodo.ano, hoje);
  const { diferenca, percentual } = variacaoSaldo(saldoHoje, saldoAnterior);

  const baseEhZero = Math.abs(saldoAnterior) < 0.01;
  const mostrarVariacao = baseEhZero ? diferenca !== 0 : percentual !== 0;
  const positiva = baseEhZero ? diferenca >= 0 : percentual >= 0;
  const valorVariacao = baseEhZero ? formatarMoeda(Math.abs(diferenca)) : `${Math.abs(percentual).toFixed(1)}%`;

  return (
    <Cartao>
      <Text className="text-sm text-neutral-500 dark:text-neutral-400">Saldo conta corrente</Text>
      <Text className={`text-2xl font-bold ${saldoHoje >= 0 ? "text-green-600" : "text-red-600"}`}>
        {saldoHoje >= 0 ? "+" : ""}
        {formatarMoeda(saldoHoje)}
      </Text>
      {mostrarVariacao ? (
        <Text className={`text-xs ${positiva ? "text-green-600" : "text-red-600"}`}>
          {positiva ? "▲ Aumento" : "▼ Redução"} de {valorVariacao} vs mês anterior
        </Text>
      ) : null}
    </Cartao>
  );
}
