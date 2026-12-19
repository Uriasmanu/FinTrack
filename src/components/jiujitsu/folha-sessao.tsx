import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Botao } from "@/components/botao";
import { ChipsMulti } from "@/components/chips-multi";
import { ModalFormulario } from "@/components/modal-formulario";
import { GRUPOS_MUSCULARES, ROTULOS_GRUPO, type GrupoMuscular } from "@/lib/corpo";
import { ROTULOS_TIPO_TECNICA, TIPOS_TECNICA, tecnicasDoTipo } from "@/lib/jiujitsu";
import { useCores } from "@/tema";
import type { Tecnica } from "@/types";

type Props = {
  tecnicas: Tecnica[];
  selecionadasHoje: string[];
  gruposMuscularesHoje: GrupoMuscular[];
  onFechar: () => void;
  onSalvar: (tecnicaIds: string[], gruposMusculares: GrupoMuscular[]) => Promise<void>;
};

export function FolhaSessao({ tecnicas, selecionadasHoje, gruposMuscularesHoje, onFechar, onSalvar }: Props) {
  const [selecionadas, setSelecionadas] = useState<string[]>(selecionadasHoje);
  const [gruposMusculares, setGruposMusculares] = useState<GrupoMuscular[]>(gruposMuscularesHoje);
  const [salvando, setSalvando] = useState(false);
  const cores = useCores();

  function alternar(id: string) {
    setSelecionadas((atual) => (atual.includes(id) ? atual.filter((a) => a !== id) : [...atual, id]));
  }

  async function salvar() {
    setSalvando(true);
    try {
      await onSalvar(selecionadas, selecionadas.length ? gruposMusculares : []);
      onFechar();
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <View className="flex-row items-center justify-between">
        <Text className="text-2xl font-bold tracking-tight text-texto">Treino de hoje</Text>
        {selecionadas.length > 0 ? (
          <View className="rounded-full bg-marca-clara px-3 py-1">
            <Text className="text-xs font-semibold text-marca">{selecionadas.length} marcada{selecionadas.length > 1 ? "s" : ""}</Text>
          </View>
        ) : null}
      </View>
      <Text className="text-xs text-suave">Marque as técnicas que você treinou ou rolou hoje.</Text>

      {TIPOS_TECNICA.map((tipo) => {
        const doTipo = tecnicasDoTipo(tecnicas, tipo);
        if (doTipo.length === 0) return null;
        return (
          <View key={tipo} className="gap-1">
            <Text className="text-xs font-semibold uppercase tracking-wide text-suave">{ROTULOS_TIPO_TECNICA[tipo]}</Text>
            <View className="rounded-2xl border border-borda bg-superficie px-4">
              {doTipo.map((t, i) => {
                const marcado = selecionadas.includes(t.id);
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => alternar(t.id)}
                    className={`flex-row items-center gap-3 py-3 active:opacity-70 ${i > 0 ? "border-t border-borda" : ""}`}
                  >
                    <Ionicons name={marcado ? "checkbox" : "square-outline"} size={22} color={marcado ? cores.marca : cores.suave} />
                    <Text className="flex-1 text-base text-texto">{t.nome}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
      {tecnicas.length === 0 ? (
        <View className="items-center gap-2 rounded-2xl border border-dashed border-borda p-6">
          <Ionicons name="add-circle-outline" size={28} color={cores.suave} />
          <Text className="text-center text-sm text-suave">
            Nenhuma técnica cadastrada ainda. Cadastre uma em "Geral" — ao criar, dá pra escolher de uma lista de técnicas comuns do BJJ.
          </Text>
        </View>
      ) : null}

      {selecionadas.length > 0 ? (
        <View className="gap-2">
          <Text className="text-sm font-semibold text-suave">Grupos musculares que você sentiu afetados hoje</Text>
          <ChipsMulti<GrupoMuscular>
            opcoes={GRUPOS_MUSCULARES.map((g) => ({ valor: g, texto: ROTULOS_GRUPO[g] }))}
            valores={gruposMusculares}
            onChange={setGruposMusculares}
          />
        </View>
      ) : null}

      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
