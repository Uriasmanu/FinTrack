import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Cartao } from "@/components/cartao";
import { confirmar } from "@/components/confirmacao";
import { FolhaAcoes } from "@/components/folha-acoes";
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
  const remover = useFinanceStore((s) => s.removerProdutoMercado);
  const [selecionado, setSelecionado] = useState<ProdutoMercado | null>(null);
  const [renomeando, setRenomeando] = useState<ProdutoMercado | null>(null);
  if (!dados) return null;

  const produtos = [...dados.produtosMercado].sort((a, b) => rotulo(a).localeCompare(rotulo(b), "pt-BR"));
  const compras = (id: string) =>
    dados.comprasMercado.filter((c) => c.itens.some((i) => i.produtoId === id)).length;

  async function aplicarRemover(produto: ProdutoMercado) {
    const ok = await confirmar("Excluir produto", `Remover "${rotulo(produto)}" do catálogo?`, "Excluir");
    if (!ok) return;
    await remover(produto.id);
  }

  const acoes = selecionado
    ? [
        { texto: "Editar", onPress: () => setRenomeando(selecionado) },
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
    </RolagemSegura>
  );
}
