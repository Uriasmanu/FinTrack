import { Pressable, Switch, Text, View } from "react-native";
import { Campo } from "@/components/campo";
import { Cartao } from "@/components/cartao";
import { Chips } from "@/components/chips";
import { SeloVariacao } from "@/components/mercado/selo-variacao";
import { Seletor } from "@/components/seletor";
import { formatarMoeda, parseValorMoeda } from "@/lib/calculos";
import { DEPARTAMENTOS_MERCADO, ROTULO_SEM_DEPARTAMENTO } from "@/lib/departamentos-mercado";
import { calcularVariacao, pontosDoProduto } from "@/lib/mercado-consulta";
import { textoPrecoBase } from "@/lib/mercado-formato";
import { dimensaoDaUnidade, unidadeBaseDaDimensao, calcularPrecoPorUnidadeBase } from "@/lib/mercado-precos";
import { podeVenderPorPeso } from "@/lib/mercado-peso";
import { buscarProdutos, chaveProduto, ultimaEmbalagem } from "@/lib/mercado-produtos";
import { resolverLinhaPorPeso, type LinhaRascunho } from "@/lib/mercado-rascunho";
import { useCores } from "@/tema";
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

function textoValor(n: number): string {
  return String(n).replace(".", ",");
}

export function LinhaCompra({ linha, onChange, onRemover, produtos, compras, origem, sugerindo, onSugerir }: Props) {
  const cores = useCores();
  const sugestoes = sugerindo ? buscarProdutos(produtos, linha.nome, 5) : [];

  function escolher(produto: ProdutoMercado) {
    const embalagem = ultimaEmbalagem(produto.id, compras);
    onSugerir(false);
    onChange({
      ...linha,
      nome: produto.nome,
      marca: produto.marca ?? "",
      departamentoId: produto.departamentoId ?? linha.departamentoId,
      ...(produto.vendidoPorPeso ? { porPeso: true, quantidade: "1" } : {}),
      embalagemValor: embalagem ? String(embalagem.valor).replace(".", ",") : linha.embalagemValor,
      unidade: embalagem?.unidade ?? linha.unidade,
    });
  }

  const podePorPeso = podeVenderPorPeso(linha.unidade);
  const porPeso = linha.porPeso === true && podePorPeso;
  const deduzido = porPeso ? resolverLinhaPorPeso(linha) : null;
  const valor = deduzido ? deduzido.peso : numero(linha.embalagemValor);
  const preco = deduzido ? deduzido.total : numero(linha.preco);
  const precoBase =
    valor > 0 && preco >= 0 ? calcularPrecoPorUnidadeBase({ embalagem: { valor, unidade: linha.unidade }, precoPorEmbalagem: preco }) : null;
  const dimensao = dimensaoDaUnidade(linha.unidade);
  const existente = produtos.find((p) => chaveProduto(p.nome, p.marca) === chaveProduto(linha.nome, linha.marca));
  const variacao =
    precoBase && precoBase > 0 && existente
      ? calcularVariacao([
          ...pontosDoProduto(existente.id, compras),
          {
            compraId: "atual",
            data: "9999-12-31",
            origem,
            dimensao,
            precoPorUnidadeBase: precoBase,
            quantidadeBase: 0,
            valorPago: 0,
            itensOrigem: [],
          },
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
        rotulo={porPeso ? "Peso" : "Tamanho da embalagem"}
        valor={linha.embalagemValor}
        onChangeText={(embalagemValor) => onChange({ ...linha, embalagemValor })}
        teclado="decimal-pad"
      />
      <Chips<UnidadeMedida> opcoes={UNIDADES} valor={linha.unidade} onChange={(unidade) => onChange({ ...linha, unidade })} />
      {podePorPeso ? (
        <View className="flex-row items-center justify-between rounded-2xl border border-borda bg-superficie px-4 py-3">
          <Text className="text-base text-texto">Vendido por peso</Text>
          <Switch
            value={porPeso}
            onValueChange={(ligado) => onChange({ ...linha, porPeso: ligado, ...(ligado ? { quantidade: "1" } : {}) })}
            trackColor={{ false: cores.elevada, true: cores.marca }}
            thumbColor={cores.superficie}
          />
        </View>
      ) : null}
      {porPeso ? (
        <>
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Campo
                rotulo={`Preço por ${unidadeBaseDaDimensao(dimensao)}`}
                valor={linha.precoPorBase ?? ""}
                onChangeText={(precoPorBase) => onChange({ ...linha, precoPorBase })}
                teclado="decimal-pad"
                placeholder="Opcional"
              />
            </View>
            <View className="flex-1">
              <Campo
                rotulo="Total pago"
                valor={linha.preco}
                onChangeText={(p) => onChange({ ...linha, preco: p })}
                teclado="decimal-pad"
                placeholder="Opcional"
              />
            </View>
          </View>
          <Text className="text-xs text-suave">
            {deduzido
              ? `${textoValor(deduzido.peso)} ${linha.unidade} · ${formatarMoeda(deduzido.precoPorBase)}/${unidadeBaseDaDimensao(dimensao)} · ${formatarMoeda(deduzido.total)}`
              : "Preencha dois entre peso, preço e total; o app calcula o terceiro."}
          </Text>
        </>
      ) : (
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
      )}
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
