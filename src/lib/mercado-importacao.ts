import type {
  AjusteCompra,
  CompraMercado,
  EntradaCompraMercado,
  LinhaEntradaMercado,
  OrigemCompra,
  ProdutoMercado,
  UnidadeMedida,
} from "@/types";
import { calcularSubtotalItem, calcularTotalCompra } from "@/lib/mercado-precos";
import { chaveProduto, sugerirProdutosParecidos } from "@/lib/mercado-produtos";

export interface ImportacaoCompra {
  entrada: EntradaCompraMercado;
  totalPago?: number;
}

export interface ConferenciaImportacao {
  itensSemMarca: number[];
  produtosNovos: { indice: number; parecidos: ProdutoMercado[] }[];
  totalCalculado: number;
  divergenciaTotal: number | null;
  possivelDuplicada: CompraMercado | null;
}

type Resultado = { ok: true; importacao: ImportacaoCompra } | { ok: false; erro: string };
type Objeto = Record<string, unknown>;

const ORIGENS: OrigemCompra[] = ["ifood", "presencial", "outra"];
const UNIDADES: UnidadeMedida[] = ["g", "kg", "ml", "L", "un"];
const TOLERANCIA_TOTAL = 0.01;
const TOLERANCIA_DUPLICADA = 0.005;

