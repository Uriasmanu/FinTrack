import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Cartao } from "@/components/cartao";
import { GraficoDepartamentos } from "@/components/mercado/grafico-departamentos";
import { GraficoGastoDia } from "@/components/mercado/grafico-gasto-dia";
import { SeletorMes } from "@/components/seletor-mes";
import { hojeISO } from "@/lib/datas";
import { gastoPorDepartamento, gastoPorDia, resumoMercadoDoMes } from "@/lib/mercado-graficos";
import { periodoDe, type Periodo } from "@/lib/periodo";
import { Cabecalho, Pagina } from "@/components/pagina";
import { formatarMoeda } from "@/lib/calculos";
import { useFinanceStore } from "@/stores/useFinanceStore";

function Estatistica({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <View className="flex-1 items-center rounded-2xl border border-borda bg-superficie px-2.5 py-3">
      <Text className="text-lg font-extrabold text-texto" numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      <Text className="mt-0.5 text-[9.5px] uppercase text-suave">{rotulo}</Text>
    </View>
  );
}

export default function Mercado() {
  const router = useRouter();
  const dados = useFinanceStore((s) => s.dados);
  const semCompras = (dados?.comprasMercado.length ?? 0) === 0;
  const [periodo, setPeriodo] = useState<Periodo>(() => periodoDe(hojeISO()));
  const gastoDias = useMemo(() => (dados ? gastoPorDia(dados.comprasMercado, periodo) : []), [dados, periodo]);
  const resumo = useMemo(
    () =>
      dados
        ? resumoMercadoDoMes(dados.comprasMercado, dados.produtosMercado, periodo)
        : { gasto: 0, compras: 0, maisComprado: null },
    [dados, periodo]
  );
  const gastoDepartamentos = useMemo(
    () => (dados ? gastoPorDepartamento(dados.comprasMercado, dados.produtosMercado, periodo) : []),
    [dados, periodo]
  );

  return (
    <Pagina>
      <Cabecalho titulo="Mercado" />
      <ScrollView contentContainerClassName="gap-3 p-4 pb-8" keyboardShouldPersistTaps="handled">
        <View className="flex-row gap-2.5">
          <Pressable
            onPress={() => router.push("/mercado/lista" as never)}
            className="flex-1 rounded-[14px] bg-marca p-3.5 active:opacity-80"
          >
            <Text className="text-center font-bold text-marca-sobre">Lista de Compras</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/mercado/compra" as never)}
            className="flex-1 rounded-[14px] bg-elevada p-3.5 active:opacity-80"
          >
            <Text className="text-center font-bold text-texto">Nova compra</Text>
          </Pressable>
        </View>
        <View className="flex-row gap-2">
          {[
            { titulo: "Compras", rota: "/mercado/historico" },
            { titulo: "Produtos", rota: "/mercado/produtos" },
            { titulo: "Importar", rota: "/mercado/importar" }
          ].map((b) => (
            <Pressable
              key={b.rota}
              onPress={() => router.push(b.rota as never)}
              className="flex-1 rounded-full border border-borda bg-superficie py-2 active:opacity-80"
            >
              <Text className="text-center text-xs font-semibold text-texto">{b.titulo}</Text>
            </Pressable>
          ))}
        </View>
        <View className="flex-row gap-2.5">
          <Estatistica valor={formatarMoeda(resumo.gasto)} rotulo="Gasto no mês" />
          <Estatistica valor={String(resumo.compras)} rotulo="Compras" />
          <Estatistica valor={resumo.maisComprado ?? "—"} rotulo="Mais comprado" />
        </View>
        {!semCompras ? (
          <Cartao>
            <SeletorMes periodo={periodo} onChange={setPeriodo} />
            <Text className="text-sm font-semibold text-suave">Gasto por dia</Text>
            <GraficoGastoDia dias={gastoDias} />
            <Text className="text-sm font-semibold text-suave">Gasto por categoria</Text>
            <GraficoDepartamentos itens={gastoDepartamentos} />
          </Cartao>
        ) : (
          <Text className="py-6 text-center text-suave">Registre a primeira compra para ver os gráficos.</Text>
        )}
      </ScrollView>
    </Pagina>
  );
}
