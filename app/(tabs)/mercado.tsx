import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { Botao } from "@/components/botao";
import { Cartao } from "@/components/cartao";
import { FiltroOrigemMercado } from "@/components/mercado/filtro-origem";
import { GraficoDepartamentos } from "@/components/mercado/grafico-departamentos";
import { GraficoGastoDia } from "@/components/mercado/grafico-gasto-dia";
import { SeletorMes } from "@/components/seletor-mes";
import { hojeISO } from "@/lib/datas";
import { devePedirReposicao, estoqueEstimado } from "@/lib/mercado-estoque";
import { gastoPorDepartamento, gastoPorDia } from "@/lib/mercado-graficos";
import { periodoDe, type Periodo } from "@/lib/periodo";
import { SeloVariacao } from "@/components/mercado/selo-variacao";
import { Cabecalho, Pagina } from "@/components/pagina";
import { formatarData, formatarMoeda } from "@/lib/calculos";
import { consultarPrecos, type FiltroOrigem } from "@/lib/mercado-consulta";
import { textoPrecoBase, textoQuantidadeComprada } from "@/lib/mercado-formato";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";

export default function Mercado() {
  const router = useRouter();
  const cores = useCores();
  const dados = useFinanceStore((s) => s.dados);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<FiltroOrigem>("todas");

  const resultados = useMemo(
    () => (dados ? consultarPrecos(dados.produtosMercado, dados.comprasMercado, filtro, busca) : []),
    [dados, filtro, busca]
  );
  const semCompras = (dados?.comprasMercado.length ?? 0) === 0;
  const [periodo, setPeriodo] = useState<Periodo>(() => periodoDe(hojeISO()));
  const acabando = useMemo(() => {
    if (!dados) return new Set<string>();
    const hoje = hojeISO();
    return new Set(
      dados.produtosMercado
        .filter((p) => {
          const e = estoqueEstimado(dados.comprasMercado, p.id, hoje);
          return !!e && devePedirReposicao(e);
        })
        .map((p) => p.id)
    );
  }, [dados]);
  const gastoDias = useMemo(() => (dados ? gastoPorDia(dados.comprasMercado, periodo) : []), [dados, periodo]);
  const gastoDepartamentos = useMemo(
    () => (dados ? gastoPorDepartamento(dados.comprasMercado, dados.produtosMercado, periodo) : []),
    [dados, periodo]
  );

  return (
    <Pagina>
      <Cabecalho titulo="Mercado" />
      <ScrollView contentContainerClassName="gap-3 p-4 pb-8" keyboardShouldPersistTaps="handled">
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Botao titulo="Lista de Compras" onPress={() => router.push("/mercado/lista" as never)} />
          </View>
          <View className="flex-1">
            <Botao titulo="Nova compra" variante="secundario" onPress={() => router.push("/mercado/compra" as never)} />
          </View>
        </View>
        {!semCompras ? (
          <Cartao>
            <SeletorMes periodo={periodo} onChange={setPeriodo} />
            <Text className="text-sm font-semibold text-suave">Gasto por dia</Text>
            <GraficoGastoDia dias={gastoDias} />
            <Text className="text-sm font-semibold text-suave">Gasto por categoria</Text>
            <GraficoDepartamentos itens={gastoDepartamentos} />
          </Cartao>
        ) : null}
        <TextInput
          value={busca}
          onChangeText={setBusca}
          placeholder="Buscar produto"
          placeholderTextColor={cores.suave}
          className="rounded-2xl border border-borda bg-superficie px-4 py-3.5 text-base text-texto"
        />
        <FiltroOrigemMercado valor={filtro} onChange={setFiltro} />

        {resultados.length === 0 ? (
          <Text className="py-6 text-center text-suave">
            {semCompras
              ? "Registre a primeira compra para acompanhar os preços."
              : "Nenhum produto encontrado."}
          </Text>
        ) : (
          resultados.map((r) => {
            const ultimo = r.marcas.reduce((a, b) => (b.ultimo.data >= a.ultimo.data ? b : a));
            return (
              <Pressable
                key={r.chave}
                onPress={() => router.push({ pathname: "/mercado/[chave]", params: { chave: r.chave } } as never)}
                className="active:opacity-80"
              >
                <Cartao>
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="flex-1 text-base font-semibold text-texto" numberOfLines={1}>
                      {r.nome}
                    </Text>
                    {r.marcas.some((m) => acabando.has(m.produto.id)) ? (
                      <Text className="text-xs font-bold text-alerta">Repor</Text>
                    ) : null}
                  </View>
                  <View className="flex-row items-center justify-between">
                    <Text className="text-lg font-bold text-texto">
                      {textoQuantidadeComprada(ultimo.produto, ultimo.ultimo)} · {formatarMoeda(ultimo.ultimo.valorPago)}
                    </Text>
                    <Text className="text-xs text-suave">{formatarData(r.ultimaData)}</Text>
                  </View>
                  <View className="flex-row items-center justify-between">
                    <Text className="text-xs text-suave">
                      {textoPrecoBase(ultimo.ultimo.precoPorUnidadeBase, ultimo.unidadeBase)}
                    </Text>
                    <SeloVariacao variacao={ultimo.variacao} />
                  </View>
                  {r.maisBarata ? (
                    <Text className="text-xs text-suave">
                      Mais barata: {r.maisBarata.produto.marca ?? "sem marca"}
                    </Text>
                  ) : null}
                </Cartao>
              </Pressable>
            );
          })
        )}

        <View className="flex-row gap-2">
          <View className="flex-1">
            <Botao titulo="Compras" variante="secundario" onPress={() => router.push("/mercado/historico" as never)} />
          </View>
          <View className="flex-1">
            <Botao titulo="Produtos" variante="secundario" onPress={() => router.push("/mercado/produtos" as never)} />
          </View>
          <View className="flex-1">
            <Botao titulo="Importar" variante="secundario" onPress={() => router.push("/mercado/importar" as never)} />
          </View>
        </View>
      </ScrollView>
    </Pagina>
  );
}
