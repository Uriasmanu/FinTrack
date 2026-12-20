import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Cartao } from "@/components/cartao";
import { alertar, confirmar } from "@/components/confirmacao";
import { FolhaAcoes } from "@/components/folha-acoes";
import { RolagemSegura } from "@/components/pagina";
import { formatarData, formatarMoeda } from "@/lib/calculos";
import { ROTULO_ORIGEM_COMPRA } from "@/lib/mercado-formato";
import { calcularTotalCompra } from "@/lib/mercado-precos";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { CompraMercado } from "@/types";

export default function HistoricoCompras() {
  const router = useRouter();
  const dados = useFinanceStore((s) => s.dados);
  const excluirCompra = useFinanceStore((s) => s.excluirCompraMercado);
  const [selecionada, setSelecionada] = useState<CompraMercado | null>(null);
  if (!dados) return null;

  const compras = [...dados.comprasMercado].sort(
    (a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm)
  );

  async function excluir(compra: CompraMercado) {
    const ligada = dados!.transacoes.some((t) => t.compraMercadoId === compra.id);
    const aviso = ligada
      ? "A despesa gerada por esta compra também será excluída. Esta ação não pode ser desfeita."
      : "Esta ação não pode ser desfeita.";
    if (!(await confirmar("Excluir compra", aviso, "Excluir"))) return;
    try {
      await excluirCompra(compra.id);
    } catch {
      void alertar("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  const acoes = selecionada
    ? [
        { texto: "Editar", onPress: () => router.push({ pathname: "/mercado/compra", params: { id: selecionada.id } } as never) },
        { texto: "Excluir", perigo: true, onPress: () => void excluir(selecionada) },
      ]
    : [];

  return (
    <RolagemSegura className="flex-1 bg-fundo" contentContainerClassName="gap-3 p-4">
      {compras.length === 0 ? (
        <Text className="py-6 text-center text-suave">Nenhuma compra registrada.</Text>
      ) : (
        compras.map((c) => (
          <Pressable key={c.id} onPress={() => setSelecionada(c)} className="active:opacity-80">
            <Cartao>
              <View className="flex-row items-center justify-between">
                <Text className="text-base font-semibold text-texto">{formatarData(c.data)}</Text>
                <Text className="text-base font-bold text-texto">{formatarMoeda(calcularTotalCompra(c))}</Text>
              </View>
              <Text className="text-xs text-suave">
                {ROTULO_ORIGEM_COMPRA[c.origem]} · {c.itens.length} {c.itens.length === 1 ? "item" : "itens"}
              </Text>
            </Cartao>
          </Pressable>
        ))
      )}
      <FolhaAcoes visivel={selecionada !== null} acoes={acoes} onFechar={() => setSelecionada(null)} />
    </RolagemSegura>
  );
}
