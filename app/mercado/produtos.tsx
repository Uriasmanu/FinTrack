import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Cartao } from "@/components/cartao";
import { alertar, confirmar } from "@/components/confirmacao";
import { FolhaAcoes } from "@/components/folha-acoes";
import { EscolhaProduto } from "@/components/mercado/escolha-produto";
import { FormularioProduto } from "@/components/mercado/formulario-produto";
import { RolagemSegura } from "@/components/pagina";
import { rotuloDepartamento } from "@/lib/departamentos-mercado";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { ProdutoMercado } from "@/types";

function rotulo(p: ProdutoMercado): string {
  return p.marca ? `${p.nome} — ${p.marca}` : p.nome;
}

export default function GerenciarProdutos() {
  const dados = useFinanceStore((s) => s.dados);
  const renomear = useFinanceStore((s) => s.renomearProdutoMercado);
  const mesclar = useFinanceStore((s) => s.mesclarProdutosMercado);
  const remover = useFinanceStore((s) => s.removerProdutoMercado);
  const [selecionado, setSelecionado] = useState<ProdutoMercado | null>(null);
  const [renomeando, setRenomeando] = useState<ProdutoMercado | null>(null);
  const [mesclando, setMesclando] = useState<ProdutoMercado | null>(null);
  if (!dados) return null;

  const produtos = [...dados.produtosMercado].sort((a, b) => rotulo(a).localeCompare(rotulo(b), "pt-BR"));
  const compras = (id: string) =>
    dados.comprasMercado.filter((c) => c.itens.some((i) => i.produtoId === id)).length;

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
      void alertar("Não foi possível mesclar", "Nada foi alterado.");
    }
  }

  async function aplicarRemover(produto: ProdutoMercado) {
    const ok = await confirmar("Excluir produto", `Remover "${rotulo(produto)}" do catálogo?`, "Excluir");
    if (!ok) return;
    await remover(produto.id);
  }

  const acoes = selecionado
    ? [
        { texto: "Editar", onPress: () => setRenomeando(selecionado) },
        { texto: "Mesclar com outro", onPress: () => setMesclando(selecionado) },
        ...(compras(selecionado.id) === 0
          ? [{ texto: "Excluir", perigo: true, onPress: () => void aplicarRemover(selecionado) }]
          : []),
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
                <Text className="text-sm text-suave">
                  {p.marca ?? "Sem marca"} · {rotuloDepartamento(p.departamentoId)}
                </Text>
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
          onSalvar={(campos) => renomear(renomeando.id, campos.nome, campos.marca, campos.departamentoId)}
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
