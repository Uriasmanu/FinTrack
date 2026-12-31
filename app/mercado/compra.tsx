import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Botao } from "@/components/botao";
import { Cartao } from "@/components/cartao";
import { Campo } from "@/components/campo";
import { Chips } from "@/components/chips";
import { alertar } from "@/components/confirmacao";
import { CamposDespesa } from "@/components/mercado/campos-despesa";
import { CartaoItemCompra } from "@/components/mercado/cartao-item-compra";
import { LinhaCompra } from "@/components/mercado/linha-compra";
import { SecaoAjustes } from "@/components/mercado/secao-ajustes";
import { ModalFormulario } from "@/components/modal-formulario";
import { RolagemSegura } from "@/components/pagina";
import { SeletorData } from "@/components/seletor-data";
import { formatarMoeda } from "@/lib/calculos";
import { hojeISO } from "@/lib/datas";
import { compraParaEntrada } from "@/lib/mercado-compras";
import { opcoesPadraoDespesa } from "@/lib/mercado-despesa";
import { ROTULO_ORIGEM_COMPRA } from "@/lib/mercado-formato";
import { resumirLinha } from "@/lib/mercado-linha";
import { rotuloConta } from "@/lib/rotulos";
import {
  converterRascunho,
  lerRascunho,
  linhaEmBranco,
  linhaRascunhoVazia,
  rascunhoDeCompra,
  rascunhoVazio,
  totalDoRascunho,
  type RascunhoCompra,
} from "@/lib/mercado-rascunho";
import { storage } from "@/lib/storage";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { OrigemCompra } from "@/types";

const ORIGENS = (Object.keys(ROTULO_ORIGEM_COMPRA) as OrigemCompra[]).map(
  (valor) => ({
    valor,
    texto: ROTULO_ORIGEM_COMPRA[valor],
  }),
);

