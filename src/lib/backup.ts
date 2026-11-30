import type { DadosApp } from "@/types";
import { obterConfigDefault } from "@/data/defaults";

type Objeto = Record<string, unknown>;

function ehObjeto(valor: unknown): valor is Objeto {
  return !!valor && typeof valor === "object" && !Array.isArray(valor);
}

function lista<T>(valor: unknown): T[] {
  return Array.isArray(valor) ? (valor.filter(ehObjeto) as unknown as T[]) : [];
}

function normalizarMultiplicadores(
  padrao: DadosApp["config"]["multiplicadores"],
  bruto: unknown
): DadosApp["config"]["multiplicadores"] {
  const origem = ehObjeto(bruto) ? bruto : {};
  const resultado = { ...padrao };
  for (const chave of Object.keys(padrao) as (keyof typeof padrao)[]) {
    const valor = origem[chave];
    if (typeof valor === "number" && Number.isFinite(valor)) resultado[chave] = valor;
  }
  return resultado;
}

const ORIGENS = ["ifood", "presencial", "outra"];
const UNIDADES = ["g", "kg", "ml", "L", "un"];

function ehNumeroFinito(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function itemMercadoValido(i: unknown): boolean {
  if (!ehObjeto(i) || typeof i.id !== "string" || typeof i.produtoId !== "string") return false;
  const emb = i.embalagem;
  return (
    ehObjeto(emb) &&
    ehNumeroFinito(emb.valor) &&
    emb.valor > 0 &&
    UNIDADES.includes(emb.unidade as string) &&
    ehNumeroFinito(i.quantidade) &&
    i.quantidade > 0 &&
    ehNumeroFinito(i.precoPorEmbalagem) &&
    i.precoPorEmbalagem >= 0
  );
}

function ajustesValidos(bruto: unknown): never[] {
  if (!Array.isArray(bruto)) return [];
  return bruto.filter(
    (a) => ehObjeto(a) && typeof a.descricao === "string" && ehNumeroFinito(a.valor) && a.valor >= 0
  ) as never[];
}

function normalizarProduto(p: Objeto): DadosApp["produtosMercado"][number] | null {
  if (typeof p.id !== "string" || typeof p.nome !== "string" || !p.nome.trim()) return null;
  return typeof p.marca === "string" ? { id: p.id, nome: p.nome, marca: p.marca } : { id: p.id, nome: p.nome };
}

// Compra com item sem produtoId e embalagem é do formato antigo (ou inválida) e é descartada.
function normalizarCompra(c: Objeto): DadosApp["comprasMercado"][number] | null {
  if (typeof c.id !== "string" || typeof c.data !== "string") return null;
  if (!Array.isArray(c.itens) || c.itens.length === 0 || !c.itens.every(itemMercadoValido)) return null;
  return {
    ...(c as unknown as DadosApp["comprasMercado"][number]),
    origem: ORIGENS.includes(c.origem as string) ? (c.origem as "ifood") : "outra",
    taxas: ajustesValidos(c.taxas),
    descontos: ajustesValidos(c.descontos),
    criadoEm: typeof c.criadoEm === "string" ? c.criadoEm : `${c.data}T00:00:00.000Z`,
  };
}

/** Separa "nada armazenado" de "armazenado mas ilegível", para não apagar o segundo em silêncio. */
export function lerArmazenado(texto: string | undefined): { dados: DadosApp | null; corrompido: boolean } {
  if (!texto) return { dados: null, corrompido: false };
  const dados = parseBackup(texto);
  return { dados, corrompido: dados === null };
}

/** Devolve null se o texto não for um backup válido; chaves desconhecidas são descartadas. */
export function parseBackup(json: string): DadosApp | null {
  let bruto: unknown;
  try {
    bruto = JSON.parse(json);
  } catch {
    return null;
  }
  if (!ehObjeto(bruto) || !Array.isArray(bruto.transacoes)) return null;

  const padrao = obterConfigDefault();
  const config = (ehObjeto(bruto.config) ? bruto.config : {}) as Partial<DadosApp["config"]>;

  return {
    transacoes: lista(bruto.transacoes),
    categorias: lista(bruto.categorias),
    contas: lista(bruto.contas),
    cartoes: lista(bruto.cartoes),
    metas: lista<DadosApp["metas"][number]>(bruto.metas).map((m) => ({
      ...m,
      receitasBase: Array.isArray(m.receitasBase) ? m.receitasBase : [],
    })),
    ativosFii: lista(bruto.ativosFii),
    produtosMercado: lista<Objeto>(bruto.produtosMercado).flatMap((p) => {
      const produto = normalizarProduto(p);
      return produto ? [produto] : [];
    }),
    comprasMercado: lista<Objeto>(bruto.comprasMercado).flatMap((c) => {
      const compra = normalizarCompra(c);
      return compra ? [compra] : [];
    }),
    config: {
      ...padrao,
      ...config,
      multiplicadores: normalizarMultiplicadores(padrao.multiplicadores, config.multiplicadores),
    },
  };
}
