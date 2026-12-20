import { Pressable, Text, View } from "react-native";
import { Cartao } from "@/components/cartao";
import { SeloVariacao } from "@/components/mercado/selo-variacao";
import { formatarMoeda } from "@/lib/calculos";
import { textoPrecoBase } from "@/lib/mercado-formato";
import type { ResumoLinha } from "@/lib/mercado-linha";
import type { LinhaRascunho } from "@/lib/mercado-rascunho";

type Props = { linha: LinhaRascunho; resumo: ResumoLinha; onPress: () => void };

function textoEmbalagem(linha: LinhaRascunho, porPeso: boolean): string {
  const tamanho = linha.embalagemValor.trim();
  if (!tamanho) return "Sem embalagem";
  if (porPeso) return `${tamanho} ${linha.unidade} · por peso`;
  const quantidade = linha.quantidade.trim();
  return quantidade && quantidade !== "1"
    ? `${quantidade} × ${tamanho} ${linha.unidade}`
    : `${tamanho} ${linha.unidade}`;
}

export function CartaoItemCompra({ linha, resumo, onPress }: Props) {
  const nome = linha.nome.trim();
  const titulo = nome
    ? linha.marca.trim()
      ? `${nome} — ${linha.marca.trim()}`
      : nome
    : "Novo item";
  return (
    <Pressable onPress={onPress} className="active:opacity-80">
      <Cartao>
        <View className="flex-row items-center justify-between gap-2">
          <Text className="flex-1 text-base font-semibold text-texto">
            {titulo}
          </Text>
          {resumo.subtotal !== null ? (
            <Text className="text-base font-bold text-texto">
              {formatarMoeda(resumo.subtotal)}
            </Text>
          ) : (
            <Text className="text-xs font-bold text-alerta">sem preço</Text>
          )}
          <Text className="text-lg text-suave">›</Text>
        </View>
        <Text className="text-sm text-suave">
          {textoEmbalagem(linha, resumo.porPeso)}
        </Text>
        {resumo.precoBase !== null ? (
          <View className="flex-row items-center gap-2">
            <Text className="text-sm text-suave">
              {textoPrecoBase(resumo.precoBase, resumo.unidadeBase)}
            </Text>
            {resumo.variacao && resumo.variacao.tipo !== "primeira" ? (
              <SeloVariacao variacao={resumo.variacao} />
            ) : null}
          </View>
        ) : null}
      </Cartao>
    </Pressable>
  );
}
