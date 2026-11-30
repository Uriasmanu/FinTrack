import { Pressable, Text, View } from "react-native";
import { formatarMoeda } from "@/lib/calculos";
import type { Periodo } from "@/lib/periodo";
import { ROTULO_TIPO_CONTA } from "@/lib/rotulos";
import { saldoContaAte, saldoContaDoMes } from "@/lib/saldos";
import type { Conta, Transacao } from "@/types";

type Props = {
  conta: Conta;
  transacoes: Transacao[];
  hoje: string;
  periodo: Periodo;
  onPress: () => void;
};

function Saldo({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <View>
      <Text className="text-xs text-neutral-500">{rotulo}</Text>
      <Text className={`font-semibold ${valor >= 0 ? "text-green-600" : "text-red-600"}`}>{formatarMoeda(valor)}</Text>
    </View>
  );
}

export function CartaoConta({ conta, transacoes, hoje, periodo, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      className="gap-2 rounded-xl border border-neutral-200 bg-white p-4 active:opacity-80 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <View>
        <Text className="text-base font-semibold text-neutral-900 dark:text-neutral-100">{conta.banco}</Text>
        <Text className="text-xs text-neutral-500">{ROTULO_TIPO_CONTA[conta.tipo]}</Text>
      </View>
      <View className="flex-row justify-between">
        <Saldo rotulo="Saldo hoje" valor={saldoContaAte(conta, transacoes, hoje)} />
        <Saldo rotulo="Saldo do mês" valor={saldoContaDoMes(conta, transacoes, periodo)} />
      </View>
    </Pressable>
  );
}
