import type { CompraMercado, ProdutoMercado } from "@/types";
import {
  calcularVariacao,
  consultarPrecos,
  pontosDoProduto,
  type PontoPreco,
  type VariacaoPreco
} from "@/lib/mercado-consulta";
import { chaveNome, chaveProduto } from "@/lib/mercado-produtos";
import { unidadeBaseDaDimensao } from "@/lib/mercado-precos";
import type { UnidadeMedida } from "@/types";

export interface PontoDoItem {
  ponto: PontoPreco;
  produto: ProdutoMercado;
  /** Variação em relação à compra anterior do item, independente da marca. */
  variacao: VariacaoPreco;
}

export interface ItemCatalogo {
  chave: string;
  nome: string;
  produtos: ProdutoMercado[];
  departamentoId?: string;
  totalCompras: number;
  historico: PontoDoItem[];
  ultimo: PontoDoItem | null;
  unidadeBase: UnidadeMedida | null;
  maisBarata: ProdutoMercado | null;
}

/** Um item por nome: as marcas viram dados dentro dele. */
export function montarCatalogo(produtos: ProdutoMercado[], compras: CompraMercado[]): ItemCatalogo[] {
  const grupos = new Map<string, ProdutoMercado[]>();
  for (const p of produtos) grupos.set(chaveNome(p.nome), [...(grupos.get(chaveNome(p.nome)) ?? []), p]);
  const baratas = new Map(
    consultarPrecos(produtos, compras, "todas", "").map((r) => [r.chave, r.maisBarata?.produto ?? null])
  );

  const itens: ItemCatalogo[] = [];
  for (const [chave, doNome] of grupos) {
    const pontos = doNome
      .flatMap((produto) =>
        pontosDoProduto(produto.id, compras).map((ponto) => ({
          ponto,
          produto
        }))
      )
      .sort((a, b) => a.ponto.data.localeCompare(b.ponto.data));
    const historico = pontos.map((p, i) => ({
      ...p,
      variacao: calcularVariacao(pontos.slice(0, i + 1).map((x) => x.ponto))
    }));
    const ultimo = historico[historico.length - 1] ?? null;
    const recente = ultimo?.produto ?? doNome[0];
    itens.push({
      chave,
      nome: recente.nome,
      produtos: doNome,
      departamentoId: doNome.find((p) => p.departamentoId)?.departamentoId,
      totalCompras: new Set(pontos.map((p) => p.ponto.compraId)).size,
      historico,
      ultimo,
      unidadeBase: ultimo ? unidadeBaseDaDimensao(ultimo.ponto.dimensao) : null,
      maisBarata: baratas.get(chave) ?? null
    });
  }
  return itens.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export function repoeRegularmenteDoItem(item: Pick<ItemCatalogo, "produtos">): boolean {
  return item.produtos.some((p) => p.repoeRegularmente === true);
}

/** Renomeia todas as marcas do item; devolve "duplicado" se alguma colidir com outro Produto. */
export function renomearItemCatalogo(
  produtos: ProdutoMercado[],
  ids: string[],
  nome: string,
  departamentoId?: string
): ProdutoMercado[] | "duplicado" {
  const doItem = new Set(ids);
  const ocupadas = new Set(produtos.filter((p) => !doItem.has(p.id)).map((p) => chaveProduto(p.nome, p.marca)));
  if (produtos.some((p) => doItem.has(p.id) && ocupadas.has(chaveProduto(nome, p.marca)))) return "duplicado";
  return produtos.map((p) => (doItem.has(p.id) ? { ...p, nome: nome.trim(), departamentoId } : p));
}

/** Categoria mais comum entre os produtos de nome igual ou parecido (um contém o outro, mín. 3 letras). */
export function sugerirDepartamento(
  produtos: ProdutoMercado[],
  nome: string
): { departamentoId: string; baseadoEm: string[] } | null {
  const alvo = chaveNome(nome);
  if (alvo.length < 3) return null;
  const parecidos = produtos.filter((p) => {
    const outro = chaveNome(p.nome);
    if (!p.departamentoId || outro.length < 3) return false;
    return outro === alvo || outro.includes(alvo) || alvo.includes(outro);
  });
  if (parecidos.length === 0) return null;
  const contagem = new Map<string, number>();
  for (const p of parecidos) contagem.set(p.departamentoId!, (contagem.get(p.departamentoId!) ?? 0) + 1);
  const [departamentoId] = [...contagem.entries()].sort((a, b) => b[1] - a[1])[0];
  const nomes = [...new Set(parecidos.filter((p) => p.departamentoId === departamentoId).map((p) => p.nome))];
  return { departamentoId, baseadoEm: nomes.slice(0, 3) };
}

/** Itens do catálogo cujo nome contém o texto; os que começam com ele vêm primeiro. */
export function buscarItensCatalogo(itens: ItemCatalogo[], texto: string, limite = 6): ItemCatalogo[] {
  const busca = chaveNome(texto);
  if (!busca) return [];
  return itens
    .filter((i) => i.chave.includes(busca))
    .sort(
      (a, b) =>
        Number(b.chave.startsWith(busca)) - Number(a.chave.startsWith(busca)) || a.nome.localeCompare(b.nome, "pt-BR")
    )
    .slice(0, limite);
}
