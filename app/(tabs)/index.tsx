import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Alternador } from "@/components/alternador";
import { Pagina } from "@/components/pagina";
import { SaldoCorrente } from "@/components/dashboard/saldo-corrente";
import { ResumoDoMes } from "@/components/dashboard/resumo-do-mes";
import { Proximas } from "@/components/dashboard/proximas";
import { TopCategorias } from "@/components/dashboard/top-categorias";
import { hojeISO } from "@/lib/datas";
import { navegarMes, nomeDoMes, periodoDe, type Periodo } from "@/lib/periodo";
import { topCategoriasDespesa } from "@/lib/resumo-mensal";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";

type Aba = "resumo" | "categorias";

const ABAS: { valor: Aba; texto: string }[] = [
  { valor: "resumo", texto: "Resumo" },
  { valor: "categorias", texto: "Categorias" },
];

export default function Inicio() {
  const router = useRouter();
  const cores = useCores();
  const dados = useFinanceStore((s) => s.dados);
  const [periodo, setPeriodo] = useState<Periodo>(() => periodoDe(hojeISO()));
  const [aba, setAba] = useState<Aba>("resumo");
  if (!dados) return null;

  const hoje = hojeISO();
  const atual = periodoDe(hoje);
  const ehMesAtual = atual.mes === periodo.mes && atual.ano === periodo.ano;
  const categorias = topCategoriasDespesa(dados.transacoes, dados.categorias, periodo, Infinity);

  return (
    <Pagina>
      <View className="flex-row items-center justify-between border-b border-borda px-5 pb-2.5 pt-5">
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
      <ScrollView contentContainerClassName="gap-[18px] px-5 pb-8 pt-4" stickyHeaderIndices={[1]}>
        <SaldoCorrente dados={dados} periodo={periodo} hoje={hoje} />
        <View className="bg-fundo">
          <Alternador<Aba> opcoes={ABAS} valor={aba} onChange={setAba} />
        </View>
        {aba === "resumo" ? (
          <View className="gap-[18px]">
            <ResumoDoMes transacoes={dados.transacoes} periodo={periodo} hoje={hoje} />
            <View className="rounded-[20px] border border-borda bg-superficie p-4">
              <Text className="text-sm font-bold text-texto">Maior gasto do mês</Text>
              <TopCategorias itens={categorias.slice(0, 1)} transacoes={dados.transacoes} periodo={periodo} />
              {categorias.length > 1 ? (
                <Pressable onPress={() => setAba("categorias")} className="py-2 active:opacity-70">
                  <Text className="text-xs font-bold text-marca">Ver as {categorias.length} categorias</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : (
          <View>
            <Text className="text-sm font-bold text-texto">Para onde foi o dinheiro</Text>
            <TopCategorias itens={categorias} transacoes={dados.transacoes} periodo={periodo} />
          </View>
        )}
        <View className="h-px bg-borda" />
        <Proximas transacoes={dados.transacoes} categorias={dados.categorias} periodo={periodo} hoje={hoje} />
      </ScrollView>
    </Pagina>
  );
}
