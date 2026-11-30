import { useState } from "react";
import { Alert, Text } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { ModalFormulario } from "@/components/modal-formulario";
import type { ProdutoMercado } from "@/types";

type Props = {
  inicial: ProdutoMercado;
  onFechar: () => void;
  onSalvar: (dados: { nome: string; marca?: string }) => Promise<"ok" | "duplicado">;
};

export function FormularioProduto({ inicial, onFechar, onSalvar }: Props) {
  const [nome, setNome] = useState(inicial.nome);
  const [marca, setMarca] = useState(inicial.marca ?? "");
  const [erro, setErro] = useState<string | undefined>();
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    if (!nome.trim()) {
      setErro("Informe o nome.");
      return;
    }
    setErro(undefined);
    setSalvando(true);
    try {
      const resultado = await onSalvar({ nome: nome.trim(), marca: marca.trim() || undefined });
      if (resultado === "duplicado") {
        setErro("Já existe um produto com esse nome e marca. Use \"Mesclar com outro\" para juntar.");
        return;
      }
      onFechar();
    } catch {
      Alert.alert("Não foi possível salvar", "O produto não foi alterado.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">Renomear produto</Text>
      <Campo rotulo="Nome" valor={nome} onChangeText={setNome} erro={erro} />
      <Campo rotulo="Marca" valor={marca} onChangeText={setMarca} placeholder="Opcional" />
      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
