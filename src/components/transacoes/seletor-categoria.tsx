import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Campo } from "@/components/campo";
import { BolinhaCategoria } from "@/components/icone-categoria";
import { ModalFormulario } from "@/components/modal-formulario";
import { filtrarCategoriasPorNome } from "@/lib/busca-categoria";
import { useCores } from "@/tema";
import type { Categoria } from "@/types";

type Props = {
  categorias: Categoria[];
  valor: string;
  onChange: (id: string) => void;
  erro?: string;
};

export function SeletorCategoria({ categorias, valor, onChange, erro }: Props) {
  const cores = useCores();
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const atual = categorias.find((c) => c.id === valor);

  function fechar() {
    setAberto(false);
    setBusca("");
  }

  return (
    <View className="gap-1.5">
      <Text className="text-xs font-semibold uppercase tracking-wide text-suave">Categoria</Text>
      <Pressable
        onPress={() => setAberto(true)}
        className="flex-row items-center gap-3 rounded-2xl border border-borda bg-superficie px-4 py-3 active:opacity-80"
      >
        {atual ? <BolinhaCategoria cor={atual.cor} icone={atual.icone} tamanho={32} /> : null}
        <Text className="flex-1 text-base text-texto" numberOfLines={1}>
          {atual?.nome ?? "Selecione"}
        </Text>
        <Ionicons name="chevron-forward" size={18} color={cores.suave} />
      </Pressable>
      {erro ? <Text className="text-xs text-despesa">{erro}</Text> : null}
      {aberto ? (
        <ModalFormulario onFechar={fechar}>
          <View className="flex-row items-center gap-3">
            <Pressable
              onPress={fechar}
              accessibilityLabel="Voltar"
              className="h-9 w-9 items-center justify-center rounded-full border border-borda bg-superficie active:opacity-80"
            >
              <Ionicons name="arrow-back" size={18} color={cores.texto} />
            </Pressable>
            <Text className="text-xl font-bold text-texto">Categoria</Text>
          </View>
          <Campo rotulo="Buscar" valor={busca} onChangeText={setBusca} placeholder="Buscar categoria..." />
          <View>
            {filtrarCategoriasPorNome(categorias, busca).map((c) => (
              <Pressable
                key={c.id}
                onPress={() => {
                  onChange(c.id);
                  fechar();
                }}
                className="flex-row items-center gap-3 border-b border-borda py-3 active:opacity-70"
              >
                <BolinhaCategoria cor={c.cor} icone={c.icone} tamanho={36} />
                <Text className={`flex-1 text-base ${c.id === valor ? "font-bold text-texto" : "text-texto"}`}>{c.nome}</Text>
                <View
                  className={`h-[18px] w-[18px] rounded-full border-2 ${c.id === valor ? "border-marca bg-marca" : "border-borda"}`}
                />
              </Pressable>
            ))}
            {filtrarCategoriasPorNome(categorias, busca).length === 0 ? (
              <Text className="py-4 text-sm text-suave">Nenhuma categoria encontrada.</Text>
            ) : null}
          </View>
        </ModalFormulario>
      ) : null}
    </View>
  );
}
