import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { alertar } from "@/components/confirmacao";
import { ModalFormulario } from "@/components/modal-formulario";
import { Seletor } from "@/components/seletor";
import { DEPARTAMENTOS_MERCADO, ROTULO_SEM_DEPARTAMENTO, rotuloDepartamento } from "@/lib/departamentos-mercado";
import { buscarItensCatalogo, montarCatalogo, sugerirDepartamento, type ItemCatalogo } from "@/lib/mercado-catalogo";
import { textoPrecoBase } from "@/lib/mercado-formato";
import { agruparPorDepartamento } from "@/lib/mercado-lista";
import type { CompraMercado, ProdutoMercado } from "@/types";

const OPCOES_DEPARTAMENTO = [
  { valor: "", texto: ROTULO_SEM_DEPARTAMENTO },
  ...DEPARTAMENTOS_MERCADO.map((d) => ({ valor: d.id as string, texto: d.rotulo }))
];

type Props = {
  produtos: ProdutoMercado[];
  compras: CompraMercado[];
  jaNaCompra: (item: ItemCatalogo) => boolean;
  onAdicionarExistente: (produtoId: string) => void;
  onCriar: (dados: { nome: string; marca?: string; departamentoId?: string }) => Promise<"ok" | "duplicado">;
  onFechar: () => void;
};

function resumoDoItem(item: ItemCatalogo): string {
  const marcas = new Set(item.produtos.map((p) => p.marca ?? "")).size;
  const partes = [marcas > 1 ? `${marcas} marcas` : item.produtos[0].marca];
  if (item.ultimo && item.unidadeBase) {
    partes.push(textoPrecoBase(item.ultimo.ponto.precoPorUnidadeBase, item.unidadeBase));
  }
  return partes.filter(Boolean).join(" · ");
}

export function FormularioAdicionarLista({
  produtos,
  compras,
  jaNaCompra,
  onAdicionarExistente,
  onCriar,
  onFechar
}: Props) {
  const [nome, setNome] = useState("");
  const [criando, setCriando] = useState(false);
  const [marca, setMarca] = useState("");
  const [departamentoEscolhido, setDepartamentoEscolhido] = useState<string | null>(null);
  const [erro, setErro] = useState<string | undefined>();
  const [salvando, setSalvando] = useState(false);

  const catalogo = useMemo(() => montarCatalogo(produtos, compras), [produtos, compras]);
  const resultados = useMemo(() => buscarItensCatalogo(catalogo, nome), [catalogo, nome]);
  const sugestao = useMemo(() => (criando ? sugerirDepartamento(produtos, nome) : null), [criando, produtos, nome]);
  const departamentoId = departamentoEscolhido ?? sugestao?.departamentoId ?? "";

  async function adicionar(item: ItemCatalogo) {
    setSalvando(true);
    try {
      onAdicionarExistente((item.ultimo?.produto ?? item.produtos[0]).id);
      onFechar();
    } catch {
      void alertar("Não foi possível adicionar", "A lista não foi alterada.");
    } finally {
      setSalvando(false);
    }
  }

  function cartaoDoItem(item: ItemCatalogo) {
    const naLista = jaNaCompra(item);
    const resumo = resumoDoItem(item);
    return (
      <Pressable
        key={item.chave}
        disabled={naLista || salvando}
        onPress={() => void adicionar(item)}
        className={`w-[48.5%] justify-between gap-2 rounded-2xl border border-borda bg-superficie p-3 active:opacity-80 ${naLista ? "opacity-60" : ""}`}
      >
        <View>
          <Text className="text-base font-semibold text-texto">{item.nome}</Text>
          {resumo ? <Text className="text-xs text-suave">{resumo}</Text> : null}
        </View>
        <Text className={`text-sm font-bold ${naLista ? "text-suave" : "text-marca"}`}>
          {naLista ? "Já na compra" : "Adicionar"}
        </Text>
      </Pressable>
    );
  }

  const grade = (itens: ItemCatalogo[]) => (
    <View className="flex-row flex-wrap justify-between gap-y-2">{itens.map(cartaoDoItem)}</View>
  );

  async function criar() {
    if (!nome.trim()) {
      setErro("Informe o nome.");
      return;
    }
    setErro(undefined);
    setSalvando(true);
    try {
      const resultado = await onCriar({
        nome: nome.trim(),
        marca: marca.trim() || undefined,
        departamentoId: departamentoId || undefined
      });
      if (resultado === "duplicado") {
        setErro("Já existe um produto com esse nome e marca.");
        return;
      }
      onFechar();
    } catch {
      void alertar("Não foi possível salvar", "O produto não foi criado.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario
      onFechar={onFechar}
      rodape={
        <>
          {criando ? (
            <Botao
              titulo={salvando ? "Salvando..." : "Criar produto"}
              desabilitado={salvando}
              onPress={() => void criar()}
            />
          ) : null}
          <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
        </>
      }
    >
      <Text className="text-2xl font-bold tracking-tight text-texto">Adicionar à lista</Text>
      <Campo
        rotulo="Nome"
        valor={nome}
        onChangeText={(texto) => {
          setNome(texto);
          setCriando(false);
          setErro(undefined);
        }}
        erro={erro}
        placeholder="Ex: Tapioca"
      />

      {nome.trim() ? (
        <View className="gap-2">
          {grade(resultados)}
          {!criando ? (
            <Pressable
              onPress={() => setCriando(true)}
              className="flex-row items-center justify-between gap-3 rounded-2xl border border-dashed border-borda px-4 py-3 active:opacity-80"
            >
              <View className="flex-1">
                <Text className="text-base font-semibold text-texto">Criar "{nome.trim()}" como produto novo</Text>
                <Text className="text-xs text-suave">
                  {resultados.length === 0 ? "Não existe no catálogo" : "Se nenhum acima serve"}
                </Text>
              </View>
              <Text className="text-sm font-bold text-marca">Criar</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {!nome.trim()
        ? agruparPorDepartamento(catalogo).map((g) => (
            <View key={g.rotulo} className="gap-2">
              <Text className="text-xs font-semibold uppercase tracking-wide text-suave">{g.rotulo}</Text>
              {grade(g.itens)}
            </View>
          ))
        : null}

      {criando ? (
        <View className="gap-4">
          <Campo rotulo="Marca" valor={marca} onChangeText={setMarca} placeholder="Opcional" />
          <Seletor
            rotulo="Categoria"
            valor={departamentoId}
            opcoes={OPCOES_DEPARTAMENTO}
            onChange={setDepartamentoEscolhido}
          />
          {sugestao && departamentoEscolhido === null ? (
            <Text className="text-xs text-suave">
              Sugerida pelo nome, como {sugestao.baseadoEm.join(", ")} ({rotuloDepartamento(sugestao.departamentoId)}).
            </Text>
          ) : null}
        </View>
      ) : null}
    </ModalFormulario>
  );
}
