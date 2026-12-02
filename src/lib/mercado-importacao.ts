import type {
  AjusteCompra,
  CompraMercado,
  EntradaCompraMercado,
  LinhaEntradaMercado,
  OrigemCompra,
  ProdutoMercado,
  UnidadeMedida,
} from "@/types";
import { parseValorMoeda } from "@/lib/calculos";
import { dataExiste } from "@/lib/datas";
import { DEPARTAMENTOS_MERCADO, departamentoPorTexto, rotuloDepartamento } from "@/lib/departamentos-mercado";
import { deduzirPorPeso } from "@/lib/mercado-peso";
import { calcularSubtotalItem, calcularTotalCompra, dimensaoDaUnidade } from "@/lib/mercado-precos";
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

function lerNumero(v: unknown): number | undefined {
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
  if (typeof v !== "string") return undefined;
  const numero = parseValorMoeda(v);
  return Number.isNaN(numero) ? undefined : numero;
}

// Percorre o texto respeitando strings e devolve cada objeto de chaves balanceadas.
function objetosBalanceados(texto: string): string[] {
  const achados: string[] = [];
  let inicio = -1;
  let profundidade = 0;
  let emTexto = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (emTexto) {
      if (c === "\\") i++;
      else if (c === '"') emTexto = false;
    } else if (c === '"' && profundidade > 0) emTexto = true;
    else if (c === "{") {
      if (profundidade === 0) inicio = i;
      profundidade++;
    } else if (c === "}" && profundidade > 0) {
      profundidade--;
      if (profundidade === 0) achados.push(texto.slice(inicio, i + 1));
    }
  }
  return achados;
}

function lerJsonDoTexto(texto: string): unknown {
  const candidatos = objetosBalanceados(texto).map((c) => c.replace(/(:\s*-?\d+),(\d+)(?=\s*[,}\]\n\r])/g, "$1.$2"));
  let primeiro: unknown;
  for (const candidato of candidatos) {
    try {
      const objeto: unknown = JSON.parse(candidato);
      if (ehObjeto(objeto) && "itens" in objeto) return objeto;
      primeiro ??= objeto;
    } catch {
      continue;
    }
  }
  return primeiro;
}

function lerLinha(bruto: unknown, n: number): LinhaEntradaMercado | string {
  const rotulo = `item ${n}`;
  if (!ehObjeto(bruto)) return `${rotulo}: formato inválido.`;
  if (typeof bruto.nome !== "string" || !bruto.nome.trim()) return `${rotulo}: "nome" é obrigatório.`;
  if (bruto.marca !== undefined && bruto.marca !== null && typeof bruto.marca !== "string") {
    return `${rotulo}: "marca" deve ser texto.`;
  }
  const emb = ehObjeto(bruto.embalagem) ? bruto.embalagem : undefined;
  const valor = lerNumero(emb?.valor);
  if (!emb || valor === undefined || !(valor > 0)) {
    return `${rotulo}: "embalagem.valor" deve ser um número maior que zero.`;
  }
  if (!UNIDADES.includes(emb.unidade as UnidadeMedida)) {
    return `${rotulo}: "embalagem.unidade" deve ser g, kg, ml, L ou un.`;
  }
  const quantidade = lerNumero(bruto.quantidade);
  if (quantidade === undefined || !(quantidade > 0)) {
    return `${rotulo}: "quantidade" deve ser um número maior que zero.`;
  }
  const unidade = emb.unidade as UnidadeMedida;
  const precoPorKg = lerNumero(bruto.precoPorKg);
  let preco = lerNumero(bruto.precoPorEmbalagem);
  if (preco === undefined && precoPorKg !== undefined) {
    if (dimensaoDaUnidade(unidade) !== "massa" || !(precoPorKg > 0)) {
      return `${rotulo}: "precoPorKg" só vale para embalagem em g ou kg e deve ser maior que zero.`;
    }
    preco = deduzirPorPeso({ peso: valor, precoPorBase: precoPorKg }, unidade)?.total;
  }
  if (preco === undefined || preco < 0) {
    return `${rotulo}: "precoPorEmbalagem" deve ser um número, ex.: 4.5 ou 4,5.`;
  }
  const porPeso = precoPorKg !== undefined || (unidade === "kg" && quantidade === 1 && !Number.isInteger(valor));
  return {
    nome: bruto.nome.trim(),
    marca: typeof bruto.marca === "string" && bruto.marca.trim() ? bruto.marca.trim() : undefined,
    departamentoId: departamentoPorTexto(bruto.categoria),
    embalagem: { valor, unidade: emb.unidade as UnidadeMedida },
    quantidade,
    precoPorEmbalagem: preco,
    ...(porPeso ? { vendidoPorPeso: true } : {}),
  };
}

