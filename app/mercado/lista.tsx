import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Botao } from "@/components/botao";
import { Cartao } from "@/components/cartao";
import { Chips } from "@/components/chips";
import { FolhaAcoes } from "@/components/folha-acoes";
import { FormularioAdicionarLista } from "@/components/mercado/formulario-adicionar-lista";
import { FormularioProduto } from "@/components/mercado/formulario-produto";
import { FormularioQuantidadeCostumeira } from "@/components/mercado/formulario-quantidade-costumeira";
import {
  CampoPrecoRapido,
  DicaPreco,
  Marcador,
  SeletorQuantidade,
  TextoSubtotal,
  rotuloItem
} from "@/components/mercado/item-lista";
import { RolagemSegura } from "@/components/pagina";
import { formatarMoeda } from "@/lib/calculos";
import { hojeISO } from "@/lib/datas";
import { resumirProduto } from "@/lib/mercado-consulta";
import { devePedirReposicao, estoqueEstimado } from "@/lib/mercado-estoque";
import { estimarRodada, resumirLinha } from "@/lib/mercado-linha";
import { agruparPorDepartamento, textoDiasRestantes } from "@/lib/mercado-lista";
import { chaveProduto, ultimoItemComprado } from "@/lib/mercado-produtos";
import {
  adicionarProdutoAoRascunho,
  ajustarQuantidadeDaLinha,
  definirLinhaPega,
  definirPrecoDaLinha,
  lerRascunho,
  linhaEmBranco,
  produtoSelecionadoNoRascunho,
  rascunhoVazio,
  removerProdutoDoRascunho,
  type LinhaRascunho,
  type RascunhoCompra
} from "@/lib/mercado-rascunho";
import { storage } from "@/lib/storage";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { ProdutoMercado } from "@/types";

const FASES = [
  { valor: "planejar", texto: "Planejar" },
  { valor: "mercado", texto: "No mercado" }
] as const;
type Fase = (typeof FASES)[number]["valor"];

type Item = {
  chave: string;
  nome: string;
  marca?: string;
  departamentoId?: string;
  produto?: ProdutoMercado;
  linha?: LinhaRascunho;
};

