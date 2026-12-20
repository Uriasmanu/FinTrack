import { useState } from "react";
import { Text } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { Chips } from "@/components/chips";
import { alertar } from "@/components/confirmacao";
import { ModalFormulario } from "@/components/modal-formulario";
import type { ProdutoMercado, UnidadeMedida } from "@/types";

type Props = {
  produto: ProdutoMercado;
  onFechar: () => void;
  onSalvar: (quantidade: ProdutoMercado["quantidadeCostumeira"] | undefined) => Promise<void>;
};

const UNIDADES: { valor: UnidadeMedida; texto: string }[] = [
  { valor: "un", texto: "un" },
  { valor: "kg", texto: "kg" },
  { valor: "g", texto: "g" },
  { valor: "L", texto: "L" },
  { valor: "ml", texto: "ml" },
];

export function FormularioQuantidadeCostumeira({ produto, onFechar, onSalvar }: Props) {
  const [valor, setValor] = useState(produto.quantidadeCostumeira?.valor ?? "");
  const [unidade, setUnidade] = useState<UnidadeMedida>(produto.quantidadeCostumeira?.unidade ?? "un");
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    setSalvando(true);
    try {
      await onSalvar(valor.trim() ? { valor: valor.trim(), unidade } : undefined);
      onFechar();
    } catch {
      void alertar("Não foi possível salvar", "A quantidade costumeira não foi alterada.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">Quantidade costumeira</Text>
      <Campo rotulo="Quantidade" valor={valor} onChangeText={setValor} teclado="decimal-pad" placeholder="Deixe em branco para limpar" />
      <Chips<UnidadeMedida> opcoes={UNIDADES} valor={unidade} onChange={setUnidade} />
      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
