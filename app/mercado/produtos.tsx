import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Cartao } from "@/components/cartao";
import { confirmar } from "@/components/confirmacao";
import { FolhaAcoes } from "@/components/folha-acoes";
import { EscolhaProduto } from "@/components/mercado/escolha-produto";
import { FormularioProduto } from "@/components/mercado/formulario-produto";
import { RolagemSegura } from "@/components/pagina";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { ProdutoMercado } from "@/types";

function rotulo(p: ProdutoMercado): string {
  return p.marca ? `${p.nome} — ${p.marca}` : p.nome;
}

export default function GerenciarProdutos() {
  const dados = useFinanceStore((s) => s.dados);
  const renomear = useFinanceStore((s) => s.renomearProdutoMercado);
  const mesclar = useFinanceStore((s) => s.mesclarProdutosMercado);
  const [selecionado, setSelecionado] = useState<ProdutoMercado | null>(null);
  const [renomeando, setRenomeando] = useState<ProdutoMercado | null>(null);
  const [mesclando, setMesclando] = useState<ProdutoMercado | null>(null);
  if (!dados) return null;

  const produtos = [...dados.produtosMercado].sort((a, b) => rotulo(a).localeCompare(rotulo(b), "pt-BR"));
  const compras = (id: string) =>
    dados.comprasMercado.filter((c) => c.itens.some((i) => i.produtoId === id)).length;

  async function aplicarRenomear(produto: ProdutoMercado, campos: { nome: string; marca?: string }) {
    const resultado = await renomear(produto.id, campos.nome, campos.marca);
    if (resultado === "ok") return;
    Alert.alert(
      "Produto já existe",
      `${rotulo({ ...produto, ...campos })} já está cadastrado. Use "Mesclar com outro" para juntar os históricos.`
    );
  }

  async function aplicarMesclar(manter: ProdutoMercado, absorverId: string) {
    const absorver = dados!.produtosMercado.find((p) => p.id === absorverId);
    if (!absorver) return;
    const ok = await confirmar(
      "Mesclar produtos",
      `Todo o histórico de "${rotulo(absorver)}" passa para "${rotulo(manter)}". Esta ação não pode ser desfeita.`,
      "Mesclar"
    );
    if (!ok) return;
    try {
      await mesclar(manter.id, absorver.id);
    } catch {
      Alert.alert("Não foi possível mesclar", "Nada foi alterado.");
    }
  }

  const acoes = selecionado
    ? [
        { texto: "Renomear", onPress: () => setRenomeando(selecionado) },
        { texto: "Mesclar com outro", onPress: () => setMesclando(selecionado) },
      ]
    : [];

  return (
    <RolagemSegura className="flex-1 bg-fundo" contentContainerClassName="gap-3 p-4">
      {produtos.length === 0 ? (
        <Text className="py-6 text-center text-suave">Nenhum produto ainda.</Text>
      ) : (
        produtos.map((p) => (
          <Pressable key={p.id} onPress={() => setSelecionado(p)} className="active:opacity-80">
            <Cartao>
              <Text className="text-base font-semibold text-texto">{p.nome}</Text>
              <View className="flex-row justify-between">
                <Text className="text-sm text-suave">{p.marca ?? "Sem marca"}</Text>
                <Text className="text-sm text-suave">{compras(p.id)} compra(s)</Text>
              </View>
            </Cartao>
          </Pressable>
        ))
      )}
      <FolhaAcoes visivel={selecionado !== null} acoes={acoes} onFechar={() => setSelecionado(null)} />
      {renomeando ? (
        <FormularioProduto
          key={renomeando.id}
          inicial={renomeando}
          onFechar={() => setRenomeando(null)}
          onSalvar={(campos) => aplicarRenomear(renomeando, campos)}
        />
      ) : null}
      <EscolhaProduto
        visivel={mesclando !== null}
        titulo={mesclando ? `Juntar "${rotulo(mesclando)}" com` : ""}
        opcoes={produtos.filter((p) => p.id !== mesclando?.id).map((p) => ({ valor: p.id, texto: rotulo(p) }))}
        onFechar={() => setMesclando(null)}
        onEscolher={(absorverId) => {
          const manter = mesclando;
          setMesclando(null);
          if (manter) void aplicarMesclar(manter, absorverId);
        }}
      />
    </RolagemSegura>
  );
}
