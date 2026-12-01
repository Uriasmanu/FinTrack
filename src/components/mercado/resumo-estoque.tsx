import { Text, View } from "react-native";
import { hojeISO } from "@/lib/datas";
import { ciclosDoProduto, devePedirReposicao, estoqueEstimado, sugerirQuantidade } from "@/lib/mercado-estoque";
import type { CompraMercado } from "@/types";

function numero(n: number): string {
  return String(Math.round(n * 10) / 10).replace(".", ",");
}

/** Último ciclo, estimativa do que resta e sugestão de quantidade para o próximo. */
export function ResumoEstoque({ produtoId, compras }: { produtoId: string; compras: CompraMercado[] }) {
  const ciclo = ciclosDoProduto(compras, produtoId).at(-1);
  const estimado = estoqueEstimado(compras, produtoId, hojeISO());
  if (!ciclo || !estimado) {
    return <Text className="text-xs text-suave">Compre de novo para ver quanto tempo dura.</Text>;
  }
  const sugestao = sugerirQuantidade(ciclo, Math.floor(estimado.estoqueAtual));

  return (
    <View className="gap-0.5 pt-2">
      <Text className="text-xs font-semibold uppercase tracking-wide text-suave">Estoque</Text>
      <Text className="text-sm text-texto">
        Comprou {numero(ciclo.comprado)}, durou {ciclo.dias} {ciclo.dias === 1 ? "dia" : "dias"}, sobraram{" "}
        {numero(ciclo.sobraFinal)}
      </Text>
      <Text className="text-sm text-suave">
        Em casa agora: ~{numero(estimado.estoqueAtual)} (≈ {Math.round(estimado.diasRestantes)} dias)
      </Text>
      <Text className="text-sm text-suave">Sugestão para o próximo ciclo: comprar {sugestao}</Text>
      {devePedirReposicao(estimado) ? <Text className="text-sm font-bold text-alerta">Está acabando: hora de repor.</Text> : null}
    </View>
  );
}
