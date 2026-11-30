import { useState } from "react";
import { ScrollView } from "react-native";
import { Pagina } from "@/components/pagina";
import { SeletorMes } from "@/components/seletor-mes";
import { SaldoCorrente } from "@/components/dashboard/saldo-corrente";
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
    <Pagina>
      <ScrollView contentContainerClassName="gap-4 p-4 pb-8">
        <SeletorMes periodo={periodo} onChange={setPeriodo} />
        <SaldoCorrente dados={dados} periodo={periodo} hoje={hoje} />
        <ResumoDoMes transacoes={dados.transacoes} periodo={periodo} hoje={hoje} />
        <TopCategorias transacoes={dados.transacoes} categorias={dados.categorias} periodo={periodo} />
        <Proximas transacoes={dados.transacoes} categorias={dados.categorias} periodo={periodo} hoje={hoje} />
      </ScrollView>
    </Pagina>
  );
}
