import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Botao } from "@/components/botao";
import { Cartao } from "@/components/cartao";
import { Chips } from "@/components/chips";
import { Seletor } from "@/components/seletor";
import { SeletorData } from "@/components/seletor-data";
import type { FiltrosTransacao } from "@/lib/extrato";
import { rotuloConta } from "@/lib/rotulos";
import { useCores } from "@/tema";
import type { Categoria, Conta } from "@/types";

type Props = {
  filtros: FiltrosTransacao;
  onChange: (filtros: FiltrosTransacao) => void;
  onLimpar: () => void;
  categorias: Categoria[];
  contas: Conta[];
};

export function Filtros({ filtros, onChange, onLimpar, categorias, contas }: Props) {
  const cores = useCores();
  const [aberto, setAberto] = useState(false);
  const mudar = (parcial: Partial<FiltrosTransacao>) => onChange({ ...filtros, ...parcial });

  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-2 rounded-2xl border border-borda bg-superficie px-4">
        <Ionicons name="search-outline" size={18} color={cores.suave} />
        <TextInput
          value={filtros.busca}
          onChangeText={(busca) => mudar({ busca })}
          placeholder="Buscar por descrição"
          placeholderTextColor={cores.suave}
          className="flex-1 py-3.5 text-base text-texto"
        />
      </View>
      <View className="flex-row items-center justify-between gap-2">
        <Chips<FiltrosTransacao["tipo"]>
          opcoes={[
            { valor: "todos", texto: "Todas" },
            { valor: "receita", texto: "Receitas" },
            { valor: "despesa", texto: "Despesas" },
          ]}
          valor={filtros.tipo}
          onChange={(tipo) => mudar({ tipo })}
        />
        <Pressable
          onPress={() => setAberto(!aberto)}
          accessibilityLabel="Mais filtros"
          className={`h-10 w-10 items-center justify-center rounded-full border ${aberto ? "border-marca bg-marca-clara" : "border-borda bg-superficie"}`}
        >
          <Ionicons name="options-outline" size={18} color={aberto ? cores.marca : cores.texto} />
        </Pressable>
      </View>
      {aberto ? (
        <Cartao>
          <View className="gap-3">
            <Seletor
              rotulo="Categoria"
              valor={filtros.categoriaId}
              opcoes={[
                { valor: "todas", texto: "Todas categorias" },
                ...categorias.map((c) => ({ valor: c.id, texto: c.nome })),
              ]}
              onChange={(categoriaId) => mudar({ categoriaId })}
            />
            <Seletor
              rotulo="Conta"
              valor={filtros.contaId}
              opcoes={[
                { valor: "todas", texto: "Todas contas" },
                ...contas.map((c) => ({ valor: c.id, texto: rotuloConta(c) })),
              ]}
              onChange={(contaId) => mudar({ contaId })}
            />
            <SeletorData rotulo="De" valor={filtros.dataInicio} onChange={(dataInicio) => mudar({ dataInicio })} />
            <SeletorData rotulo="Até" valor={filtros.dataFim} onChange={(dataFim) => mudar({ dataFim })} />
            <Botao titulo="Limpar filtros" variante="secundario" onPress={onLimpar} />
          </View>
        </Cartao>
      ) : null}
    </View>
  );
}
