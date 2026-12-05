import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Botao } from "@/components/botao";
import { Cartao } from "@/components/cartao";
import { FolhaAcoes } from "@/components/folha-acoes";
import { FormularioProduto } from "@/components/mercado/formulario-produto";
import { FormularioQuantidadeCostumeira } from "@/components/mercado/formulario-quantidade-costumeira";
import { Cabecalho, Pagina, RolagemSegura } from "@/components/pagina";
import { rotuloDepartamento } from "@/lib/departamentos-mercado";
import { hojeISO } from "@/lib/datas";
import { devePedirReposicao, estoqueEstimado } from "@/lib/mercado-estoque";
import { ultimoItemComprado } from "@/lib/mercado-produtos";
import {
  adicionarProdutoAoRascunho,
  lerRascunho,
  produtoSelecionadoNoRascunho,
  rascunhoVazio,
  removerProdutoDoRascunho,
  type RascunhoCompra,
} from "@/lib/mercado-rascunho";
import { storage } from "@/lib/storage";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { ProdutoMercado } from "@/types";

const PRODUTO_NOVO: ProdutoMercado = { id: "", nome: "" };

function rotulo(p: ProdutoMercado): string {
  return p.marca ? `${p.nome} — ${p.marca}` : p.nome;
}

export default function ListaDeCompras() {
  const router = useRouter();
  const dados = useFinanceStore((s) => s.dados);
  const adicionarAoCatalogo = useFinanceStore((s) => s.adicionarProdutoCatalogoMercado);
  const renomearProduto = useFinanceStore((s) => s.renomearProdutoMercado);
  const definirRepoeRegularmente = useFinanceStore((s) => s.definirRepoeRegularmenteMercado);
  const definirQuantidadeCostumeira = useFinanceStore((s) => s.definirQuantidadeCostumeiraMercado);

  const [rascunho, setRascunho] = useState<RascunhoCompra>(
    () => lerRascunho(storage.lerRascunhoMercado()) ?? rascunhoVazio(hojeISO())
  );
  const [adicionando, setAdicionando] = useState(false);
  const [selecionado, setSelecionado] = useState<ProdutoMercado | null>(null);
  const [editandoProduto, setEditandoProduto] = useState<ProdutoMercado | null>(null);
  const [editandoQuantidade, setEditandoQuantidade] = useState<ProdutoMercado | null>(null);

  useEffect(() => {
    storage.salvarRascunhoMercado(JSON.stringify(rascunho));
  }, [rascunho]);

  const candidatos = useMemo(
    () => (dados ? dados.produtosMercado.filter((p) => p.repoeRegularmente === true) : []),
    [dados]
  );
  const acabando = useMemo(() => {
    if (!dados) return new Set<string>();
    const hoje = hojeISO();
    return new Set(
      candidatos
        .filter((p) => {
          const e = estoqueEstimado(dados.comprasMercado, p.id, hoje);
          return !!e && devePedirReposicao(e);
        })
        .map((p) => p.id)
    );
  }, [dados, candidatos]);

  if (!dados) return null;

  const noCarrinho = candidatos
    .filter((p) => produtoSelecionadoNoRascunho(p, rascunho))
    .sort((a, b) => rotulo(a).localeCompare(rotulo(b), "pt-BR"));
  const paraSelecionar = candidatos
    .filter((p) => !produtoSelecionadoNoRascunho(p, rascunho))
    .sort((a, b) => rotulo(a).localeCompare(rotulo(b), "pt-BR"));

  function selecionar(produto: ProdutoMercado) {
    const ultimo = ultimoItemComprado(produto.id, dados!.comprasMercado);
    setRascunho((r) => adicionarProdutoAoRascunho(r, produto, ultimo));
  }

  function tirarDoCarrinho(produto: ProdutoMercado) {
    setRascunho((r) => removerProdutoDoRascunho(r, produto));
  }

  const temItensNoCarrinho = noCarrinho.length > 0;

  const acoes = selecionado
    ? [
        { texto: "Editar produto", onPress: () => setEditandoProduto(selecionado) },
        { texto: "Quantidade costumeira", onPress: () => setEditandoQuantidade(selecionado) },
        {
          texto: "Tirar da lista",
          perigo: true,
          onPress: () => void definirRepoeRegularmente(selecionado.id, false),
        },
      ]
    : [];

  return (
    <Pagina>
      <Cabecalho titulo="Lista de Compras" onAdicionar={() => setAdicionando(true)} />
      <RolagemSegura className="flex-1" contentContainerClassName="gap-4 p-4">
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-wide text-suave">No carrinho</Text>
          {noCarrinho.length === 0 ? (
            <Text className="text-sm text-suave">Toque um item abaixo para adicionar nessa rodada.</Text>
          ) : (
            noCarrinho.map((p) => (
              <Pressable key={p.id} onPress={() => tirarDoCarrinho(p)} className="active:opacity-80">
                <Cartao>
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="flex-1 text-base font-semibold text-texto">{rotulo(p)}</Text>
                    <Text className="text-xs font-semibold text-marca">No carrinho ✓</Text>
                  </View>
                  <Text className="text-xs text-suave">{rotuloDepartamento(p.departamentoId)}</Text>
                </Cartao>
              </Pressable>
            ))
          )}
        </View>

        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-wide text-suave">Repõe regularmente</Text>
          {paraSelecionar.length === 0 ? (
            <Text className="text-sm text-suave">
              {candidatos.length === 0
                ? "Nada marcado como \"repõe regularmente\" ainda. Toque em + para adicionar."
                : "Tudo que repõe regularmente já está no carrinho dessa rodada."}
            </Text>
          ) : (
            paraSelecionar.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => selecionar(p)}
                onLongPress={() => setSelecionado(p)}
                className="active:opacity-80"
              >
                <Cartao>
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="flex-1 text-base font-semibold text-texto">{rotulo(p)}</Text>
                    {acabando.has(p.id) ? <Text className="text-xs font-bold text-alerta">Provavelmente acabando</Text> : null}
                  </View>
                  <Text className="text-xs text-suave">{rotuloDepartamento(p.departamentoId)}</Text>
                </Cartao>
              </Pressable>
            ))
          )}
        </View>

        <Botao
          titulo="Ir para a compra"
          desabilitado={!temItensNoCarrinho}
          onPress={() => router.push("/mercado/compra" as never)}
        />
      </RolagemSegura>

      <FolhaAcoes visivel={selecionado !== null} acoes={acoes} onFechar={() => setSelecionado(null)} />

      {adicionando ? (
        <FormularioProduto
          titulo="Adicionar à lista"
          inicial={PRODUTO_NOVO}
          onFechar={() => setAdicionando(false)}
          onSalvar={adicionarAoCatalogo}
        />
      ) : null}

      {editandoProduto ? (
        <FormularioProduto
          key={editandoProduto.id}
          inicial={editandoProduto}
          onFechar={() => setEditandoProduto(null)}
          onSalvar={(campos) => renomearProduto(editandoProduto.id, campos.nome, campos.marca, campos.departamentoId)}
        />
      ) : null}

      {editandoQuantidade ? (
        <FormularioQuantidadeCostumeira
          produto={editandoQuantidade}
          onFechar={() => setEditandoQuantidade(null)}
          onSalvar={(quantidade) => definirQuantidadeCostumeira(editandoQuantidade.id, quantidade)}
        />
      ) : null}
    </Pagina>
  );
}
