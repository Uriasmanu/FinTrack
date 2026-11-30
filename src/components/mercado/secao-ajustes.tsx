import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Campo } from "@/components/campo";
import type { AjusteRascunho } from "@/lib/mercado-rascunho";

type ListaProps = {
  titulo: string;
  itens: AjusteRascunho[];
  onChange: (itens: AjusteRascunho[]) => void;
};

function Lista({ titulo, itens, onChange }: ListaProps) {
  function alterar(i: number, parcial: Partial<AjusteRascunho>) {
    onChange(itens.map((a, n) => (n === i ? { ...a, ...parcial } : a)));
  }
  return (
    <View className="gap-2">
      <Text className="text-xs font-semibold uppercase tracking-wide text-suave">{titulo}</Text>
      {itens.map((a, i) => (
        <View key={i} className="flex-row items-end gap-2">
          <View className="flex-1">
            <Campo rotulo="Descrição" valor={a.descricao} onChangeText={(descricao) => alterar(i, { descricao })} />
          </View>
          <View className="w-28">
            <Campo rotulo="Valor" valor={a.valor} onChangeText={(valor) => alterar(i, { valor })} teclado="decimal-pad" />
          </View>
          <Pressable onPress={() => onChange(itens.filter((_, n) => n !== i))} className="pb-4 active:opacity-70">
            <Text className="text-despesa">✕</Text>
          </Pressable>
        </View>
      ))}
      <Pressable onPress={() => onChange([...itens, { descricao: "", valor: "" }])} className="active:opacity-70">
        <Text className="text-sm font-semibold text-marca">+ Adicionar</Text>
      </Pressable>
    </View>
  );
}

type Props = {
  taxas: AjusteRascunho[];
  descontos: AjusteRascunho[];
  onTaxas: (itens: AjusteRascunho[]) => void;
  onDescontos: (itens: AjusteRascunho[]) => void;
};

export function SecaoAjustes({ taxas, descontos, onTaxas, onDescontos }: Props) {
  const [aberta, setAberta] = useState(taxas.length > 0 || descontos.length > 0);
  return (
    <View className="gap-3">
      <Pressable onPress={() => setAberta(!aberta)} className="active:opacity-70">
        <Text className="text-sm font-semibold text-marca">{aberta ? "Ocultar taxas e descontos" : "Taxas e descontos"}</Text>
      </Pressable>
      {aberta ? (
        <>
          <Lista titulo="Taxas (entrega, serviço)" itens={taxas} onChange={onTaxas} />
          <Lista titulo="Descontos (cupom)" itens={descontos} onChange={onDescontos} />
        </>
      ) : null}
    </View>
  );
}
