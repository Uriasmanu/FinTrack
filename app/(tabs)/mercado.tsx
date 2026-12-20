import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Cartao } from "@/components/cartao";
import { FiltroOrigemMercado } from "@/components/mercado/filtro-origem";
import { GraficoDepartamentos } from "@/components/mercado/grafico-departamentos";
import { GraficoGastoDia } from "@/components/mercado/grafico-gasto-dia";
import { SeletorMes } from "@/components/seletor-mes";
import { hojeISO } from "@/lib/datas";
import { devePedirReposicao, estoqueEstimado } from "@/lib/mercado-estoque";
import { gastoPorDepartamento, gastoPorDia, resumoMercadoDoMes } from "@/lib/mercado-graficos";
import { periodoDe, type Periodo } from "@/lib/periodo";
import { SeloVariacao } from "@/components/mercado/selo-variacao";
import { Cabecalho, Pagina } from "@/components/pagina";
import { formatarData, formatarMoeda } from "@/lib/calculos";
import { consultarPrecos, type FiltroOrigem } from "@/lib/mercado-consulta";
import { textoPrecoBase, textoQuantidadeComprada } from "@/lib/mercado-formato";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";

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
  const resumo = useMemo(
    () => (dados ? resumoMercadoDoMes(dados.comprasMercado, dados.produtosMercado, periodo) : { gasto: 0, compras: 0, maisComprado: null }),
    [dados, periodo]
  );
  const semCompraRegistrada = useMemo(() => {
    if (!dados || filtro !== "todas") return [];
    const comprados = new Set(dados.comprasMercado.flatMap((c) => c.itens.map((i) => i.produtoId)));
    const termo = busca.trim().toLowerCase();
    return dados.produtosMercado
      .filter((p) => !comprados.has(p.id) && (!termo || p.nome.toLowerCase().includes(termo)))
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }, [dados, filtro, busca]);
  const gastoDepartamentos = useMemo(
    () => (dados ? gastoPorDepartamento(dados.comprasMercado, dados.produtosMercado, periodo) : []),
    [dados, periodo]
  );

  return (
    <Pagina>
      <Cabecalho titulo="Mercado" />
      <ScrollView contentContainerClassName="gap-3 p-4 pb-8" keyboardShouldPersistTaps="handled">
        <View className="flex-row gap-2.5">
          <Pressable onPress={() => router.push("/mercado/lista" as never)} className="flex-1 rounded-[14px] bg-marca p-3.5 active:opacity-80">
            <Text className="text-center font-bold text-marca-sobre">Lista de Compras</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/mercado/compra" as never)} className="flex-1 rounded-[14px] bg-elevada p-3.5 active:opacity-80">
            <Text className="text-center font-bold text-texto">Nova compra</Text>
          </Pressable>
        </View>
        <View className="flex-row gap-2">
          {[
            { titulo: "Compras", rota: "/mercado/historico" },
            { titulo: "Produtos", rota: "/mercado/produtos" },
            { titulo: "Importar", rota: "/mercado/importar" },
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
        ) : null}
        <TextInput
          value={busca}
          onChangeText={setBusca}
          placeholder="Buscar produto"
          placeholderTextColor={cores.suave}
          className="rounded-2xl border border-borda bg-superficie px-4 py-3.5 text-base text-texto"
        />
        <FiltroOrigemMercado valor={filtro} onChange={setFiltro} />

        {resultados.length > 0 || semCompraRegistrada.length > 0 ? (
          <Text className="text-xs font-bold uppercase text-suave">Produtos já cadastrados</Text>
        ) : null}
        {resultados.length === 0 && semCompraRegistrada.length === 0 ? (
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
        {semCompraRegistrada.map((p) => (
          <View
            key={p.id}
            className="flex-row items-center justify-between rounded-[14px] border border-borda bg-superficie px-3.5 py-3"
          >
            <View className="flex-1">
              <Text className="text-sm font-bold text-texto" numberOfLines={1}>
                {p.nome}
                {p.marca ? ` · ${p.marca}` : ""}
              </Text>
              <Text className="text-[11px] text-suave">Sem compra registrada ainda</Text>
            </View>
            <Pressable
              onPress={() => router.push("/mercado/compra" as never)}
              accessibilityLabel={`Registrar compra de ${p.nome}`}
              className="h-8 w-8 items-center justify-center rounded-full bg-marca-clara active:opacity-80"
            >
              <Ionicons name="add" size={18} color={cores.marca} />
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </Pagina>
  );
}
