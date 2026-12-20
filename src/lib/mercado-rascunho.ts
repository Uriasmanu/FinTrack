import type { EntradaCompraMercado, ItemMercado, OrigemCompra, ProdutoMercado, UnidadeMedida } from "@/types";
import { parseValorMoeda } from "@/lib/calculos";
import { chaveProduto } from "@/lib/mercado-produtos";
import { deduzirPorPeso, podeVenderPorPeso } from "@/lib/mercado-peso";

export interface LinhaRascunho {
  nome: string;
  marca: string;
  departamentoId?: string;
  sobra?: string;
  /** Vendido por peso: a linha usa peso, preço por kg e total, com quantidade 1. */
  porPeso?: boolean;
  /** Já está no carrinho do mercado; só a Lista de Compras usa. */
  pego?: boolean;
  precoPorBase?: string;
  embalagemValor: string;
  unidade: UnidadeMedida;
  quantidade: string;
  preco: string;
}

export interface AjusteRascunho {
  descricao: string;
  valor: string;
}

export interface RascunhoCompra {
  origem: OrigemCompra;
  data: string;
  linhas: LinhaRascunho[];
  taxas: AjusteRascunho[];
  descontos: AjusteRascunho[];
  observacoes: string;
}

const ORIGENS: OrigemCompra[] = ["ifood", "presencial", "outra"];
const UNIDADES: UnidadeMedida[] = ["g", "kg", "ml", "L", "un"];

export function linhaRascunhoVazia(): LinhaRascunho {
  return {
    nome: "",
    marca: "",
    embalagemValor: "",
    unidade: "un",
    quantidade: "1",
    preco: ""
  };
}

export function rascunhoVazio(hoje: string): RascunhoCompra {
  return {
    origem: "presencial",
    data: hoje,
    linhas: [linhaRascunhoVazia()],
    taxas: [],
    descontos: [],
    observacoes: ""
  };
}

function ehObjeto(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function linhaValida(l: unknown): l is LinhaRascunho {
  return (
    ehObjeto(l) &&
    typeof l.nome === "string" &&
    typeof l.marca === "string" &&
    typeof l.embalagemValor === "string" &&
    typeof l.quantidade === "string" &&
    typeof l.preco === "string" &&
    UNIDADES.includes(l.unidade as UnidadeMedida)
  );
}

function opcional(texto: string | undefined): number | undefined {
  return texto?.trim() ? parseValorMoeda(texto) : undefined;
}

/** Linha por peso: deduz o que faltar entre peso, preço por kg e total; null se faltar informação. */
export function resolverLinhaPorPeso(l: LinhaRascunho) {
  return deduzirPorPeso(
    {
      peso: opcional(l.embalagemValor),
      precoPorBase: opcional(l.precoPorBase),
      total: opcional(l.preco)
    },
    l.unidade
  );
}

function ehPorPeso(l: LinhaRascunho): boolean {
  return l.porPeso === true && podeVenderPorPeso(l.unidade);
}

export function linhaEmBranco(l: LinhaRascunho): boolean {
  return !l.nome.trim() && !l.marca.trim() && !l.embalagemValor.trim() && !l.preco.trim() && !l.precoPorBase?.trim();
}

function ajusteValido(a: unknown): a is AjusteRascunho {
  return ehObjeto(a) && typeof a.descricao === "string" && typeof a.valor === "string";
}

export function lerRascunho(texto: string | undefined): RascunhoCompra | null {
  if (!texto) return null;
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    return null;
  }
  if (!ehObjeto(bruto)) return null;
  if (!ORIGENS.includes(bruto.origem as OrigemCompra) || typeof bruto.data !== "string") return null;
  if (typeof bruto.observacoes !== "string") return null;
  if (!Array.isArray(bruto.linhas) || !bruto.linhas.every(linhaValida)) return null;
  if (!Array.isArray(bruto.taxas) || !bruto.taxas.every(ajusteValido)) return null;
  if (!Array.isArray(bruto.descontos) || !bruto.descontos.every(ajusteValido)) return null;
  return bruto as unknown as RascunhoCompra;
}

function converterAjustes(lista: AjusteRascunho[], rotulo: string, erros: string[]) {
  const resultado: { descricao: string; valor: number }[] = [];
  lista.forEach((a, i) => {
    if (!a.descricao.trim() && !a.valor.trim()) return;
    const valor = parseValorMoeda(a.valor);
    if (!(valor >= 0)) {
      erros.push(`${rotulo} ${i + 1}: valor inválido.`);
      return;
    }
    resultado.push({ descricao: a.descricao.trim(), valor });
  });
  return resultado;
}

