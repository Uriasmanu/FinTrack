import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { Cartao } from "@/components/cartao";
import { SeloVariacao } from "@/components/mercado/selo-variacao";
import { RolagemSegura } from "@/components/pagina";
import { rotuloDepartamento } from "@/lib/departamentos-mercado";
import { buscarItensCatalogo, montarCatalogo } from "@/lib/mercado-catalogo";
import { textoPrecoBase, textoQuantidadeComprada } from "@/lib/mercado-formato";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";

function textoMarcas(marcas: (string | undefined)[]): string {
  const nomes = marcas.filter((m): m is string => !!m);
  if (nomes.length === 0) return "Sem marca";
  return nomes.length === 1 ? nomes[0] : `${nomes.length} marcas`;
}

export default function GerenciarProdutos() {
  const dados = useFinanceStore((s) => s.dados);
  const router = useRouter();
  const cores = useCores();
  const [busca, setBusca] = useState("");
  if (!dados) return null;

  const catalogo = montarCatalogo(dados.produtosMercado, dados.comprasMercado);
  const itens = busca.trim() ? buscarItensCatalogo(catalogo, busca, catalogo.length) : catalogo;

  return (
    <RolagemSegura
      className="flex-1 bg-fundo"
      contentContainerClassName="gap-3 p-4"
      keyboardShouldPersistTaps="handled"
    >
      <TextInput
        value={busca}
        onChangeText={setBusca}
        placeholder="Buscar produto"
        placeholderTextColor={cores.suave}
        className="rounded-2xl border border-borda bg-superficie px-4 py-3.5 text-base text-texto"
      />
      {itens.length === 0 ? (
        <Text className="py-6 text-center text-suave">
          {catalogo.length === 0 ? "Nenhum produto ainda." : "Nenhum produto encontrado."}
        </Text>
      ) : (
        itens.map((item) => (
          <Pressable
            key={item.chave}
            onPress={() =>
              router.push({
                pathname: "/mercado/detalhe-produto",
                params: { chave: item.chave }
              } as never)
            }
            className="active:opacity-80"
          >
            <Cartao>
              <View className="flex-row justify-between">
                <Text className="text-base font-semibold text-texto">{item.nome}</Text>
                <Text className="text-sm text-suave">{item.totalCompras} compra(s)</Text>
              </View>
              <Text className="text-sm text-suave">
                {textoMarcas(item.produtos.map((p) => p.marca))} · {rotuloDepartamento(item.departamentoId)}
              </Text>
              {item.ultimo && item.unidadeBase ? (
                <View className="mt-1 flex-row items-center justify-between">
                  <Text className="flex-1 text-sm text-suave">
                    Última: {item.ultimo.produto.marca ? `${item.ultimo.produto.marca} ` : ""}
                    {textoQuantidadeComprada(item.ultimo.produto, item.ultimo.ponto)}
                  </Text>
                  <View className="flex-row items-center gap-2">
                    <Text className="text-sm font-semibold text-texto">
                      {textoPrecoBase(item.ultimo.ponto.precoPorUnidadeBase, item.unidadeBase)}
                    </Text>
                    {item.ultimo.variacao.tipo !== "primeira" ? <SeloVariacao variacao={item.ultimo.variacao} /> : null}
                  </View>
                </View>
              ) : (
                <Text className="mt-1 text-sm text-suave">Sem compra ainda</Text>
              )}
            </Cartao>
          </Pressable>
        ))
      )}
    </RolagemSegura>
  );
}
