import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { formatarMoeda } from "@/lib/calculos";
import type { Periodo } from "@/lib/periodo";
import { ROTULO_TIPO_CONTA } from "@/lib/rotulos";
import { saldoContaAte, saldoPrevistoFimDoMes } from "@/lib/saldos";
import { useCores } from "@/tema";
import type { Conta, TipoConta, Transacao } from "@/types";

type Props = {
  conta: Conta;
  transacoes: Transacao[];
  hoje: string;
  periodo: Periodo;
  onPress: () => void;
};

type NomeIcone = ComponentProps<typeof Ionicons>["name"];

const ICONE_TIPO: Record<TipoConta, NomeIcone> = {
  corrente: "card-outline",
  poupanca: "wallet-outline",
  investimento: "trending-up-outline",
  ticket: "ticket-outline",
};

function corSaldo(valor: number): string {
  return valor >= 0 ? "text-receita" : "text-despesa";
}

export function CartaoConta({ conta, transacoes, hoje, periodo, onPress }: Props) {
  const cores = useCores();
  const saldoHoje = saldoContaAte(conta, transacoes, hoje);
  const saldoMes = saldoPrevistoFimDoMes(conta, transacoes, periodo);

  return (
    <Pressable
      onPress={onPress}
      className="gap-4 rounded-[20px] border border-borda bg-superficie p-4 active:opacity-80"
    >
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-[14px] bg-marca-clara">
          <Ionicons name={ICONE_TIPO[conta.tipo]} size={20} color={cores.marca} />
        </View>
        <View className="flex-1">
          <Text className="text-base font-bold text-texto" numberOfLines={1}>
            {conta.banco}
          </Text>
          <Text className="text-xs text-suave">{ROTULO_TIPO_CONTA[conta.tipo]}</Text>
        </View>
      </View>
      <View className="flex-row items-end justify-between">
        <View>
          <Text className="text-xs text-suave">Saldo hoje</Text>
          <Text className={`text-2xl font-bold tracking-tight ${corSaldo(saldoHoje)}`}>{formatarMoeda(saldoHoje)}</Text>
        </View>
        <View className="items-end">
          <Text className="text-xs text-suave">Previsto no fim do mês</Text>
          <Text className={`font-semibold ${corSaldo(saldoMes)}`}>{formatarMoeda(saldoMes)}</Text>
        </View>
      </View>
    </Pressable>
  );
}
