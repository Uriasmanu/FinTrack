import { useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { Chips } from "@/components/chips";
import { validarCategoria } from "@/lib/validacao";
import type { Categoria } from "@/types";

type Campos = Pick<Categoria, "nome" | "cor" | "tipo">;

type Props = {
  inicial?: Categoria;
  onFechar: () => void;
  onSalvar: (dados: Campos) => Promise<void>;
};

const CORES = ["#EF4444", "#F97316", "#EAB308", "#22C55E", "#06B6D4", "#3B82F6", "#6366F1", "#8B5CF6", "#EC4899", "#6B7280"];

export function FormularioCategoria({ inicial, onFechar, onSalvar }: Props) {
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [cor, setCor] = useState(inicial?.cor ?? "#3B82F6");
  const [tipo, setTipo] = useState<Categoria["tipo"]>(inicial?.tipo ?? "ambos");
  const [erros, setErros] = useState<ReturnType<typeof validarCategoria>>({});
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    const encontrados = validarCategoria({ nome, cor });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setSalvando(true);
    try {
      await onSalvar({ nome: nome.trim(), cor, tipo });
      onFechar();
    } catch {
      Alert.alert("Não foi possível salvar", "A categoria não foi salva.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onFechar}>
      <ScrollView className="flex-1 bg-fundo" keyboardShouldPersistTaps="handled">
        <View className="gap-4 p-4 pt-12">
          <Text className="text-2xl font-bold tracking-tight text-texto">
            {inicial ? "Editar categoria" : "Nova categoria"}
          </Text>
          <Campo rotulo="Nome" valor={nome} onChangeText={setNome} erro={erros.nome} placeholder="Ex: Alimentação" />
          <View className="gap-1.5">
            <Text className="text-xs font-semibold uppercase tracking-wide text-suave">Cor</Text>
            <View className="flex-row flex-wrap gap-3">
              {CORES.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setCor(c)}
                  style={{ backgroundColor: c }}
                  className={`h-9 w-9 rounded-full border-2 ${cor === c ? "border-texto" : "border-transparent"}`}
                />
              ))}
            </View>
            {erros.cor ? <Text className="text-xs text-despesa">{erros.cor}</Text> : null}
          </View>
          <View className="gap-1.5">
            <Text className="text-xs font-semibold uppercase tracking-wide text-suave">Tipo</Text>
            <Chips<Categoria["tipo"]>
              opcoes={[
                { valor: "receita", texto: "Receita" },
                { valor: "despesa", texto: "Despesa" },
                { valor: "ambos", texto: "Ambos" },
              ]}
              valor={tipo}
              onChange={setTipo}
            />
          </View>
          <Botao titulo={salvando ? "Salvando..." : inicial ? "Salvar" : "Cadastrar"} desabilitado={salvando} onPress={() => void salvar()} />
          <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
        </View>
      </ScrollView>
    </Modal>
  );
}
