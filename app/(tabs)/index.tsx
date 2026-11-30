import { useState } from "react";
import { ScrollView } from "react-native";
import { SeletorMes } from "@/components/seletor-mes";
import { SaldoCorrente } from "@/components/dashboard/saldo-corrente";
import { ReceitasDespesas } from "@/components/dashboard/receitas-despesas";
import { ResumoDoMes } from "@/components/dashboard/resumo-do-mes";
import { Proximas } from "@/components/dashboard/proximas";
import { TopCategorias } from "@/components/dashboard/top-categorias";
import { hojeISO } from "@/lib/datas";
import { periodoDe, type Periodo } from "@/lib/periodo";
import { useFinanceStore } from "@/stores/useFinanceStore";

export default function Inicio() {
  const dados = useFinanceStore((s) => s.dados);
  const [periodo, setPeriodo] = useState<Periodo>(() => periodoDe(hojeISO()));
  if (!dados) return null;

  const hoje = hojeISO();

  return (
    <ScrollView contentContainerClassName="gap-3 p-4">
      <SeletorMes periodo={periodo} onChange={setPeriodo} />
      <SaldoCorrente dados={dados} periodo={periodo} hoje={hoje} />
      <ReceitasDespesas transacoes={dados.transacoes} periodo={periodo} />
      <ResumoDoMes transacoes={dados.transacoes} periodo={periodo} hoje={hoje} />
      <Proximas transacoes={dados.transacoes} periodo={periodo} hoje={hoje} />
      <TopCategorias transacoes={dados.transacoes} categorias={dados.categorias} periodo={periodo} />
    </ScrollView>
  );
}
