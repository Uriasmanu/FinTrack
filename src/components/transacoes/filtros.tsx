import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { Cartao } from "@/components/cartao";
import { Chips } from "@/components/chips";
import { Seletor } from "@/components/seletor";
import { SeletorData } from "@/components/seletor-data";
import type { FiltrosTransacao } from "@/lib/extrato";
import { rotuloConta } from "@/lib/rotulos";
import type { Categoria, Conta } from "@/types";

type Props = {
  filtros: FiltrosTransacao;
  onChange: (filtros: FiltrosTransacao) => void;
  onLimpar: () => void;
  categorias: Categoria[];
  contas: Conta[];
};

export function Filtros({ filtros, onChange, onLimpar, categorias, contas }: Props) {
  const [aberto, setAberto] = useState(false);
  const mudar = (parcial: Partial<FiltrosTransacao>) => onChange({ ...filtros, ...parcial });

  return (
    <Cartao>
      <Pressable onPress={() => setAberto(!aberto)} className="flex-row items-center justify-between">
        <Text className="font-medium text-neutral-900 dark:text-neutral-100">Filtros</Text>
        <Text className="text-neutral-500">{aberto ? "▲" : "▼"}</Text>
      </Pressable>
      {aberto ? (
        <View className="gap-3">
          <Campo rotulo="Buscar por descrição" valor={filtros.busca} onChangeText={(busca) => mudar({ busca })} />
          <Chips<FiltrosTransacao["tipo"]>
            opcoes={[
              { valor: "todos", texto: "Todos" },
              { valor: "receita", texto: "Receitas" },
              { valor: "despesa", texto: "Despesas" },
            ]}
            valor={filtros.tipo}
            onChange={(tipo) => mudar({ tipo })}
          />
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
      ) : null}
    </Cartao>
  );
}
