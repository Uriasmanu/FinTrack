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
  corrente: "business-outline",
  poupanca: "wallet-outline",
  investimento: "trending-up-outline",
  ticket: "ticket-outline",
};

function corSaldo(valor: number): string {
  return valor >= 0 ? "text-receita" : "text-despesa";
}

// Saldo negativo conta como zero na barra.
function progressoMeta(saldo: number, meta: number): number {
  if (meta <= 0) return 0;
  return Math.min(Math.max(saldo / meta, 0), 1);
}

export function CartaoConta({ conta, transacoes, hoje, periodo, onPress }: Props) {
  const cores = useCores();
  const saldoHoje = saldoContaAte(conta, transacoes, hoje);
  const saldoMes = saldoPrevistoFimDoMes(conta, transacoes, periodo);
  const meta = conta.meta && conta.meta > 0 ? conta.meta : null;
  const progresso = meta ? progressoMeta(saldoHoje, meta) : 0;
  const corBarra = conta.tipo === "investimento" ? cores.receita : cores.marca;

  return (
    <Pressable onPress={onPress} className="rounded-[18px] border border-borda bg-superficie p-3.5 active:opacity-80">
      <View className="mb-2.5 flex-row items-center gap-2.5">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-elevada">
          <Ionicons name={ICONE_TIPO[conta.tipo]} size={17} color={cores.texto} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-[15px] font-bold text-texto" numberOfLines={1}>
            {conta.banco}
          </Text>
          <Text className="mt-0.5 text-[11px] text-suave">{ROTULO_TIPO_CONTA[conta.tipo]}</Text>
        </View>
        <View className="items-end">
          <Text className={`text-sm font-extrabold ${corSaldo(saldoHoje)}`}>{formatarMoeda(saldoHoje)}</Text>
          <Text className="text-[10px] text-suave">prev. {formatarMoeda(saldoMes)}</Text>
        </View>
      </View>
      {meta ? (
        <>
          <View className="mt-0.5 h-[9px] overflow-hidden rounded-[5px] bg-elevada">
            <View className="h-full rounded-[5px]" style={{ width: `${progresso * 100}%`, backgroundColor: corBarra }} />
          </View>
          <View className="mt-1.5 flex-row justify-between">
            <Text className="text-[10.5px] text-suave">Meta: {formatarMoeda(meta)}</Text>
            <Text className="text-[10.5px] text-suave">{Math.round(progresso * 100)}%</Text>
          </View>
        </>
      ) : (
        <Text className="text-[10.5px] text-suave">Sem meta definida · toque para editar</Text>
      )}
    </Pressable>
  );
}
