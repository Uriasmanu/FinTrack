import { Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { formatarMoeda } from "@/lib/calculos";
import { mesAnterior, nomeDoMes, type Periodo } from "@/lib/periodo";
import { totaisDoMes, variacaoPercentual } from "@/lib/resumo-mensal";
import { saldoCorrenteAntesDoMes, saldoCorrenteAte, variacaoSaldo } from "@/lib/saldos";
import { useCores } from "@/tema";
import type { DadosApp } from "@/types";

type Props = { dados: Pick<DadosApp, "contas" | "transacoes">; periodo: Periodo; hoje: string };

function Total({
  rotulo,
  valor,
  variacao,
  icone,
}: {
  rotulo: string;
  valor: number;
  variacao: number | null;
  icone: "arrow-down" | "arrow-up";
}) {
  const cores = useCores();
  return (
    <View className="flex-1 gap-1 rounded-2xl bg-marca-sobre/15 p-3">
      <View className="flex-row items-center gap-1.5">
        <Ionicons name={icone} size={14} color={cores.marcaSobre} />
        <Text className="text-xs text-marca-sobre/80">{rotulo}</Text>
      </View>
      <Text className="text-base font-bold text-marca-sobre">{formatarMoeda(valor)}</Text>
      {variacao ? (
        <Text className="text-xs text-marca-sobre/80">
          {variacao > 0 ? "▲" : "▼"} {Math.abs(variacao).toFixed(1)}%
        </Text>
      ) : null}
    </View>
  );
}

export function SaldoCorrente({ dados, periodo, hoje }: Props) {
  const cores = useCores();
  const saldoHoje = saldoCorrenteAte(dados, hoje);
  const saldoAnterior = saldoCorrenteAntesDoMes(dados, periodo.mes, periodo.ano, hoje);
  const { diferenca, percentual } = variacaoSaldo(saldoHoje, saldoAnterior);

  const baseEhZero = Math.abs(saldoAnterior) < 0.01;
  const mostrarVariacao = baseEhZero ? diferenca !== 0 : percentual !== 0;
  const positiva = baseEhZero ? diferenca >= 0 : percentual >= 0;
  const valorVariacao = baseEhZero ? formatarMoeda(Math.abs(diferenca)) : `${Math.abs(percentual).toFixed(1)}%`;

  const anterior = mesAnterior(periodo);
  const atual = totaisDoMes(dados.transacoes, periodo);
  const passado = totaisDoMes(dados.transacoes, anterior);
  const temBase = passado.receitas !== 0 || passado.despesas !== 0;

  return (
    <View className="gap-4 rounded-3xl bg-marca p-5">
      <View className="gap-1">
        <Text className="text-sm text-marca-sobre/80">Saldo em conta corrente</Text>
        <Text className="text-4xl font-bold tracking-tight text-marca-sobre">{formatarMoeda(saldoHoje)}</Text>
        {mostrarVariacao ? (
          <View className="mt-1 flex-row items-center gap-1.5 self-start rounded-full bg-marca-sobre/15 px-3 py-1">
            <Ionicons name={positiva ? "trending-up" : "trending-down"} size={14} color={cores.marcaSobre} />
            <Text className="text-xs font-medium text-marca-sobre">
              {positiva ? "+" : "−"}
              {valorVariacao} vs {nomeDoMes(anterior.mes).toLowerCase()}
            </Text>
          </View>
        ) : null}
      </View>
      <View className="flex-row gap-3">
        <Total
          rotulo="Receitas"
          valor={atual.receitas}
          icone="arrow-down"
          variacao={temBase ? variacaoPercentual(atual.receitas, passado.receitas) : null}
        />
        <Total
          rotulo="Despesas"
          valor={atual.despesas}
          icone="arrow-up"
          variacao={temBase ? variacaoPercentual(atual.despesas, passado.despesas) : null}
        />
      </View>
    </View>
  );
}
