import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { ModalFormulario } from "@/components/modal-formulario";
import { formatarData, formatarMoeda } from "@/lib/calculos";
import { doMes, type Periodo } from "@/lib/periodo";
import type { topCategoriasDespesa } from "@/lib/resumo-mensal";
import type { Transacao } from "@/types";

type Gasto = ReturnType<typeof topCategoriasDespesa>[number];
type Props = { itens: Gasto[]; transacoes: Transacao[]; periodo: Periodo };

function porcento(percentual: number): string {
  return percentual > 0 && percentual < 1 ? "menos de 1%" : `${percentual.toFixed(0)}%`;
}

function Ponto({ cor }: { cor: string }) {
  return <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cor }} />;
}

export function TopCategorias({ itens, transacoes, periodo }: Props) {
  const [aberta, setAberta] = useState<Gasto | null>(null);
  const lancamentos = aberta
    ? transacoes.filter((t) => t.tipo === "despesa" && t.categoriaId === aberta.categoriaId && doMes(t.data, periodo))
    : [];

  return (
    <View>
      {itens.length === 0 ? <Text className="py-1 text-[13px] text-suave">Nenhuma despesa no mês</Text> : null}
      {itens.map((c) => (
        <Pressable key={c.categoriaId} onPress={() => setAberta(c)} className="py-2 active:opacity-70">
          <View className="flex-row items-center gap-2">
            <Ponto cor={c.cor} />
            <Text className="flex-1 text-sm text-texto" numberOfLines={1}>
              {c.nome}
            </Text>
            <Text className="text-xs text-suave">
              {formatarMoeda(c.valor)} · <Text className="font-bold">{porcento(c.percentual)}</Text>
            </Text>
          </View>
          <View className="mt-1.5 h-1.5 overflow-hidden rounded bg-elevada">
            <View className="h-full rounded" style={{ width: `${c.percentual}%`, backgroundColor: c.cor }} />
          </View>
        </Pressable>
      ))}
      {aberta ? (
        <ModalFormulario onFechar={() => setAberta(null)}>
          <View className="flex-row items-center gap-2">
            <Ponto cor={aberta.cor} />
            <Text className="text-sm font-bold text-texto">{aberta.nome}</Text>
          </View>
          <Text className="text-[30px] font-bold text-texto">{formatarMoeda(aberta.valor)}</Text>
          <Text className="text-xs text-suave">{porcento(aberta.percentual)} das despesas do mês</Text>
          {lancamentos.map((t) => (
            <View key={t.id} className="flex-row items-center justify-between gap-3">
              <View className="flex-1">
                <Text className="text-sm text-texto" numberOfLines={1}>
                  {t.descricao}
                </Text>
                <Text className="text-xs text-suave">{formatarData(t.data)}</Text>
              </View>
              <Text className="text-sm font-semibold text-despesa">{formatarMoeda(t.valor)}</Text>
            </View>
          ))}
          <Botao titulo="Fechar" onPress={() => setAberta(null)} />
        </ModalFormulario>
      ) : null}
    </View>
  );
}
