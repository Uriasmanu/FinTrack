import { useState } from "react";
import { Text } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { alertar } from "@/components/confirmacao";
import { ModalFormulario } from "@/components/modal-formulario";
import { Seletor } from "@/components/seletor";
import { DEPARTAMENTOS_MERCADO, ROTULO_SEM_DEPARTAMENTO } from "@/lib/departamentos-mercado";
import type { ProdutoMercado } from "@/types";

type Props = {
  titulo?: string;
  semMarca?: boolean;
  inicial: ProdutoMercado;
  onFechar: () => void;
  onSalvar: (dados: { nome: string; marca?: string; departamentoId?: string }) => Promise<"ok" | "duplicado">;
};

const OPCOES_DEPARTAMENTO = [
  { valor: "", texto: ROTULO_SEM_DEPARTAMENTO },
  ...DEPARTAMENTOS_MERCADO.map((d) => ({ valor: d.id as string, texto: d.rotulo })),
];

export function FormularioProduto({ titulo = "Editar produto", semMarca = false, inicial, onFechar, onSalvar }: Props) {
  const [nome, setNome] = useState(inicial.nome);
  const [marca, setMarca] = useState(inicial.marca ?? "");
  const [departamentoId, setDepartamentoId] = useState(inicial.departamentoId ?? "");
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
      const resultado = await onSalvar({
        nome: nome.trim(),
        marca: marca.trim() || undefined,
        departamentoId: departamentoId || undefined,
      });
      if (resultado === "duplicado") {
        setErro(semMarca ? "Já existe um produto com esse nome." : "Já existe um produto com esse nome e marca.");
        return;
      }
      onFechar();
    } catch {
      void alertar("Não foi possível salvar", "O produto não foi alterado.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">{titulo}</Text>
      <Campo rotulo="Nome" valor={nome} onChangeText={setNome} erro={erro} />
      {semMarca ? null : <Campo rotulo="Marca" valor={marca} onChangeText={setMarca} placeholder="Opcional" />}
      <Seletor rotulo="Categoria" valor={departamentoId} opcoes={OPCOES_DEPARTAMENTO} onChange={setDepartamentoId} />
      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
