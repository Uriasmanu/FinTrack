import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Cartao } from "@/components/cartao";
import { FiltroOrigemMercado } from "@/components/mercado/filtro-origem";
import { ResumoEstoque } from "@/components/mercado/resumo-estoque";
import { SeloVariacao } from "@/components/mercado/selo-variacao";
import { RolagemSegura } from "@/components/pagina";
import { formatarData } from "@/lib/calculos";
import { consultarPrecos, ultimoPorOrigem, type FiltroOrigem } from "@/lib/mercado-consulta";
import { ROTULO_ORIGEM_COMPRA, textoPrecoBase, textoQuantidadeComprada } from "@/lib/mercado-formato";
import { unidadeBaseDaDimensao } from "@/lib/mercado-precos";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { OrigemCompra } from "@/types";

export default function DetalheProduto() {
  const { chave } = useLocalSearchParams<{ chave: string }>();
  const dados = useFinanceStore((s) => s.dados);
  const [filtro, setFiltro] = useState<FiltroOrigem>("todas");

  const grupo = useMemo(() => {
    if (!dados) return undefined;
    return consultarPrecos(dados.produtosMercado, dados.comprasMercado, filtro, "").find((r) => r.chave === chave);
  }, [dados, filtro, chave]);

  if (!dados) return null;

  return (
    <RolagemSegura className="flex-1 bg-fundo" contentContainerClassName="gap-3 p-4">
      <FiltroOrigemMercado valor={filtro} onChange={setFiltro} />
      {!grupo ? (
        <Text className="py-6 text-center text-suave">Sem compras para este produto neste filtro.</Text>
      ) : (
        <>
          <Text className="text-2xl font-bold tracking-tight text-texto">{grupo.nome}</Text>
          {grupo.marcas.map((m) => {
            const porOrigem = ultimoPorOrigem(m.produto.id, dados.comprasMercado);
            const barata = grupo.maisBarata?.produto.id === m.produto.id;
            return (
              <Cartao key={m.produto.id}>
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="flex-1 text-base font-semibold text-texto">{m.produto.marca ?? "Sem marca"}</Text>
                  {barata ? <Text className="text-xs font-bold text-receita">Mais barata</Text> : null}
                </View>
                <View className="flex-row items-center justify-between">
                  <Text className="text-xl font-bold text-texto">
                    {textoPrecoBase(m.ultimo.precoPorUnidadeBase, m.unidadeBase)}
                  </Text>
                  <SeloVariacao variacao={m.variacao} />
                </View>
                <Text className="text-xs text-suave">
                  Menor {textoPrecoBase(m.menor, m.unidadeBase)} · Maior {textoPrecoBase(m.maior, m.unidadeBase)}
                </Text>

                <ResumoEstoque produtoId={m.produto.id} compras={dados.comprasMercado} />

                <Text className="pt-2 text-xs font-semibold uppercase tracking-wide text-suave">Último por origem</Text>
                {(Object.keys(porOrigem) as OrigemCompra[]).map((o) => (
                  <View key={o} className="flex-row justify-between">
                    <Text className="text-sm text-texto">{ROTULO_ORIGEM_COMPRA[o]}</Text>
                    <Text className="text-sm text-texto">
                      {textoPrecoBase(porOrigem[o]!.precoPorUnidadeBase, unidadeBaseDaDimensao(porOrigem[o]!.dimensao))}
                    </Text>
                  </View>
                ))}

                <Text className="pt-2 text-xs font-semibold uppercase tracking-wide text-suave">Histórico</Text>
                {[...m.historico].reverse().map((p) => (
                  <View key={`${p.compraId}-${p.dimensao}`} className="flex-row justify-between">
                    <Text className="flex-1 text-sm text-suave">
                      {formatarData(p.data)} · {ROTULO_ORIGEM_COMPRA[p.origem]} · {textoQuantidadeComprada(m.produto, p)}
                    </Text>
                    <Text className="text-sm text-texto">
                      {textoPrecoBase(p.precoPorUnidadeBase, unidadeBaseDaDimensao(p.dimensao))}
                    </Text>
                  </View>
                ))}
              </Cartao>
            );
          })}
        </>
      )}
    </RolagemSegura>
  );
}
