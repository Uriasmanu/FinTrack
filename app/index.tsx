import { ScrollView, Text, View } from "react-native";
import { Link } from "expo-router";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { saldoConta, saldoCorrenteAte } from "@/lib/saldos";
import { formatarMoeda } from "@/lib/calculos";
import { hojeISO } from "@/lib/datas";

export default function Saldos() {
  const dados = useFinanceStore((s) => s.dados);
  if (!dados) return null;

  return (
    <ScrollView className="flex-1 bg-white" contentContainerClassName="gap-3 p-4">
      <View className="rounded-xl bg-gray-100 p-4">
        <Text className="text-sm text-gray-500">Saldo conta corrente</Text>
        <Text className="text-2xl font-bold">{formatarMoeda(saldoCorrenteAte(dados, hojeISO()))}</Text>
      </View>
      {dados.contas.map((conta) => (
        <View key={conta.id} className="flex-row justify-between rounded-xl border border-gray-200 p-4">
          <View>
            <Text className="font-medium">{conta.banco}</Text>
            <Text className="text-xs text-gray-500">{conta.tipo}</Text>
          </View>
          <Text className="font-semibold">{formatarMoeda(saldoConta(conta, dados.transacoes))}</Text>
        </View>
      ))}
      <Link href="/configuracoes" className="pt-2 text-center text-blue-600">
        Configurações
      </Link>
    </ScrollView>
  );
}