export default function ListaDeCompras() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const dados = useFinanceStore((s) => s.dados);
  const adicionarAoCatalogo = useFinanceStore((s) => s.adicionarProdutoCatalogoMercado);
  const renomearProduto = useFinanceStore((s) => s.renomearProdutoMercado);
  const definirRepoeRegularmente = useFinanceStore((s) => s.definirRepoeRegularmenteMercado);
  const definirQuantidadeCostumeira = useFinanceStore((s) => s.definirQuantidadeCostumeiraMercado);

  const [rascunho, setRascunho] = useState<RascunhoCompra>(
    () => lerRascunho(storage.lerRascunhoMercado()) ?? rascunhoVazio(hojeISO())
  );
  const [fase, setFase] = useState<Fase>(() => (rascunho.linhas.some((l) => l.pego) ? "mercado" : "planejar"));
  const [adicionando, setAdicionando] = useState(false);
  const [selecionado, setSelecionado] = useState<ProdutoMercado | null>(null);
  const [editandoProduto, setEditandoProduto] = useState<ProdutoMercado | null>(null);
  const [editandoQuantidade, setEditandoQuantidade] = useState<ProdutoMercado | null>(null);

  useEffect(() => {
    storage.salvarRascunhoMercado(JSON.stringify(rascunho));
  }, [rascunho]);

  const hoje = hojeISO();
  const produtos = dados?.produtosMercado;
  const compras = dados?.comprasMercado;

  const { naCompra, disponiveis } = useMemo(() => {
    if (!produtos) return { naCompra: [] as Item[], disponiveis: [] as Item[] };
    const linhas = rascunho.linhas.filter((l) => !linhaEmBranco(l));
    const doCatalogo = new Map(produtos.map((p) => [chaveProduto(p.nome, p.marca), p]));
    const na: Item[] = linhas.map((linha) => {
      const chave = chaveProduto(linha.nome, linha.marca);
      const produto = doCatalogo.get(chave);
      return {
        chave,
        nome: linha.nome,
        marca: linha.marca || undefined,
        departamentoId: linha.departamentoId ?? produto?.departamentoId,
        produto,
        linha
      };
    });
    const usados = new Set(na.map((i) => i.chave));
    const disp: Item[] = produtos
      .filter((p) => p.repoeRegularmente === true && !usados.has(chaveProduto(p.nome, p.marca)))
      .map((p) => ({
        chave: chaveProduto(p.nome, p.marca),
        nome: p.nome,
        marca: p.marca,
        departamentoId: p.departamentoId,
        produto: p
      }));
    return { naCompra: na, disponiveis: disp };
  }, [produtos, rascunho]);

  if (!dados || !produtos || !compras) return null;

  const resumoDe = (item: Item) => (item.produto ? resumirProduto(item.produto, compras, "todas") : null);
  const estoqueDe = (item: Item) => (item.produto ? estoqueEstimado(compras, item.produto.id, hoje) : null);
  const linhasDaCompra = naCompra.map((i) => i.linha!);
  const estimativa = estimarRodada(linhasDaCompra, produtos, compras, rascunho.origem);
  const sugeridos = disponiveis.filter((i) => {
    const e = estoqueDe(i);
    return !!e && devePedirReposicao(e);
  });
  const pegos = naCompra.filter((i) => i.linha?.pego);
  const faltaPegar = naCompra.filter((i) => !i.linha?.pego);
  const anotado = pegos.reduce(
    (soma, i) => soma + (resumirLinha(i.linha!, produtos, compras, rascunho.origem).subtotal ?? 0),
    0
  );

  function selecionar(item: Item) {
    if (!item.produto) return;
    const ultimo = ultimoItemComprado(item.produto.id, compras!);
    setRascunho((r) => adicionarProdutoAoRascunho(r, item.produto!, ultimo));
  }

  function tirar(item: Item) {
    setRascunho((r) => removerProdutoDoRascunho(r, { nome: item.nome, marca: item.marca }));
  }

  function alternarPego(item: Item) {
    setRascunho((r) => definirLinhaPega(r, { nome: item.nome, marca: item.marca }, !item.linha?.pego));
  }

  const acoes = selecionado
    ? [
        {
          texto: "Editar produto",
          onPress: () => setEditandoProduto(selecionado)
        },
        {
          texto: "Quantidade costumeira",
          onPress: () => setEditandoQuantidade(selecionado)
        },
        {
          texto: "Tirar da lista",
          perigo: true,
          onPress: () => void definirRepoeRegularmente(selecionado.id, false)
        }
      ]
    : [];

  function linhaDisponivel(item: Item, mostrarAcabando = true) {
    const e = estoqueDe(item);
    const acabando = mostrarAcabando && !!e && devePedirReposicao(e);
    return (
      <Pressable
        key={item.chave}
        onPress={() => selecionar(item)}
        onLongPress={() => item.produto && setSelecionado(item.produto)}
        className="active:opacity-80"
      >
        <Cartao>
          <View className="flex-row items-center gap-3">
            <Marcador ativo={false} />
            <View className="flex-1">
              <Text className="text-base font-semibold text-texto">{rotuloItem(item.nome, item.marca)}</Text>
              <DicaPreco resumo={resumoDe(item)} />
            </View>
            {acabando ? <Text className="text-xs font-bold text-alerta">acabando</Text> : null}
          </View>
        </Cartao>
      </Pressable>
    );
  }

  function linhaPlanejar(item: Item) {
    const linha = item.linha!;
    const subtotal = resumirLinha(linha, produtos!, compras!, rascunho.origem).subtotal;
    return (
      <View key={item.chave} className="gap-2 rounded-[20px] border border-marca bg-superficie p-4">
        <Pressable
          onPress={() => tirar(item)}
          onLongPress={() => item.produto && setSelecionado(item.produto)}
          className="flex-row items-center gap-3 active:opacity-80"
        >
          <Marcador ativo />
          <View className="flex-1">
            <Text className="text-base font-semibold text-texto">{rotuloItem(item.nome, item.marca)}</Text>
            <DicaPreco resumo={resumoDe(item)} />
          </View>
          <TextoSubtotal subtotal={subtotal} />
        </Pressable>
        <View className="flex-row items-center justify-between pl-9">
          <Text className="text-sm text-suave">Quantidade</Text>
          <SeletorQuantidade
            quantidade={linha.quantidade}
            onMenos={() => setRascunho((r) => ajustarQuantidadeDaLinha(r, { nome: item.nome, marca: item.marca }, -1))}
            onMais={() => setRascunho((r) => ajustarQuantidadeDaLinha(r, { nome: item.nome, marca: item.marca }, 1))}
          />
        </View>
      </View>
    );
  }

  function linhaMercado(item: Item) {
    const linha = item.linha!;
    const pego = linha.pego === true;
    const tamanho = linha.embalagemValor.trim()
      ? `${linha.quantidade} × ${linha.embalagemValor} ${linha.unidade}`
      : `${linha.quantidade} un`;
    return (
      <Pressable key={item.chave} onPress={() => alternarPego(item)} className="active:opacity-80">
        <Cartao>
          <View className="flex-row items-center gap-3">
            <Marcador ativo={pego} />
            <View className="flex-1">
              <Text className={`text-base font-semibold ${pego ? "text-suave line-through" : "text-texto"}`}>
                {rotuloItem(item.nome, item.marca)}
              </Text>
              <Text className="text-xs text-suave">{tamanho}</Text>
              {pego ? null : <DicaPreco resumo={resumoDe(item)} />}
            </View>
            <CampoPrecoRapido
              valor={linha.preco}
              onChange={(preco) =>
                setRascunho((r) => definirPrecoDaLinha(r, { nome: item.nome, marca: item.marca }, preco))
              }
            />
          </View>
        </Cartao>
      </Pressable>
    );
  }

  const titulo = (texto: string) => (
    <Text className="pt-1 text-xs font-semibold uppercase tracking-wide text-suave">{texto}</Text>
  );

  const gruposPlanejar = agruparPorDepartamento([...naCompra, ...disponiveis]);

  return (
    <View className="flex-1 bg-fundo">
      <RolagemSegura className="flex-1" contentContainerClassName="gap-3 p-4">
        <View className="flex-row items-center gap-3">
          <View className="flex-1">
            <Chips<Fase> opcoes={[...FASES]} valor={fase} onChange={setFase} />
          </View>
          <Pressable
            onPress={() => setAdicionando(true)}
            accessibilityLabel="Adicionar produto à lista"
            className="h-11 w-11 items-center justify-center rounded-2xl bg-marca active:opacity-80"
          >
            <Text className="text-2xl font-bold text-marca-sobre">+</Text>
          </Pressable>
        </View>

        {fase === "planejar" ? (
          <>
            <Cartao>
              <View className="flex-row items-center justify-between">
                <View>
                  <Text className="text-xs text-suave">Estimativa da compra</Text>
                  <Text className="text-2xl font-bold text-texto">{formatarMoeda(estimativa.total)}</Text>
                </View>
                <View className="items-end">
                  <Text className="text-xs text-suave">
                    {estimativa.itens} {estimativa.itens === 1 ? "item" : "itens"}
                  </Text>
                  {estimativa.semHistorico > 0 ? (
                    <Text className="text-xs text-suave">{estimativa.semHistorico} sem histórico</Text>
                  ) : null}
                </View>
              </View>
            </Cartao>

            {sugeridos.length > 0 ? (
              <View className="gap-2 rounded-[20px] border border-alerta bg-superficie p-4">
                <Text className="text-xs font-bold tracking-wide text-alerta">SUGERIDOS AGORA</Text>
                {sugeridos.map((item) => (
                  <View key={item.chave} className="flex-row items-center justify-between gap-2">
                    <View className="flex-1">
                      <Text className="text-base font-semibold text-texto">{rotuloItem(item.nome, item.marca)}</Text>
                      <Text className="text-xs text-suave">{textoDiasRestantes(estoqueDe(item)!.diasRestantes)}</Text>
                    </View>
                    <Pressable
                      onPress={() => selecionar(item)}
                      className="rounded-xl bg-elevada px-3 py-2 active:opacity-70"
                    >
                      <Text className="text-sm font-bold text-texto">Adicionar</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}

            {naCompra.length === 0 && disponiveis.length === 0 ? (
              <Text className="py-6 text-center text-suave">
                Nada marcado como "repõe regularmente" ainda. Toque em + para adicionar.
              </Text>
            ) : null}

            {gruposPlanejar.map((g) => (
              <View key={g.rotulo} className="gap-2">
                {titulo(g.rotulo)}
                {g.itens.map((item) => (item.linha ? linhaPlanejar(item) : linhaDisponivel(item)))}
              </View>
            ))}
          </>
        ) : (
          <>
            <Cartao>
              <View className="flex-row items-center justify-between">
                <Text className="text-base font-bold text-texto">
                  {pegos.length} de {naCompra.length} no carrinho
                </Text>
                <Text className="text-xs text-suave">
                  {formatarMoeda(anotado)} de ~{formatarMoeda(estimativa.total)}
                </Text>
              </View>
              <View className="h-1.5 overflow-hidden rounded-full bg-elevada">
                <View
                  className="h-full bg-marca"
                  style={{
                    width: `${naCompra.length ? (pegos.length / naCompra.length) * 100 : 0}%`
                  }}
                />
              </View>
            </Cartao>

            {naCompra.length === 0 ? (
              <Text className="py-6 text-center text-suave">Escolha os itens na fase Planejar.</Text>
            ) : null}

            {agruparPorDepartamento(faltaPegar).map((g) => (
              <View key={g.rotulo} className="gap-2">
                {titulo(`Falta pegar · ${g.rotulo}`)}
                {g.itens.map(linhaMercado)}
              </View>
            ))}

            {pegos.length > 0 ? (
              <View className="gap-2">
                {titulo(`No carrinho (${pegos.length})`)}
                {pegos.map(linhaMercado)}
              </View>
            ) : null}
          </>
        )}
      </RolagemSegura>

      <View className="border-t border-borda bg-fundo px-4 pt-3" style={{ paddingBottom: bottom + 12 }}>
        <Botao
          titulo={fase === "planejar" ? `Ir para a compra (${naCompra.length})` : "Fechar compra em casa"}
          desabilitado={naCompra.length === 0}
          onPress={() => router.push("/mercado/compra" as never)}
        />
      </View>

      <FolhaAcoes visivel={selecionado !== null} acoes={acoes} onFechar={() => setSelecionado(null)} />

      {adicionando ? (
        <FormularioAdicionarLista
          produtos={produtos}
          compras={compras}
          onFechar={() => setAdicionando(false)}
          onAdicionarExistente={(id) => definirRepoeRegularmente(id, true)}
          onCriar={adicionarAoCatalogo}
        />
      ) : null}

      {editandoProduto ? (
        <FormularioProduto
          key={editandoProduto.id}
          inicial={editandoProduto}
          onFechar={() => setEditandoProduto(null)}
          onSalvar={(campos) => renomearProduto(editandoProduto.id, campos.nome, campos.marca, campos.departamentoId)}
        />
      ) : null}

      {editandoQuantidade ? (
        <FormularioQuantidadeCostumeira
          produto={editandoQuantidade}
          onFechar={() => setEditandoQuantidade(null)}
          onSalvar={(quantidade) => definirQuantidadeCostumeira(editandoQuantidade.id, quantidade)}
        />
      ) : null}
    </View>
  );
}
