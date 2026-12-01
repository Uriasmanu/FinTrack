import { Pressable, Text, View } from "react-native";
import { Campo } from "@/components/campo";
import { Cartao } from "@/components/cartao";
import { Chips } from "@/components/chips";
import { SeloVariacao } from "@/components/mercado/selo-variacao";
import { Seletor } from "@/components/seletor";
import { parseValorMoeda } from "@/lib/calculos";
import { DEPARTAMENTOS_MERCADO, ROTULO_SEM_DEPARTAMENTO } from "@/lib/departamentos-mercado";
import { calcularVariacao, pontosDoProduto } from "@/lib/mercado-consulta";
import { textoPrecoBase } from "@/lib/mercado-formato";
import { dimensaoDaUnidade, unidadeBaseDaDimensao, calcularPrecoPorUnidadeBase } from "@/lib/mercado-precos";
import { buscarProdutos, chaveProduto, ultimaEmbalagem } from "@/lib/mercado-produtos";
import type { LinhaRascunho } from "@/lib/mercado-rascunho";
import type { CompraMercado, OrigemCompra, ProdutoMercado, UnidadeMedida } from "@/types";

const UNIDADES: { valor: UnidadeMedida; texto: string }[] = [
  { valor: "g", texto: "g" },
  { valor: "kg", texto: "kg" },
  { valor: "ml", texto: "ml" },
  { valor: "L", texto: "L" },
  { valor: "un", texto: "un" },
];

const OPCOES_DEPARTAMENTO = [
  { valor: "", texto: ROTULO_SEM_DEPARTAMENTO },
  ...DEPARTAMENTOS_MERCADO.map((d) => ({ valor: d.id as string, texto: d.rotulo })),
];

type Props = {
  linha: LinhaRascunho;
  onChange: (linha: LinhaRascunho) => void;
  onRemover: () => void;
  produtos: ProdutoMercado[];
  compras: CompraMercado[];
  origem: OrigemCompra;
  sugerindo: boolean;
  onSugerir: (ativo: boolean) => void;
};

function numero(texto: string): number {
  return parseValorMoeda(texto);
}

export function LinhaCompra({ linha, onChange, onRemover, produtos, compras, origem, sugerindo, onSugerir }: Props) {
  const sugestoes = sugerindo ? buscarProdutos(produtos, linha.nome, 5) : [];

  function escolher(produto: ProdutoMercado) {
    const embalagem = ultimaEmbalagem(produto.id, compras);
    onSugerir(false);
    onChange({
      ...linha,
      nome: produto.nome,
      marca: produto.marca ?? "",
      departamentoId: produto.departamentoId ?? linha.departamentoId,
      embalagemValor: embalagem ? String(embalagem.valor).replace(".", ",") : linha.embalagemValor,
      unidade: embalagem?.unidade ?? linha.unidade,
    });
  }

  const valor = numero(linha.embalagemValor);
  const preco = numero(linha.preco);
  const precoBase =
    valor > 0 && preco >= 0 ? calcularPrecoPorUnidadeBase({ embalagem: { valor, unidade: linha.unidade }, precoPorEmbalagem: preco }) : null;
  const dimensao = dimensaoDaUnidade(linha.unidade);
  const existente = produtos.find((p) => chaveProduto(p.nome, p.marca) === chaveProduto(linha.nome, linha.marca));
  const variacao =
    precoBase && precoBase > 0 && existente
      ? calcularVariacao([
          ...pontosDoProduto(existente.id, compras),
          { compraId: "atual", data: "9999-12-31", origem, dimensao, precoPorUnidadeBase: precoBase },
        ])
      : null;

  return (
    <Cartao>
      <Campo
        rotulo="Produto"
        valor={linha.nome}
        onChangeText={(nome) => {
          onSugerir(true);
          onChange({ ...linha, nome });
        }}
        placeholder="Ex: Creme de leite"
      />
      {sugestoes.map((p) => (
        <Pressable key={p.id} onPress={() => escolher(p)} className="rounded-xl bg-elevada px-3 py-2.5 active:opacity-70">
          <Text className="text-sm text-texto">{p.marca ? `${p.nome} — ${p.marca}` : p.nome}</Text>
        </Pressable>
      ))}
      <Campo rotulo="Marca" valor={linha.marca} onChangeText={(marca) => onChange({ ...linha, marca })} placeholder="Opcional" />
      <Seletor
        rotulo="Categoria"
        valor={linha.departamentoId ?? ""}
        opcoes={OPCOES_DEPARTAMENTO}
        onChange={(departamentoId) => onChange({ ...linha, departamentoId: departamentoId || undefined })}
      />
      <Campo
        rotulo="Tamanho da embalagem"
        valor={linha.embalagemValor}
        onChangeText={(embalagemValor) => onChange({ ...linha, embalagemValor })}
        teclado="decimal-pad"
      />
      <Chips<UnidadeMedida> opcoes={UNIDADES} valor={linha.unidade} onChange={(unidade) => onChange({ ...linha, unidade })} />
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Campo
            rotulo="Quantidade"
            valor={linha.quantidade}
            onChangeText={(quantidade) => onChange({ ...linha, quantidade })}
            teclado="decimal-pad"
          />
        </View>
        <View className="flex-1">
          <Campo
            rotulo="Preço por embalagem"
            valor={linha.preco}
            onChangeText={(p) => onChange({ ...linha, preco: p })}
            teclado="decimal-pad"
          />
        </View>
      </View>
      {existente ? (
        <Campo
          rotulo="Quanto ainda tinha em casa? (0 = acabou)"
          valor={linha.sobra ?? "0"}
          onChangeText={(sobra) => onChange({ ...linha, sobra })}
          teclado="decimal-pad"
        />
      ) : null}
      {precoBase !== null ? (
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-semibold text-texto">
            {textoPrecoBase(precoBase, unidadeBaseDaDimensao(dimensao))}
          </Text>
          {variacao ? <SeloVariacao variacao={variacao} /> : null}
        </View>
      ) : null}
      <Pressable onPress={onRemover} className="self-end py-1 active:opacity-70">
        <Text className="text-sm font-semibold text-despesa">Remover item</Text>
      </Pressable>
    </Cartao>
  );
}
