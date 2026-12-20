import { useState } from "react";
import { Text } from "react-native";
import { Botao } from "@/components/botao";
import { FolhaAcoes } from "@/components/folha-acoes";
import { RolagemSegura } from "@/components/pagina";
import { alertar, confirmar } from "@/components/confirmacao";
import { CartaoCategoria } from "@/components/categorias/cartao-categoria";
import { FormularioCategoria } from "@/components/categorias/formulario-categoria";
import { categoriaEmUso, contarTransacoesDaCategoria, ehCategoriaPadrao } from "@/lib/categorias-uso";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { Categoria } from "@/types";

export default function TelaCategorias() {
  const dados = useFinanceStore((s) => s.dados);
  const adicionarCategoria = useFinanceStore((s) => s.adicionarCategoria);
  const editarCategoria = useFinanceStore((s) => s.editarCategoria);
  const excluirCategoria = useFinanceStore((s) => s.excluirCategoria);

  const [selecionada, setSelecionada] = useState<Categoria | null>(null);
  const [formulario, setFormulario] = useState<{ categoria?: Categoria } | null>(null);
  if (!dados) return null;

  async function excluir(categoria: Categoria) {
    if (categoriaEmUso(dados!.transacoes, categoria.id)) {
      void alertar("Não é possível excluir", "Não é possível excluir uma categoria com transações vinculadas.");
      return;
    }
    const ok = await confirmar("Excluir categoria", "Tem certeza que deseja excluir esta categoria? Esta ação não pode ser desfeita.", "Excluir");
    if (!ok) return;
    try {
      await excluirCategoria(categoria.id);
    } catch {
      void alertar("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  const acoes = selecionada
    ? [
        { texto: "Editar", onPress: () => setFormulario({ categoria: selecionada }) },
        ...(ehCategoriaPadrao(selecionada.id)
          ? []
          : [{ texto: "Excluir", perigo: true, onPress: () => void excluir(selecionada) }]),
      ]
    : [];

  return (
    <RolagemSegura contentContainerClassName="gap-3 p-4">
      <Botao titulo="Nova categoria" onPress={() => setFormulario({})} />
      {dados.categorias.length === 0 ? (
        <Text className="text-center text-suave">Nenhuma categoria cadastrada</Text>
      ) : (
        dados.categorias.map((c) => (
          <CartaoCategoria
            key={c.id}
            categoria={c}
            quantidade={contarTransacoesDaCategoria(dados.transacoes, c.id)}
            onPress={() => setSelecionada(c)}
          />
        ))
      )}
      <FolhaAcoes visivel={selecionada !== null} acoes={acoes} onFechar={() => setSelecionada(null)} />
      {formulario ? (
        <FormularioCategoria
          key={formulario.categoria?.id ?? "nova"}
          inicial={formulario.categoria}
          onFechar={() => setFormulario(null)}
          onSalvar={(campos) =>
            formulario.categoria
              ? editarCategoria(formulario.categoria.id, campos)
              : adicionarCategoria({ ...campos, icone: "Circle" })
          }
        />
      ) : null}
    </RolagemSegura>
  );
}
