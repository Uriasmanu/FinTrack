import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { confirmar } from "@/components/confirmacao";
import { ModalFormulario } from "@/components/modal-formulario";
import { CATALOGO_APARELHOS, ROTULOS_GRUPO } from "@/lib/academia";
import { useCores } from "@/tema";
import type { EntradaTreinoAcademia, TreinoAcademia } from "@/types";

type Props = {
  treino?: TreinoAcademia;
  onFechar: () => void;
  onSalvar: (entrada: EntradaTreinoAcademia) => Promise<"ok" | "duplicado" | "sem_aparelhos">;
  onExcluir?: () => Promise<void>;
};

export function FolhaTreino({ treino, onFechar, onSalvar, onExcluir }: Props) {
  const [nome, setNome] = useState(treino?.nome ?? "");
  const [aparelhoIds, setAparelhoIds] = useState<string[]>(treino?.aparelhoIds ?? []);
  const [erro, setErro] = useState<string | undefined>();
  const [salvando, setSalvando] = useState(false);
  const cores = useCores();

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
      Alert.alert("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">{treino ? "Editar treino" : "Novo treino"}</Text>
      <Campo rotulo="Nome" valor={nome} onChangeText={setNome} erro={erro} placeholder="Ex: Treino A — Peito e tríceps" />
      <View className="gap-2">
        <Text className="text-xs font-semibold uppercase tracking-wide text-suave">Aparelhos deste treino</Text>
        <View className="gap-1 rounded-2xl border border-borda bg-superficie px-4">
          {CATALOGO_APARELHOS.map((a, i) => {
            const marcado = aparelhoIds.includes(a.id);
            return (
              <Pressable
                key={a.id}
                onPress={() => alternar(a.id)}
                className={`flex-row items-center gap-3 py-3 active:opacity-70 ${i > 0 ? "border-t border-borda" : ""}`}
              >
                <Ionicons
                  name={marcado ? "checkbox" : "square-outline"}
                  size={22}
                  color={marcado ? cores.marca : cores.suave}
                />
                <View className="flex-1">
                  <Text className="text-base text-texto">{a.nome}</Text>
                  <Text className="text-xs text-suave">{ROTULOS_GRUPO[a.grupo]}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
      {onExcluir ? <Botao titulo="Excluir" variante="perigo" onPress={() => void excluir()} /> : null}
    </ModalFormulario>
  );
}
