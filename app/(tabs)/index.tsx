import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pagina } from "@/components/pagina";
import { SaldoCorrente } from "@/components/dashboard/saldo-corrente";
import { ResumoDoMes } from "@/components/dashboard/resumo-do-mes";
import { Proximas } from "@/components/dashboard/proximas";
import { TopCategorias } from "@/components/dashboard/top-categorias";
import { hojeISO } from "@/lib/datas";
import { navegarMes, nomeDoMes, periodoDe, type Periodo } from "@/lib/periodo";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";

function Divisor() {
  return <View className="h-px bg-borda" />;
}

export default function Inicio() {
  const router = useRouter();
  const cores = useCores();
  const dados = useFinanceStore((s) => s.dados);
  const [periodo, setPeriodo] = useState<Periodo>(() => periodoDe(hojeISO()));
  if (!dados) return null;

  const hoje = hojeISO();
  const atual = periodoDe(hoje);
  const ehMesAtual = atual.mes === periodo.mes && atual.ano === periodo.ano;

  return (
    <Pagina>
      <View className="flex-row items-center justify-between px-5 pb-2.5 pt-5">
        <View className="flex-row items-center gap-3">
          <Pressable onPress={() => setPeriodo(navegarMes(periodo, -1))} accessibilityLabel="Mês anterior" hitSlop={10}>
            <Ionicons name="chevron-back" size={16} color={cores.suave} />
          </Pressable>
          <Pressable onPress={() => setPeriodo(atual)} disabled={ehMesAtual}>
            <Text className="text-[17px] font-bold text-texto">
              {nomeDoMes(periodo.mes)} {periodo.ano}
            </Text>
            {!ehMesAtual ? <Text className="text-[11px] font-semibold text-marca">Voltar para hoje</Text> : null}
          </Pressable>
          <Pressable onPress={() => setPeriodo(navegarMes(periodo, 1))} accessibilityLabel="Próximo mês" hitSlop={10}>
            <Ionicons name="chevron-forward" size={16} color={cores.suave} />
          </Pressable>
        </View>
        <Pressable onPress={() => router.push("/configuracoes" as never)} accessibilityLabel="Configurações" hitSlop={10}>
          <Ionicons name="settings-outline" size={19} color={cores.suave} />
        </Pressable>
      </View>
      <ScrollView contentContainerClassName="gap-5 px-5 pb-8 pt-2.5">
        <SaldoCorrente dados={dados} periodo={periodo} hoje={hoje} />
        <ResumoDoMes transacoes={dados.transacoes} periodo={periodo} hoje={hoje} />
        <Divisor />
        <TopCategorias transacoes={dados.transacoes} categorias={dados.categorias} periodo={periodo} />
        <Divisor />
        <Proximas transacoes={dados.transacoes} categorias={dados.categorias} periodo={periodo} hoje={hoje} />
      </ScrollView>
    </Pagina>
  );
}
