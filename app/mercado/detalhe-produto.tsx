import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Botao } from "@/components/botao";
import { Cartao } from "@/components/cartao";
import { confirmar } from "@/components/confirmacao";
import { Interruptor } from "@/components/interruptor";
import { FormularioProduto } from "@/components/mercado/formulario-produto";
import { SeloVariacao } from "@/components/mercado/selo-variacao";
import { RolagemSegura } from "@/components/pagina";
import { formatarData, formatarMoeda } from "@/lib/calculos";
import { rotuloDepartamento } from "@/lib/departamentos-mercado";
import {
  montarCatalogo,
  repoeRegularmenteDoItem,
} from "@/lib/mercado-catalogo";
import {
  ROTULO_ORIGEM_COMPRA,
  textoPrecoBase,
  textoQuantidadeComprada,
  textoVariacao,
} from "@/lib/mercado-formato";
import { unidadeBaseDaDimensao } from "@/lib/mercado-precos";
import { useFinanceStore } from "@/stores/useFinanceStore";

export default function DetalheProdutoCatalogo() {
  const { chave } = useLocalSearchParams<{ chave: string }>();
  const router = useRouter();
  const dados = useFinanceStore((s) => s.dados);
  const renomearItem = useFinanceStore((s) => s.renomearItemCatalogoMercado);
  const remover = useFinanceStore((s) => s.removerProdutoMercado);
  const definirRepoe = useFinanceStore(
    (s) => s.definirRepoeRegularmenteMercado,
  );
  const [editando, setEditando] = useState(false);
  const { bottom } = useSafeAreaInsets();

  const item = useMemo(
    () =>
      dados
        ? montarCatalogo(dados.produtosMercado, dados.comprasMercado).find(
            (i) => i.chave === chave,
          )
        : undefined,
    [dados, chave],
  );

  if (!dados) return null;
  if (!item)
    return (
      <Text className="p-4 text-center text-suave">
        Produto não encontrado.
      </Text>
    );

  const { ultimo, unidadeBase } = item;
  const marcasDistintas = new Set(item.produtos.map((p) => p.marca ?? "")).size;

  async function alternarRepoe(ativo: boolean) {
    if (!ativo) {
      for (const p of item!.produtos)
        if (p.repoeRegularmente) await definirRepoe(p.id, false);
      return;
    }
    await definirRepoe((ultimo?.produto ?? item!.produtos[0]).id, true);
  }

  async function excluir() {
    const ok = await confirmar(
      "Excluir produto",
      `Remover "${item!.nome}" do catálogo?`,
      "Excluir",
    );
    if (!ok) return;
    for (const p of item!.produtos) await remover(p.id);
    router.back();
  }

  return (
    <View className="flex-1 bg-fundo">
      <RolagemSegura comRodape className="flex-1" contentContainerClassName="gap-3 p-4">
        <Cartao>
          <Text className="text-2xl font-bold tracking-tight text-texto">
            {item.nome}
          </Text>
          <Text className="text-sm text-suave">
            {rotuloDepartamento(item.departamentoId)} · {marcasDistintas}{" "}
            {marcasDistintas === 1 ? "marca" : "marcas"}
          </Text>
          {ultimo && unidadeBase ? (
            <>
              <View className="flex-row items-center justify-between">
                <Text className="text-3xl font-bold text-texto">
                  {textoPrecoBase(
                    ultimo.ponto.precoPorUnidadeBase,
                    unidadeBase,
                  )}
                </Text>
                <SeloVariacao variacao={ultimo.variacao} />
              </View>
              {ultimo.variacao.tipo !== "primeira" ? (
                <Text className="text-xs text-suave">
                  anterior{" "}
                  {textoPrecoBase(ultimo.variacao.anterior, unidadeBase)} em{" "}
                  {formatarData(ultimo.variacao.dataAnterior)}
                </Text>
              ) : null}
            </>
          ) : (
            <Text className="text-sm text-suave">Sem compra ainda</Text>
          )}
        </Cartao>

        <Interruptor
          rotulo="Repõe regularmente"
          valor={repoeRegularmenteDoItem(item)}
          onChange={(a) => void alternarRepoe(a)}
        />

        {item.maisBarata && unidadeBase ? (
          <Cartao>
            <Text className="text-xs text-suave">Mais barata</Text>
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-semibold text-texto">
                {item.maisBarata.marca ?? "Sem marca"}
              </Text>
              <Text className="text-base font-bold text-receita">
                {textoPrecoBase(
                  item.historico
                    .filter((h) => h.produto.id === item.maisBarata!.id)
                    .at(-1)!.ponto.precoPorUnidadeBase,
                  unidadeBase,
                )}
              </Text>
            </View>
          </Cartao>
        ) : null}

        {item.historico.length > 0 ? (
          <>
            <Text className="pt-1 text-xs font-semibold uppercase tracking-wide text-suave">
              Linha do tempo
            </Text>
            {[...item.historico.keys()].reverse().map((i) => {
              const { ponto, produto, variacao } = item.historico[i];
              return (
                <View
                  key={`${ponto.compraId}-${produto.id}-${ponto.dimensao}`}
                  className="flex-row gap-3"
                >
                  <View className="items-center">
                    <View className="h-3 w-3 rounded-full bg-marca" />
                    <View className="w-0.5 flex-1 bg-borda" />
                  </View>
                  <View className="mb-3 flex-1">
                    <Cartao>
                      <View className="flex-row items-center justify-between">
                        <Text className="text-base font-semibold text-texto">
                          {formatarData(ponto.data)}
                        </Text>
                        <Text className="text-xs text-suave">
                          {variacao.tipo === "primeira"
                            ? "primeira compra"
                            : textoVariacao(variacao)}
                        </Text>
                      </View>
                      <Text className="text-sm text-suave">
                        <Text className="font-semibold text-texto">
                          {produto.marca ?? "Sem marca"}
                        </Text>{" "}
                        · {ROTULO_ORIGEM_COMPRA[ponto.origem]} ·{" "}
                        {textoQuantidadeComprada(produto, ponto)} ·{" "}
                        {formatarMoeda(ponto.valorPago)}
                      </Text>
                      <Text className="text-base font-bold text-texto">
                        {textoPrecoBase(
                          ponto.precoPorUnidadeBase,
                          unidadeBaseDaDimensao(ponto.dimensao),
                        )}
                      </Text>
                    </Cartao>
                  </View>
                </View>
              );
            })}
          </>
        ) : null}

        {editando ? (
          <FormularioProduto
            key={item.chave}
            semMarca
            inicial={{
              id: item.chave,
              nome: item.nome,
              departamentoId: item.departamentoId,
            }}
            onFechar={() => setEditando(false)}
            onSalvar={(campos) =>
              renomearItem(
                item.produtos.map((p) => p.id),
                campos.nome,
                campos.departamentoId,
              )
            }
          />
        ) : null}
      </RolagemSegura>
      <View
        className="gap-2 border-t border-borda bg-fundo px-4 pt-3"
        style={{ paddingBottom: bottom + 12 }}
      >
        <Botao
          titulo="Editar"
          variante="secundario"
          onPress={() => setEditando(true)}
        />
        {item.totalCompras === 0 ? (
          <Botao
            titulo="Excluir"
            variante="perigo"
            onPress={() => void excluir()}
          />
        ) : null}
      </View>
    </View>
  );
}