export function converterRascunho(r: RascunhoCompra): {
  entrada: EntradaCompraMercado | null;
  erros: string[];
} {
  const erros: string[] = [];
  const linhas: EntradaCompraMercado["linhas"] = [];

  r.linhas.forEach((l, i) => {
    if (linhaEmBranco(l)) return;
    const prefixo = `Linha ${i + 1}:`;
    const porPeso = ehPorPeso(l) ? resolverLinhaPorPeso(l) : null;
    const valor = porPeso ? porPeso.peso : parseValorMoeda(l.embalagemValor);
    const quantidade = ehPorPeso(l) ? 1 : parseValorMoeda(l.quantidade);
    const preco = porPeso ? porPeso.total : parseValorMoeda(l.preco);
    const problemas: string[] = [];
    if (!l.nome.trim()) problemas.push("informe o nome");
    if (ehPorPeso(l) && !porPeso) problemas.push("informe dois entre peso, preço por kg e total");
    else {
      if (!(valor > 0)) problemas.push("tamanho da embalagem inválido");
      if (!(quantidade > 0)) problemas.push("quantidade inválida");
      if (!(preco >= 0)) problemas.push("preço inválido");
    }
    const sobra = l.sobra?.trim() ? parseValorMoeda(l.sobra) : 0;
    if (!(sobra >= 0)) problemas.push("sobra inválida");
    if (problemas.length > 0) {
      erros.push(`${prefixo} ${problemas.join(", ")}.`);
      return;
    }
    linhas.push({
      nome: l.nome.trim(),
      marca: l.marca.trim() || undefined,
      departamentoId: l.departamentoId || undefined,
      embalagem: { valor, unidade: l.unidade },
      quantidade,
      precoPorEmbalagem: preco,
      sobra: sobra > 0 ? sobra : undefined,
      ...(l.porPeso !== undefined ? { vendidoPorPeso: ehPorPeso(l) } : {})
    });
  });

  const taxas = converterAjustes(r.taxas, "Taxa", erros);
  const descontos = converterAjustes(r.descontos, "Desconto", erros);
  if (linhas.length === 0 && erros.length === 0) erros.push("Adicione pelo menos um item.");
  if (erros.length > 0) return { entrada: null, erros };

  return {
    entrada: {
      data: r.data,
      origem: r.origem,
      linhas,
      taxas,
      descontos,
      observacoes: r.observacoes.trim() || undefined
    },
    erros: []
  };
}

/** Soma só o que já está preenchido certo; `completo` é falso se alguma linha ou ajuste tem erro. */
export function totalDoRascunho(r: RascunhoCompra): {
  total: number;
  completo: boolean;
} {
  let total = 0;
  let completo = true;
  for (const l of r.linhas) {
    if (linhaEmBranco(l)) continue;
    if (ehPorPeso(l)) {
      const porPeso = resolverLinhaPorPeso(l);
      if (!l.nome.trim() || !porPeso) completo = false;
      else total += porPeso.total;
      continue;
    }
    const quantidade = parseValorMoeda(l.quantidade);
    const preco = parseValorMoeda(l.preco);
    if (!l.nome.trim() || !(parseValorMoeda(l.embalagemValor) > 0) || !(quantidade > 0) || !(preco >= 0)) {
      completo = false;
      continue;
    }
    total += quantidade * preco;
  }
  for (const [lista, sinal] of [
    [r.taxas, 1],
    [r.descontos, -1]
  ] as const) {
    for (const a of lista) {
      if (!a.descricao.trim() && !a.valor.trim()) continue;
      const valor = parseValorMoeda(a.valor);
      if (valor >= 0) total += sinal * valor;
      else completo = false;
    }
  }
  return { total, completo };
}

function texto(numero: number): string {
  return String(numero).replace(".", ",");
}

