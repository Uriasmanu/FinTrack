import type { CompraMercado, Embalagem, ItemMercado, LinhaEntradaMercado, ProdutoMercado } from "@/types";

export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function chaveNome(nome: string): string {
  return normalizarTexto(nome);
}

export function chaveProduto(nome: string, marca?: string): string {
  return `${normalizarTexto(nome)}|${normalizarTexto(marca ?? "")}`;
}

function marcaLimpa(marca?: string): string | undefined {
  const limpa = marca?.trim();
  return limpa ? limpa : undefined;
}

export function resolverProdutos(
  produtos: ProdutoMercado[],
  linhas: LinhaEntradaMercado[],
  novoId: () => string
): { produtos: ProdutoMercado[]; itens: ItemMercado[] } {
  const lista = [...produtos];
  const porChave = new Map(lista.map((p) => [chaveProduto(p.nome, p.marca), p]));
  const itens: ItemMercado[] = [];

  for (const l of linhas) {
    const chave = chaveProduto(l.nome, l.marca);
    let produto = porChave.get(chave);
    if (!produto) {
      produto = { id: novoId(), nome: l.nome.trim(), marca: marcaLimpa(l.marca) };
      if (l.departamentoId) produto.departamentoId = l.departamentoId;
      if (l.vendidoPorPeso) produto.vendidoPorPeso = true;
      porChave.set(chave, produto);
      lista.push(produto);
    } else {
      const mudaDepartamento = !!l.departamentoId && produto.departamentoId !== l.departamentoId;
      const mudaPeso = l.vendidoPorPeso !== undefined && (produto.vendidoPorPeso === true) !== l.vendidoPorPeso;
      if (mudaDepartamento || mudaPeso) {
        const { vendidoPorPeso: _antigo, ...resto } = produto;
        const porPeso = l.vendidoPorPeso ?? produto.vendidoPorPeso === true;
        const atualizado: ProdutoMercado = {
          ...resto,
          ...(mudaDepartamento ? { departamentoId: l.departamentoId } : {}),
          ...(porPeso ? { vendidoPorPeso: true as const } : {}),
        };
        lista[lista.indexOf(produto)] = atualizado;
        porChave.set(chave, atualizado);
        produto = atualizado;
      }
    }
    itens.push({
      id: novoId(),
      produtoId: produto.id,
      embalagem: l.embalagem,
      quantidade: l.quantidade,
      precoPorEmbalagem: l.precoPorEmbalagem,
      ...(l.sobra && l.sobra > 0 ? { sobra: l.sobra } : {}),
    });
  }
  return { produtos: lista, itens };
}

/** Produto que já tem departamento no catálogo mantém o dele, ignorando o que veio da IA. */
export function aplicarCatalogoNasLinhas(linhas: LinhaEntradaMercado[], produtos: ProdutoMercado[]): LinhaEntradaMercado[] {
  const porChave = new Map(produtos.map((p) => [chaveProduto(p.nome, p.marca), p]));
  return linhas.map((l) => {
    const doCatalogo = porChave.get(chaveProduto(l.nome, l.marca))?.departamentoId;
    return doCatalogo ? { ...l, departamentoId: doCatalogo } : l;
  });
}

export function renomearProduto(
  produtos: ProdutoMercado[],
  id: string,
  nome: string,
  marca?: string,
  departamentoId?: string
): ProdutoMercado[] | "duplicado" {
  const chave = chaveProduto(nome, marca);
  if (produtos.some((p) => p.id !== id && chaveProduto(p.nome, p.marca) === chave)) return "duplicado";
  return produtos.map((p) => (p.id === id ? { ...p, nome: nome.trim(), marca: marcaLimpa(marca), departamentoId } : p));
}

export function mesclarProdutos(
  produtos: ProdutoMercado[],
  compras: CompraMercado[],
  manterId: string,
  absorverId: string
): { produtos: ProdutoMercado[]; compras: CompraMercado[] } {
  const existem = produtos.some((p) => p.id === manterId) && produtos.some((p) => p.id === absorverId);
  if (manterId === absorverId || !existem) return { produtos, compras };
  return {
    produtos: produtos.filter((p) => p.id !== absorverId),
    compras: compras.map((c) => ({
      ...c,
      itens: c.itens.map((i) => (i.produtoId === absorverId ? { ...i, produtoId: manterId } : i)),
    })),
  };
}

