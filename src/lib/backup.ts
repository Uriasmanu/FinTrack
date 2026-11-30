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
    comprasMercado: lista<DadosApp["comprasMercado"][number]>(bruto.comprasMercado).map((c) => ({
      ...c,
      itens: Array.isArray(c.itens) ? c.itens : [],
    })),
    catalogoMercado: lista(bruto.catalogoMercado),
    config: {
      ...padrao,
      ...config,
      multiplicadores: normalizarMultiplicadores(padrao.multiplicadores, config.multiplicadores),
    },
  };
}