function ehObjeto(v: unknown): v is Objeto {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function ehNumero(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function dataExiste(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const [ano, mes, dia] = texto.split("-").map(Number);
  const d = new Date(ano, mes - 1, dia);
  return d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia;
}

function lerLinha(bruto: unknown, n: number): LinhaEntradaMercado | string {
  const rotulo = `item ${n}`;
  if (!ehObjeto(bruto)) return `${rotulo}: formato inválido.`;
  if (typeof bruto.nome !== "string" || !bruto.nome.trim()) return `${rotulo}: "nome" é obrigatório.`;
  if (bruto.marca !== undefined && bruto.marca !== null && typeof bruto.marca !== "string") {
    return `${rotulo}: "marca" deve ser texto.`;
  }
  const emb = bruto.embalagem;
  if (!ehObjeto(emb) || !ehNumero(emb.valor) || !(emb.valor > 0)) {
    return `${rotulo}: "embalagem.valor" deve ser um número maior que zero (use ponto decimal).`;
  }
  if (!UNIDADES.includes(emb.unidade as UnidadeMedida)) {
    return `${rotulo}: "embalagem.unidade" deve ser g, kg, ml, L ou un.`;
  }
  if (!ehNumero(bruto.quantidade) || !(bruto.quantidade > 0)) {
    return `${rotulo}: "quantidade" deve ser um número maior que zero.`;
  }
  if (!ehNumero(bruto.precoPorEmbalagem) || bruto.precoPorEmbalagem < 0) {
    return `${rotulo}: "precoPorEmbalagem" deve ser um número (use ponto decimal, ex.: 4.5).`;
  }
  return {
    nome: bruto.nome.trim(),
    marca: typeof bruto.marca === "string" && bruto.marca.trim() ? bruto.marca.trim() : undefined,
    embalagem: { valor: emb.valor, unidade: emb.unidade as UnidadeMedida },
    quantidade: bruto.quantidade,
    precoPorEmbalagem: bruto.precoPorEmbalagem,
  };
}

function lerAjustes(bruto: unknown, campo: string): AjusteCompra[] | string {
  if (bruto === undefined || bruto === null) return [];
  if (!Array.isArray(bruto)) return `"${campo}" deve ser uma lista.`;
  const resultado: AjusteCompra[] = [];
  for (let i = 0; i < bruto.length; i++) {
    const a = bruto[i];
    if (!ehObjeto(a) || typeof a.descricao !== "string" || !ehNumero(a.valor) || a.valor < 0) {
      return `${campo} ${i + 1}: informe "descricao" (texto) e "valor" (número, use ponto decimal).`;
    }
    resultado.push({ descricao: a.descricao.trim(), valor: a.valor });
  }
  return resultado;
}

export function lerImportacaoJson(texto: string): Resultado {
  const inicio = texto.indexOf("{");
  const fim = texto.lastIndexOf("}");
  if (inicio === -1 || fim <= inicio) return { ok: false, erro: "Não encontrei um JSON no texto." };

  let bruto: unknown;
  try {
    bruto = JSON.parse(texto.slice(inicio, fim + 1));
  } catch {
    return { ok: false, erro: "O JSON está com erro de formato. Peça para a IA corrigir." };
  }
  if (!ehObjeto(bruto)) return { ok: false, erro: "O JSON precisa ser um objeto." };

  if (!ORIGENS.includes(bruto.origem as OrigemCompra)) {
    return { ok: false, erro: '"origem" deve ser ifood, presencial ou outra.' };
  }
  if (typeof bruto.data !== "string" || !dataExiste(bruto.data)) {
    return { ok: false, erro: '"data" deve ser uma data real no formato AAAA-MM-DD.' };
  }
  if (!Array.isArray(bruto.itens) || bruto.itens.length === 0) {
    return { ok: false, erro: '"itens" deve ter pelo menos um item.' };
  }

  const linhas: LinhaEntradaMercado[] = [];
  for (let i = 0; i < bruto.itens.length; i++) {
    const linha = lerLinha(bruto.itens[i], i + 1);
    if (typeof linha === "string") return { ok: false, erro: linha };
    linhas.push(linha);
  }

  const taxas = lerAjustes(bruto.taxas, "taxa");
  if (typeof taxas === "string") return { ok: false, erro: taxas };
  const descontos = lerAjustes(bruto.descontos, "desconto");
  if (typeof descontos === "string") return { ok: false, erro: descontos };

  if (bruto.totalPago !== undefined && bruto.totalPago !== null && !ehNumero(bruto.totalPago)) {
    return { ok: false, erro: '"totalPago" deve ser um número (use ponto decimal).' };
  }

  return {
    ok: true,
    importacao: {
      entrada: { data: bruto.data, origem: bruto.origem as OrigemCompra, linhas, taxas, descontos },
      totalPago: ehNumero(bruto.totalPago) ? bruto.totalPago : undefined,
    },
  };
}

export function conferirImportacao(
  importacao: ImportacaoCompra,
  produtos: ProdutoMercado[],
  compras: CompraMercado[]
): ConferenciaImportacao {
  const { entrada, totalPago } = importacao;
  const existentes = new Set(produtos.map((p) => chaveProduto(p.nome, p.marca)));
  const vistos = new Set<string>();

  const itensSemMarca: number[] = [];
  const produtosNovos: ConferenciaImportacao["produtosNovos"] = [];
  entrada.linhas.forEach((l, indice) => {
    if (!l.marca) itensSemMarca.push(indice);
    const chave = chaveProduto(l.nome, l.marca);
    if (existentes.has(chave) || vistos.has(chave)) return;
    vistos.add(chave);
    produtosNovos.push({ indice, parecidos: sugerirProdutosParecidos(produtos, l.nome) });
  });

  const totalCalculado =
    entrada.linhas.reduce((soma, l) => soma + calcularSubtotalItem(l), 0) +
    entrada.taxas.reduce((soma, t) => soma + t.valor, 0) -
    entrada.descontos.reduce((soma, d) => soma + d.valor, 0);

  const diferenca = totalPago === undefined ? 0 : totalPago - totalCalculado;
  const possivelDuplicada =
    compras.find(
      (c) =>
        c.origem === entrada.origem &&
        c.data === entrada.data &&
        Math.abs(calcularTotalCompra(c) - totalCalculado) < TOLERANCIA_DUPLICADA
    ) ?? null;

  return {
    itensSemMarca,
    produtosNovos,
    totalCalculado,
    divergenciaTotal: Math.abs(diferenca) > TOLERANCIA_TOTAL ? diferenca : null,
    possivelDuplicada,
  };
}

const EXEMPLO = {
  origem: "ifood",
  data: "2026-11-20",
  itens: [
    { nome: "Creme de leite", marca: "Mococa", embalagem: { valor: 200, unidade: "g" }, quantidade: 2, precoPorEmbalagem: 4.5 },
    { nome: "Tomate", marca: "", embalagem: { valor: 1.234, unidade: "kg" }, quantidade: 1, precoPorEmbalagem: 8.17 },
  ],
  taxas: [{ descricao: "Entrega", valor: 6.99 }],
  descontos: [{ descricao: "Cupom", valor: 5 }],
  totalPago: 19.16,
};

export function gerarInstrucoesIA(produtos: ProdutoMercado[]): string {
  const existentes = produtos.length
    ? produtos.map((p) => `- ${p.marca ? `${p.nome} — ${p.marca}` : p.nome}`).join("\n")
    : "(nenhum ainda)";
  return [
    "Converta o print da compra em JSON, respondendo só com o JSON.",
    "",
    "Formato:",
    JSON.stringify(EXEMPLO, null, 2),
    "",
    "Regras:",
    '- "origem": ifood, presencial ou outra. "data": AAAA-MM-DD.',
    '- "nome" é o produto genérico, sem a marca e sem o tamanho (ex.: "Creme de leite").',
    '- "marca" fica em campo próprio; deixe vazia ("") quando não aparecer no print.',
    '- "embalagem" é o tamanho de uma unidade vendida: valor numérico e unidade g, kg, ml, L ou un.',
    '- Produto vendido por peso: embalagem é o peso real, "quantidade" 1 e "precoPorEmbalagem" o valor pago.',
    '- "quantidade" é o número de embalagens; "precoPorEmbalagem" é o preço de UMA embalagem.',
    '- Taxas (entrega, serviço) em "taxas" e cupons em "descontos"; nunca dentro dos itens.',
    '- "totalPago" é o total final da compra, para conferência.',
    "- Números com ponto decimal (4.5), nunca com vírgula e nunca entre aspas.",
    "",
    "Produtos que já existem (use exatamente estes nomes e marcas quando for o mesmo produto):",
    existentes,
  ].join("\n");
}