function lerAjustes(bruto: unknown, campo: string): AjusteCompra[] | string {
  if (bruto === undefined || bruto === null) return [];
  if (!Array.isArray(bruto)) return `"${campo}" deve ser uma lista.`;
  const resultado: AjusteCompra[] = [];
  for (let i = 0; i < bruto.length; i++) {
    const a = bruto[i];
    const valor = ehObjeto(a) ? lerNumero(a.valor) : undefined;
    if (!ehObjeto(a) || typeof a.descricao !== "string" || valor === undefined || valor < 0) {
      return `${campo} ${i + 1}: informe "descricao" (texto) e "valor" (número).`;
    }
    resultado.push({ descricao: a.descricao.trim(), valor });
  }
  return resultado;
}

export function lerImportacaoJson(texto: string): Resultado {
  if (!texto.includes("{")) return { ok: false, erro: "Não encontrei um JSON no texto." };
  const bruto = lerJsonDoTexto(texto);
  if (bruto === undefined) return { ok: false, erro: "O JSON está com erro de formato. Peça para a IA corrigir." };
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

  const informado = bruto.totalPago !== undefined && bruto.totalPago !== null;
  const totalPago = informado ? lerNumero(bruto.totalPago) : undefined;
  if (informado && totalPago === undefined) return { ok: false, erro: '"totalPago" deve ser um número.' };

  return {
    ok: true,
    importacao: {
      entrada: { data: bruto.data, origem: bruto.origem as OrigemCompra, linhas, taxas, descontos },
      totalPago,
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
    { nome: "Creme de leite", marca: "Mococa", categoria: "Frios e Laticínios", embalagem: { valor: 200, unidade: "g" }, quantidade: 2, precoPorEmbalagem: 4.5 },
    { nome: "Tomate", marca: "", categoria: "Hortifrúti", embalagem: { valor: 1.234, unidade: "kg" }, quantidade: 1, precoPorEmbalagem: 8.17 },
  ],
  taxas: [{ descricao: "Entrega", valor: 6.99 }],
  descontos: [{ descricao: "Cupom", valor: 5 }],
  totalPago: 19.16,
};

export function gerarInstrucoesIA(produtos: ProdutoMercado[]): string {
  const existentes = produtos.length
    ? produtos
        .map((p) => `- ${p.marca ? `${p.nome} — ${p.marca}` : p.nome}${p.departamentoId ? ` (${rotuloDepartamento(p.departamentoId)})` : ""}`)
        .join("\n")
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
    `- "categoria" é opcional; escolha uma destas ou deixe vazia: ${DEPARTAMENTOS_MERCADO.map((d) => d.rotulo).join(", ")}.`,
    '- "embalagem" é o tamanho de uma unidade vendida: valor numérico e unidade g, kg, ml, L ou un.',
    '- Produto vendido por peso: embalagem é o peso real, "quantidade" 1 e "precoPorEmbalagem" o valor pago.',
    '- Se a nota mostrar só o preço por kg, informe "precoPorKg" no lugar de "precoPorEmbalagem" (o app calcula o total).',
    '- "quantidade" é o número de embalagens; "precoPorEmbalagem" é o preço de UMA embalagem.',
    '- Taxas (entrega, serviço) em "taxas" e cupons em "descontos"; nunca dentro dos itens.',
    '- "totalPago" é o total final da compra, para conferência.',
    "- Números sem aspas e com ponto decimal (4.5).",
    "",
    "Produtos que já existem (use exatamente estes nomes e marcas quando for o mesmo produto):",
    existentes,
  ].join("\n");
}