export function removerProdutosSemCompra(produtos: ProdutoMercado[], compras: CompraMercado[]): ProdutoMercado[] {
  const usados = new Set(compras.flatMap((c) => c.itens.map((i) => i.produtoId)));
  return produtos.filter((p) => usados.has(p.id) || p.repoeRegularmente === true);
}

/** Remove apenas se o Produto não aparece em nenhuma Compra de Mercado; senão, não faz nada. */
export function removerProdutoCatalogo(produtos: ProdutoMercado[], compras: CompraMercado[], id: string): ProdutoMercado[] {
  const usado = compras.some((c) => c.itens.some((i) => i.produtoId === id));
  if (usado) return produtos;
  return produtos.filter((p) => p.id !== id);
}

export function adicionarProdutoCatalogo(
  produtos: ProdutoMercado[],
  dados: { nome: string; marca?: string; departamentoId?: string },
  novoId: () => string
): ProdutoMercado[] | "duplicado" {
  const chave = chaveProduto(dados.nome, dados.marca);
  if (produtos.some((p) => chaveProduto(p.nome, p.marca) === chave)) return "duplicado";
  const produto: ProdutoMercado = { id: novoId(), nome: dados.nome.trim(), repoeRegularmente: true };
  const marca = marcaLimpa(dados.marca);
  if (marca) produto.marca = marca;
  if (dados.departamentoId) produto.departamentoId = dados.departamentoId;
  return [...produtos, produto];
}

export function definirRepoeRegularmente(produtos: ProdutoMercado[], id: string, ativo: boolean): ProdutoMercado[] {
  return produtos.map((p) => {
    if (p.id !== id) return p;
    if (!ativo) {
      const { repoeRegularmente: _descartado, ...resto } = p;
      return resto;
    }
    return { ...p, repoeRegularmente: true as const };
  });
}

export function definirQuantidadeCostumeira(
  produtos: ProdutoMercado[],
  id: string,
  quantidade: ProdutoMercado["quantidadeCostumeira"] | undefined
): ProdutoMercado[] {
  return produtos.map((p) => {
    if (p.id !== id) return p;
    if (!quantidade) {
      const { quantidadeCostumeira: _descartada, ...resto } = p;
      return resto;
    }
    return { ...p, quantidadeCostumeira: quantidade };
  });
}

export function buscarProdutos(produtos: ProdutoMercado[], texto: string, limite = 8): ProdutoMercado[] {
  const busca = normalizarTexto(texto);
  if (!busca) return [];
  return produtos
    .filter((p) => normalizarTexto(p.nome).includes(busca))
    .sort((a, b) => {
      const prefixoA = normalizarTexto(a.nome).startsWith(busca) ? 0 : 1;
      const prefixoB = normalizarTexto(b.nome).startsWith(busca) ? 0 : 1;
      return prefixoA - prefixoB || a.nome.localeCompare(b.nome, "pt-BR");
    })
    .slice(0, limite);
}

export function sugerirProdutosParecidos(produtos: ProdutoMercado[], nome: string): ProdutoMercado[] {
  const alvo = chaveNome(nome);
  return produtos.filter((p) => {
    const outro = chaveNome(p.nome);
    if (outro === alvo) return false;
    const [curto, longo] = alvo.length <= outro.length ? [alvo, outro] : [outro, alvo];
    return curto.length >= 3 && longo.includes(curto);
  });
}

export function ultimoItemComprado(produtoId: string, compras: CompraMercado[]): ItemMercado | null {
  const ordenadas = [...compras].sort((a, b) => a.data.localeCompare(b.data) || a.criadoEm.localeCompare(b.criadoEm));
  for (let i = ordenadas.length - 1; i >= 0; i--) {
    const itens = ordenadas[i].itens.filter((x) => x.produtoId === produtoId);
    if (itens.length > 0) return itens[itens.length - 1];
  }
  return null;
}

export function ultimaEmbalagem(produtoId: string, compras: CompraMercado[]): Embalagem | null {
  return ultimoItemComprado(produtoId, compras)?.embalagem ?? null;
}
