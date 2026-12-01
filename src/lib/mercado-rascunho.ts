import type { EntradaCompraMercado, OrigemCompra, UnidadeMedida } from "@/types";
import { parseValorMoeda } from "@/lib/calculos";

export interface LinhaRascunho {
  nome: string;
  marca: string;
  departamentoId?: string;
  sobra?: string;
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
  return { nome: "", marca: "", embalagemValor: "", unidade: "un", quantidade: "1", preco: "" };
}

export function rascunhoVazio(hoje: string): RascunhoCompra {
  return { origem: "presencial", data: hoje, linhas: [linhaRascunhoVazia()], taxas: [], descontos: [], observacoes: "" };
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

export function converterRascunho(r: RascunhoCompra): { entrada: EntradaCompraMercado | null; erros: string[] } {
  const erros: string[] = [];
  const linhas: EntradaCompraMercado["linhas"] = [];

  r.linhas.forEach((l, i) => {
    const emBranco = !l.nome.trim() && !l.marca.trim() && !l.embalagemValor.trim() && !l.preco.trim();
    if (emBranco) return;
    const prefixo = `Linha ${i + 1}:`;
    const valor = parseValorMoeda(l.embalagemValor);
    const quantidade = parseValorMoeda(l.quantidade);
    const preco = parseValorMoeda(l.preco);
    const problemas: string[] = [];
    if (!l.nome.trim()) problemas.push("informe o nome");
    if (!(valor > 0)) problemas.push("tamanho da embalagem inválido");
    if (!(quantidade > 0)) problemas.push("quantidade inválida");
    if (!(preco >= 0)) problemas.push("preço inválido");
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
      observacoes: r.observacoes.trim() || undefined,
    },
    erros: [],
  };
}

/** Soma só o que já está preenchido certo; `completo` é falso se alguma linha ou ajuste tem erro. */
export function totalDoRascunho(r: RascunhoCompra): { total: number; completo: boolean } {
  let total = 0;
  let completo = true;
  for (const l of r.linhas) {
    if (!l.nome.trim() && !l.marca.trim() && !l.embalagemValor.trim() && !l.preco.trim()) continue;
    const quantidade = parseValorMoeda(l.quantidade);
    const preco = parseValorMoeda(l.preco);
    if (!l.nome.trim() || !(parseValorMoeda(l.embalagemValor) > 0) || !(quantidade > 0) || !(preco >= 0)) {
      completo = false;
      continue;
    }
    total += quantidade * preco;
  }
  for (const [lista, sinal] of [[r.taxas, 1], [r.descontos, -1]] as const) {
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
      preco: texto(l.precoPorEmbalagem),
    })),
    taxas: entrada.taxas.map((t) => ({ descricao: t.descricao, valor: texto(t.valor) })),
    descontos: entrada.descontos.map((d) => ({ descricao: d.descricao, valor: texto(d.valor) })),
    observacoes: entrada.observacoes ?? "",
  };
}
