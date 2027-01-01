import { useState } from "react";
import { FlatList, Image, Modal, Pressable, Text, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { IMAGENS_APARELHOS } from "@/components/academia/imagens-aparelhos";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { Chips } from "@/components/chips";
import { alertar, confirmar } from "@/components/confirmacao";
import {
  CATALOGO_APARELHOS,
  GRUPOS_MUSCULARES,
  ROTULOS_GRUPO,
  type AparelhoAcademia,
  type GrupoMuscular,
} from "@/lib/academia";
import { useCores } from "@/tema";
import type { EntradaTreinoAcademia, TreinoAcademia } from "@/types";

type Filtro = GrupoMuscular | "todos" | "cardio";

const noFiltro = (a: AparelhoAcademia, filtro: Filtro) =>
  filtro === "todos" || (filtro === "cardio" ? !!a.cardio : !a.cardio && a.grupo === filtro);

const OPCOES_FILTRO: { valor: Filtro; texto: string }[] = [
  { valor: "todos" as const, texto: "Todos" },
  ...GRUPOS_MUSCULARES.map((g) => ({ valor: g, texto: ROTULOS_GRUPO[g] })),
  { valor: "cardio" as const, texto: "Cardio" },
].filter((o) => CATALOGO_APARELHOS.some((a) => noFiltro(a, o.valor)));

type Props = {
  treino?: TreinoAcademia;
  onFechar: () => void;
  onSalvar: (entrada: EntradaTreinoAcademia) => Promise<"ok" | "duplicado" | "sem_aparelhos">;
  onExcluir?: () => Promise<void>;
};

export function FolhaTreino({ treino, onFechar, onSalvar, onExcluir }: Props) {
  const [nome, setNome] = useState(treino?.nome ?? "");
  const [aparelhoIds, setAparelhoIds] = useState<string[]>(treino?.aparelhoIds ?? []);
  const [aparelhoExpandido, setAparelhoExpandido] = useState<string | null>(null);
  const [erro, setErro] = useState<string | undefined>();
  const [salvando, setSalvando] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const cores = useCores();
  const { top, bottom } = useSafeAreaInsets();

  function alternar(id: string) {
    setAparelhoIds((atual) => (atual.includes(id) ? atual.filter((a) => a !== id) : [...atual, id]));
  }

  async function salvar() {
    if (!nome.trim()) {
      setErro("Informe o nome do treino.");
      return;
    }
    if (aparelhoIds.length === 0) {
      setErro("Escolha pelo menos um aparelho.");
      return;
    }
    setSalvando(true);
    try {
      const r = await onSalvar({ nome, aparelhoIds });
      if (r === "duplicado") setErro("Já existe um treino com esse nome.");
      else if (r === "sem_aparelhos") setErro("Escolha pelo menos um aparelho.");
      else onFechar();
    } catch {
      setErro("Não foi possível salvar o treino.");
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!onExcluir) return;
    if (!(await confirmar("Excluir treino", "As séries já registradas continuam no histórico, só o treino é removido.", "Excluir"))) return;
    try {
      await onExcluir();
      onFechar();
    } catch {
      void alertar("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  function renderAparelho({ item: a, index: i }: { item: AparelhoAcademia; index: number }) {
    const marcado = aparelhoIds.includes(a.id);
    const expandido = aparelhoExpandido === a.id;
    return (
      <View className={i > 0 ? "border-t border-borda" : ""}>
        <View className="flex-row items-center gap-3 py-3">
          <Pressable onPress={() => alternar(a.id)} className="flex-1 flex-row items-center gap-3 active:opacity-70">
            <Ionicons name={marcado ? "checkbox" : "square-outline"} size={22} color={marcado ? cores.marca : cores.suave} />
            <View className="flex-1">
              <Text className="text-base text-texto">{a.nome}</Text>
              <Text className="text-xs text-suave">{ROTULOS_GRUPO[a.grupo]}</Text>
            </View>
          </Pressable>
          <Pressable onPress={() => setAparelhoExpandido(expandido ? null : a.id)} className="p-1 active:opacity-70">
            <Ionicons name={expandido ? "chevron-down" : "chevron-forward"} size={18} color={cores.suave} />
          </Pressable>
        </View>
        {expandido ? (
          <View className="gap-2 pb-3">
            {IMAGENS_APARELHOS[a.id] ? (
              <Image source={IMAGENS_APARELHOS[a.id]} className="h-36 w-full rounded-xl bg-elevada" resizeMode="contain" />
            ) : null}
            <Text className="text-xs leading-5 text-suave">{a.execucao}</Text>
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onFechar}>
      <SafeAreaProvider>
        <View className="flex-1 bg-fundo" style={{ paddingTop: top + 16, paddingBottom: bottom + 16 }}>
          <View className="gap-4 px-4 pb-2">
            <Text className="text-2xl font-bold tracking-tight text-texto">{treino ? "Editar treino" : "Novo treino"}</Text>
            <Campo rotulo="Nome" valor={nome} onChangeText={setNome} erro={erro} placeholder="Ex: Treino A — Peito e tríceps" />
            <Text className="text-xs font-semibold uppercase tracking-wide text-suave">
              Aparelhos deste treino ({aparelhoIds.length})
            </Text>
          </View>
          <FlatList
            data={CATALOGO_APARELHOS.filter((a) => noFiltro(a, filtro))}
            ListHeaderComponent={
              <View className="border-b border-borda py-3">
                <Chips opcoes={OPCOES_FILTRO} valor={filtro} onChange={setFiltro} />
              </View>
            }
            keyExtractor={(a) => a.id}
            renderItem={renderAparelho}
            className="flex-1 rounded-2xl border border-borda bg-superficie"
            contentContainerClassName="px-4"
            style={{ marginHorizontal: 16 }}
          />
          <View className="gap-3 px-4 pt-3">
            <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
            <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
            {onExcluir ? <Botao titulo="Excluir" variante="perigo" onPress={() => void excluir()} /> : null}
          </View>
        </View>
      </SafeAreaProvider>
    </Modal>
  );
}