export default function TelaCompra() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const dados = useFinanceStore((s) => s.dados);
  const salvarCompra = useFinanceStore((s) => s.salvarCompraMercado);
  const atualizarCompra = useFinanceStore((s) => s.atualizarCompraMercado);

  const edicao = id
    ? dados?.comprasMercado.find((c) => c.id === id)
    : undefined;
  const [rascunho, setRascunho] = useState<RascunhoCompra>(() => {
    if (edicao && dados)
      return rascunhoDeCompra(compraParaEntrada(edicao, dados.produtosMercado));
    const salvo = lerRascunho(storage.lerRascunhoMercado());
    return salvo ?? rascunhoVazio(hojeISO());
  });
  const [salvando, setSalvando] = useState(false);
  const [linhaSugerindo, setLinhaSugerindo] = useState<number | null>(null);
  const [itemAberto, setItemAberto] = useState<number | null>(null);
  const [editandoDespesa, setEditandoDespesa] = useState(false);
  const { bottom } = useSafeAreaInsets();
  const [opcoesDespesa, setOpcoesDespesa] = useState(() =>
    dados ? opcoesPadraoDespesa(dados) : null,
  );

  useEffect(() => {
    if (!id) storage.salvarRascunhoMercado(JSON.stringify(rascunho));
  }, [id, rascunho]);

  const { total, completo } = useMemo(
    () => totalDoRascunho(rascunho),
    [rascunho],
  );

  if (!dados) return null;
  if (id && !edicao)
    return <Text className="p-4 text-suave">Compra não encontrada.</Text>;

  function atualizar(parcial: Partial<RascunhoCompra>) {
    setRascunho((r) => ({ ...r, ...parcial }));
  }

  async function salvar() {
    const { entrada, erros } = converterRascunho(rascunho);
    if (!entrada) {
      void alertar("Confira os dados", erros.join("\n"));
      return;
    }
    if (!id && (!opcoesDespesa?.contaId || !opcoesDespesa.categoriaId)) {
      void alertar(
        "Confira os dados",
        "Escolha a conta e a categoria da despesa.",
      );
      return;
    }
    setSalvando(true);
    try {
      if (id) await atualizarCompra(id, entrada);
      else {
        await salvarCompra(entrada, opcoesDespesa ?? undefined);
        storage.limparRascunhoMercado();
      }
      router.back();
    } catch {
      void alertar("Não foi possível salvar", "A compra não foi salva.");
    } finally {
      setSalvando(false);
    }
  }

  const comprasAnteriores = dados.comprasMercado.filter((c) => c.id !== id);
  const linhaAberta =
    itemAberto !== null ? rascunho.linhas[itemAberto] : undefined;

  function fecharItem() {
    setLinhaSugerindo(null);
    if (
      itemAberto !== null &&
      linhaAberta &&
      linhaEmBranco(linhaAberta) &&
      rascunho.linhas.length > 1
    ) {
      atualizar({ linhas: rascunho.linhas.filter((_, n) => n !== itemAberto) });
    }
    setItemAberto(null);
  }

  function removerItem() {
    if (itemAberto === null) return;
    const restantes = rascunho.linhas.filter((_, n) => n !== itemAberto);
    atualizar({
      linhas: restantes.length > 0 ? restantes : [linhaRascunhoVazia()],
    });
    setLinhaSugerindo(null);
    setItemAberto(null);
  }

  function adicionarItem() {
    atualizar({ linhas: [...rascunho.linhas, linhaRascunhoVazia()] });
    setItemAberto(rascunho.linhas.length);
  }

  const conta = opcoesDespesa
    ? dados.contas.find((c) => c.id === opcoesDespesa.contaId)
    : undefined;
  const cartaoDespesa = opcoesDespesa?.cartaoId
    ? dados.cartoes.find((c) => c.id === opcoesDespesa.cartaoId)
    : undefined;
  const categoriaDespesa = opcoesDespesa
    ? dados.categorias.find((c) => c.id === opcoesDespesa.categoriaId)
    : undefined;

  return (
    <View className="flex-1 bg-fundo">
      <RolagemSegura comRodape className="flex-1" contentContainerClassName="gap-4 p-4">
        <SeletorData
          rotulo="Data"
          valor={rascunho.data}
          onChange={(data) => atualizar({ data })}
        />
        <View className="gap-1.5">
          <Text className="text-xs font-semibold uppercase tracking-wide text-suave">
            Origem
          </Text>
          <Chips<OrigemCompra>
            opcoes={ORIGENS}
            valor={rascunho.origem}
            onChange={(origem) => atualizar({ origem })}
          />
        </View>

        <Text className="text-xs font-semibold uppercase tracking-wide text-suave">
          Itens ({rascunho.linhas.length})
        </Text>
        {rascunho.linhas.map((linha, i) => (
          <CartaoItemCompra
            key={i}
            linha={linha}
            resumo={resumirLinha(
              linha,
              dados.produtosMercado,
              comprasAnteriores,
              rascunho.origem,
            )}
            onPress={() => setItemAberto(i)}
          />
        ))}
        <Botao
          titulo="Adicionar item"
          variante="secundario"
          onPress={adicionarItem}
        />

        <SecaoAjustes
          taxas={rascunho.taxas}
          descontos={rascunho.descontos}
          onTaxas={(taxas) => atualizar({ taxas })}
          onDescontos={(descontos) => atualizar({ descontos })}
        />
        <Campo
          rotulo="Observações"
          valor={rascunho.observacoes}
          onChangeText={(observacoes) => atualizar({ observacoes })}
        />
        {!id && opcoesDespesa ? (
          editandoDespesa ? (
            <CamposDespesa opcoes={opcoesDespesa} onChange={setOpcoesDespesa} />
          ) : (
            <Pressable
              onPress={() => setEditandoDespesa(true)}
              className="active:opacity-80"
            >
              <Cartao>
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-1">
                    <Text className="text-base font-semibold text-texto">
                      Despesa gerada
                    </Text>
                    <Text className="text-sm text-suave">
                      {[
                        cartaoDespesa
                          ? `Cartão · ${cartaoDespesa.nome}`
                          : conta
                            ? rotuloConta(conta)
                            : "Sem conta",
                        categoriaDespesa?.nome ?? "Sem categoria",
                        opcoesDespesa.confirmada ? "efetivada" : "pendente",
                      ].join(" · ")}
                    </Text>
                  </View>
                  <Text className="text-sm font-semibold text-marca">
                    Alterar
                  </Text>
                </View>
              </Cartao>
            </Pressable>
          )
        ) : null}
      </RolagemSegura>

      <View
        className="gap-2 border-t border-borda bg-fundo px-4 pt-3"
        style={{ paddingBottom: bottom + 12 }}
      >
        <View className="flex-row items-center justify-between">
          <Text className="text-base text-suave">
            {completo ? "Total" : "Total parcial"}
          </Text>
          <Text className="text-2xl font-bold text-texto">
            {formatarMoeda(total)}
          </Text>
        </View>
        <Botao
          titulo={salvando ? "Salvando..." : "Salvar"}
          desabilitado={salvando}
          onPress={() => void salvar()}
        />
      </View>

      {linhaAberta && itemAberto !== null ? (
        <ModalFormulario
          onFechar={fecharItem}
          rodape={
            <>
              <Botao titulo="Concluir item" onPress={fecharItem} />
              <Botao
                titulo="Remover item"
                variante="secundario"
                onPress={removerItem}
              />
            </>
          }
        >
          <Text className="text-2xl font-bold tracking-tight text-texto">
            {linhaAberta.nome.trim() || "Novo item"}
          </Text>
          <LinhaCompra
            linha={linhaAberta}
            produtos={dados.produtosMercado}
            compras={comprasAnteriores}
            origem={rascunho.origem}
            sugerindo={linhaSugerindo === itemAberto}
            onSugerir={(ativo) => setLinhaSugerindo(ativo ? itemAberto : null)}
            onChange={(nova) =>
              atualizar({
                linhas: rascunho.linhas.map((l, n) =>
                  n === itemAberto ? nova : l,
                ),
              })
            }
          />
        </ModalFormulario>
      ) : null}
    </View>
  );
}
