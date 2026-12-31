import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { alertar } from "@/components/confirmacao";
import { Marcador } from "@/components/mercado/item-lista";
import { ModalFormulario } from "@/components/modal-formulario";
import { Seletor } from "@/components/seletor";
import {
  DEPARTAMENTOS_MERCADO,
  ROTULO_SEM_DEPARTAMENTO,
  rotuloDepartamento,
} from "@/lib/departamentos-mercado";
import {
  buscarItensCatalogo,
  montarCatalogo,
  sugerirDepartamento,
  type ItemCatalogo,
} from "@/lib/mercado-catalogo";
import { textoPrecoBase } from "@/lib/mercado-formato";
import { agruparPorDepartamento } from "@/lib/mercado-lista";
import type { CompraMercado, ProdutoMercado } from "@/types";

const OPCOES_DEPARTAMENTO = [
  { valor: "", texto: ROTULO_SEM_DEPARTAMENTO },
  ...DEPARTAMENTOS_MERCADO.map((d) => ({
    valor: d.id as string,
    texto: d.rotulo,
  })),
];

type Props = {
  produtos: ProdutoMercado[];
  compras: CompraMercado[];
  jaNaCompra: (item: ItemCatalogo) => boolean;
  onAdicionarExistente: (produtoId: string) => void;
  onCriar: (dados: {
    nome: string;
    marca?: string;
    departamentoId?: string;
  }) => Promise<"ok" | "duplicado">;
  onFechar: () => void;
};

function resumoDoItem(item: ItemCatalogo): string {
  const marcas = new Set(item.produtos.map((p) => p.marca ?? "")).size;
  const partes = [marcas > 1 ? `${marcas} marcas` : item.produtos[0].marca];
  if (item.ultimo && item.unidadeBase) {
    partes.push(
      textoPrecoBase(item.ultimo.ponto.precoPorUnidadeBase, item.unidadeBase),
    );
  }
  return partes.filter(Boolean).join(" · ");
}

export function FormularioAdicionarLista({
  produtos,
  compras,
  jaNaCompra,
  onAdicionarExistente,
  onCriar,
  onFechar,
}: Props) {
  const [nome, setNome] = useState("");
  const [criando, setCriando] = useState(false);
  const [marca, setMarca] = useState("");
  const [departamentoEscolhido, setDepartamentoEscolhido] = useState<
    string | null
  >(null);
  const [erro, setErro] = useState<string | undefined>();
  const [salvando, setSalvando] = useState(false);
  const [marcados, setMarcados] = useState<string[]>([]);

  const catalogo = useMemo(
    () => montarCatalogo(produtos, compras),
    [produtos, compras],
  );
  const resultados = useMemo(
    () =>
      nome.trim()
        ? buscarItensCatalogo(catalogo, nome, catalogo.length)
        : catalogo,
    [catalogo, nome],
  );
  const sugestao = useMemo(
    () => (criando ? sugerirDepartamento(produtos, nome) : null),
    [criando, produtos, nome],
  );
  const departamentoId =
    departamentoEscolhido ?? sugestao?.departamentoId ?? "";

  const alternar = (chave: string) =>
    setMarcados((atuais) =>
      atuais.includes(chave)
        ? atuais.filter((c) => c !== chave)
        : [...atuais, chave],
    );

  function adicionarMarcados() {
    for (const item of catalogo) {
      if (marcados.includes(item.chave))
        onAdicionarExistente((item.ultimo?.produto ?? item.produtos[0]).id);
    }
  }

  function confirmar() {
    try {
      adicionarMarcados();
      onFechar();
    } catch {
      void alertar("Não foi possível adicionar", "A lista não foi alterada.");
    }
  }

  function linhaDoItem(item: ItemCatalogo) {
    const naLista = jaNaCompra(item);
    const marcado = marcados.includes(item.chave);
    const detalhe = naLista ? "Já na compra" : resumoDoItem(item);
    return (
      <Pressable
        key={item.chave}
        disabled={naLista || salvando}
        onPress={() => alternar(item.chave)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: marcado, disabled: naLista }}
        className={`flex-row items-center gap-3 rounded-2xl border bg-superficie px-4 py-3 active:opacity-80 ${marcado ? "border-marca" : "border-borda"} ${naLista ? "opacity-60" : ""}`}
      >
        <Marcador ativo={marcado} />
        <View className="flex-1">
          <Text className="text-base text-texto">{item.nome}</Text>
          {detalhe ? (
            <Text className="text-xs text-suave">{detalhe}</Text>
          ) : null}
        </View>
      </Pressable>
    );
  }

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
        departamentoId: departamentoId || undefined,
      });
      if (resultado === "duplicado") {
        setErro("Já existe um produto com esse nome e marca.");
        return;
      }
      adicionarMarcados();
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
          ) : (
            <Botao
              titulo={
                marcados.length
                  ? `Adicionar ${marcados.length} ${marcados.length === 1 ? "item" : "itens"}`
                  : "Adicionar"
              }
              desabilitado={marcados.length === 0}
              onPress={confirmar}
            />
          )}
          <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
        </>
      }
    >
      <Text className="text-2xl font-bold tracking-tight text-texto">
        Adicionar à lista
      </Text>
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

      {agruparPorDepartamento(resultados).map((g) => (
        <View key={g.rotulo} className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-wide text-suave">
            {g.rotulo}
          </Text>
          {g.itens.map(linhaDoItem)}
        </View>
      ))}

      {nome.trim() && !criando ? (
        <Pressable
          onPress={() => setCriando(true)}
          className="flex-row items-center justify-between gap-3 rounded-2xl border border-dashed border-borda px-4 py-3 active:opacity-80"
        >
          <View className="flex-1">
            <Text className="text-base font-semibold text-texto">
              Criar "{nome.trim()}" como produto novo
            </Text>
            <Text className="text-xs text-suave">
              {resultados.length === 0
                ? "Não existe no catálogo"
                : "Se nenhum acima serve"}
            </Text>
          </View>
          <Text className="text-sm font-bold text-marca">Criar</Text>
        </Pressable>
      ) : null}

      {criando ? (
        <View className="gap-4">
          <Campo
            rotulo="Marca"
            valor={marca}
            onChangeText={setMarca}
            placeholder="Opcional"
          />
          <Seletor
            rotulo="Categoria"
            valor={departamentoId}
            opcoes={OPCOES_DEPARTAMENTO}
            onChange={setDepartamentoEscolhido}
          />
          {sugestao && departamentoEscolhido === null ? (
            <Text className="text-xs text-suave">
              Sugerida pelo nome, como {sugestao.baseadoEm.join(", ")} (
              {rotuloDepartamento(sugestao.departamentoId)}).
            </Text>
          ) : null}
        </View>
      ) : null}
    </ModalFormulario>
  );
}
