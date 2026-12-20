import { Pressable, Text, View } from "react-native";
import { Campo } from "@/components/campo";
import { Cartao } from "@/components/cartao";
import { Chips } from "@/components/chips";
import { SeloVariacao } from "@/components/mercado/selo-variacao";
import { Seletor } from "@/components/seletor";
import { formatarMoeda } from "@/lib/calculos";
import {
  DEPARTAMENTOS_MERCADO,
  ROTULO_SEM_DEPARTAMENTO,
} from "@/lib/departamentos-mercado";
import { textoPrecoBase } from "@/lib/mercado-formato";
import { resumirLinha } from "@/lib/mercado-linha";
import { podeVenderPorPeso } from "@/lib/mercado-peso";
import { buscarProdutos, ultimaEmbalagem } from "@/lib/mercado-produtos";
import type { LinhaRascunho } from "@/lib/mercado-rascunho";
import type {
  CompraMercado,
  OrigemCompra,
  ProdutoMercado,
  UnidadeMedida,
} from "@/types";

const UNIDADES: { valor: UnidadeMedida; texto: string }[] = [
  { valor: "g", texto: "g" },
  { valor: "kg", texto: "kg" },
  { valor: "ml", texto: "ml" },
  { valor: "L", texto: "L" },
  { valor: "un", texto: "un" },
];

const UNIDADES_PESO = UNIDADES.filter((u) => u.valor !== "un");

const MODOS = [
  { valor: "embalagem", texto: "Por embalagem" },
  { valor: "peso", texto: "Por quilo" },
] as const;

const OPCOES_DEPARTAMENTO = [
  { valor: "", texto: ROTULO_SEM_DEPARTAMENTO },
  ...DEPARTAMENTOS_MERCADO.map((d) => ({
    valor: d.id as string,
    texto: d.rotulo,
  })),
];

type Props = {
  linha: LinhaRascunho;
  onChange: (linha: LinhaRascunho) => void;
  produtos: ProdutoMercado[];
  compras: CompraMercado[];
  origem: OrigemCompra;
  sugerindo: boolean;
  onSugerir: (ativo: boolean) => void;
};

function textoValor(n: number): string {
  return String(n).replace(".", ",");
}

export function LinhaCompra({
  linha,
  onChange,
  produtos,
  compras,
  origem,
  sugerindo,
  onSugerir,
}: Props) {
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
      embalagemValor: embalagem
        ? String(embalagem.valor).replace(".", ",")
        : linha.embalagemValor,
      unidade: embalagem?.unidade ?? linha.unidade,
    });
  }

  function trocarModo(modo: "embalagem" | "peso") {
    if (modo === "peso") {
      const unidade = podeVenderPorPeso(linha.unidade) ? linha.unidade : "kg";
      onChange({ ...linha, porPeso: true, quantidade: "1", unidade });
    } else {
      onChange({ ...linha, porPeso: false });
    }
  }

  const resumo = resumirLinha(linha, produtos, compras, origem);
  const { porPeso, deduzido, precoBase, unidadeBase, variacao } = resumo;

  return (
    <View className="gap-4">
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
          <Pressable
            key={p.id}
            onPress={() => escolher(p)}
            className="rounded-xl bg-elevada px-3 py-2.5 active:opacity-70"
          >
            <Text className="text-sm text-texto">
              {p.marca ? `${p.nome} — ${p.marca}` : p.nome}
            </Text>
          </Pressable>
        ))}
        <Campo
          rotulo="Marca"
          valor={linha.marca}
          onChangeText={(marca) => onChange({ ...linha, marca })}
          placeholder="Opcional"
        />
        <Seletor
          rotulo="Categoria"
          valor={linha.departamentoId ?? ""}
          opcoes={OPCOES_DEPARTAMENTO}
          onChange={(departamentoId) =>
            onChange({ ...linha, departamentoId: departamentoId || undefined })
          }
        />
      </Cartao>

      <Chips<"embalagem" | "peso">
        opcoes={[...MODOS]}
        valor={porPeso ? "peso" : "embalagem"}
        onChange={trocarModo}
      />

      <Cartao>
        <Campo
          rotulo={porPeso ? "Peso" : "Tamanho da embalagem"}
          valor={linha.embalagemValor}
          onChangeText={(embalagemValor) =>
            onChange({ ...linha, embalagemValor })
          }
          teclado="decimal-pad"
        />
        <Chips<UnidadeMedida>
          opcoes={porPeso ? UNIDADES_PESO : UNIDADES}
          valor={linha.unidade}
          onChange={(unidade) => onChange({ ...linha, unidade })}
        />
        {porPeso ? (
          <>
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Campo
                  rotulo={`Preço por ${unidadeBase}`}
                  valor={linha.precoPorBase ?? ""}
                  onChangeText={(precoPorBase) =>
                    onChange({ ...linha, precoPorBase })
                  }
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
                ? `${textoValor(deduzido.peso)} ${linha.unidade} · ${formatarMoeda(deduzido.precoPorBase)}/${unidadeBase} · ${formatarMoeda(deduzido.total)}`
                : "Preencha dois entre peso, preço e total; o app calcula o terceiro."}
            </Text>
          </>
        ) : (
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Campo
                rotulo="Quantidade"
                valor={linha.quantidade}
                onChangeText={(quantidade) =>
                  onChange({ ...linha, quantidade })
                }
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
        {resumo.produtoExistente ? (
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
              {textoPrecoBase(precoBase, unidadeBase)}
            </Text>
            {variacao ? <SeloVariacao variacao={variacao} /> : null}
          </View>
        ) : null}
      </Cartao>
    </View>
  );
}