/** Linha nova de uma Rodada de Compra para um Produto do catálogo: usa o último item comprado, ou a quantidade costumeira se ainda não houver histórico. */
export function linhaRascunhoDoProduto(produto: ProdutoMercado, ultimo: ItemMercado | null): LinhaRascunho {
  const base = {
    nome: produto.nome,
    marca: produto.marca ?? "",
    ...(produto.departamentoId ? { departamentoId: produto.departamentoId } : {})
  };
  if (ultimo) {
    return {
      ...base,
      embalagemValor: texto(ultimo.embalagem.valor),
      unidade: ultimo.embalagem.unidade,
      quantidade: texto(ultimo.quantidade),
      preco: texto(ultimo.precoPorEmbalagem)
    };
  }
  return {
    ...base,
    embalagemValor: "",
    unidade: produto.quantidadeCostumeira?.unidade ?? "un",
    quantidade: produto.quantidadeCostumeira?.valor ?? "1",
    preco: ""
  };
}

/** Já tem uma linha desse Produto na Rodada de Compra em andamento. */
export function produtoSelecionadoNoRascunho(produto: ProdutoMercado, r: RascunhoCompra): boolean {
  const chave = chaveProduto(produto.nome, produto.marca);
  return r.linhas.some((l) => chaveProduto(l.nome, l.marca) === chave);
}

/** Adiciona o Produto à Rodada de Compra em andamento, descartando linhas em branco; não duplica. */
export function adicionarProdutoAoRascunho(
  r: RascunhoCompra,
  produto: ProdutoMercado,
  ultimo: ItemMercado | null
): RascunhoCompra {
  if (produtoSelecionadoNoRascunho(produto, r)) return r;
  const linhas = r.linhas.filter((l) => !linhaEmBranco(l));
  return { ...r, linhas: [...linhas, linhaRascunhoDoProduto(produto, ultimo)] };
}

/** Tira o Produto da Rodada de Compra em andamento; o catálogo (Repõe Regularmente) não muda. */
export function removerProdutoDoRascunho(
  r: RascunhoCompra,
  produto: Pick<ProdutoMercado, "nome" | "marca">
): RascunhoCompra {
  const chave = chaveProduto(produto.nome, produto.marca);
  return {
    ...r,
    linhas: r.linhas.filter((l) => chaveProduto(l.nome, l.marca) !== chave)
  };
}

export function rascunhoDeCompra(entrada: EntradaCompraMercado): RascunhoCompra {
  return {
    origem: entrada.origem,
    data: entrada.data,
    linhas: entrada.linhas.map((l) => ({
      nome: l.nome,
      marca: l.marca ?? "",
      ...(l.departamentoId ? { departamentoId: l.departamentoId } : {}),
      ...(l.sobra ? { sobra: texto(l.sobra) } : {}),
      embalagemValor: texto(l.embalagem.valor),
      unidade: l.embalagem.unidade,
      quantidade: texto(l.quantidade),
      preco: texto(l.precoPorEmbalagem)
    })),
    taxas: entrada.taxas.map((t) => ({
      descricao: t.descricao,
      valor: texto(t.valor)
    })),
    descontos: entrada.descontos.map((d) => ({
      descricao: d.descricao,
      valor: texto(d.valor)
    })),
    observacoes: entrada.observacoes ?? ""
  };
}

function mapearLinhaDoProduto(
  r: RascunhoCompra,
  produto: Pick<ProdutoMercado, "nome" | "marca">,
  f: (l: LinhaRascunho) => LinhaRascunho
): RascunhoCompra {
  const chave = chaveProduto(produto.nome, produto.marca);
  return {
    ...r,
    linhas: r.linhas.map((l) => (chaveProduto(l.nome, l.marca) === chave ? f(l) : l))
  };
}

export function definirLinhaPega(
  r: RascunhoCompra,
  produto: Pick<ProdutoMercado, "nome" | "marca">,
  pego: boolean
): RascunhoCompra {
  return mapearLinhaDoProduto(r, produto, (l) => {
    const { pego: _antigo, ...resto } = l;
    return pego ? { ...resto, pego: true } : resto;
  });
}

export function definirPrecoDaLinha(
  r: RascunhoCompra,
  produto: Pick<ProdutoMercado, "nome" | "marca">,
  preco: string
): RascunhoCompra {
  return mapearLinhaDoProduto(r, produto, (l) => ({ ...l, preco }));
}

/** Soma `delta` à quantidade, nunca abaixo de 1. */
export function ajustarQuantidadeDaLinha(
  r: RascunhoCompra,
  produto: Pick<ProdutoMercado, "nome" | "marca">,
  delta: number
): RascunhoCompra {
  return mapearLinhaDoProduto(r, produto, (l) => {
    const atual = parseValorMoeda(l.quantidade);
    return {
      ...l,
      quantidade: texto(Math.max(1, (atual > 0 ? atual : 1) + delta))
    };
  });
}
