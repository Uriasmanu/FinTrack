import { normalizarTexto } from "@/lib/mercado-produtos";

export const DEPARTAMENTOS_MERCADO = [
  { id: "mercearia", rotulo: "Mercearia" },
  { id: "graos-cereais", rotulo: "Grãos e Cereais" },
  { id: "carnes-peixes", rotulo: "Carnes e Peixes" },
  { id: "frios-laticinios", rotulo: "Frios e Laticínios" },
  { id: "hortifruti", rotulo: "Hortifrúti" },
  { id: "padaria-biscoitos", rotulo: "Padaria e Biscoitos" },
  { id: "doces-besteiras", rotulo: "Doces e Besteiras" },
  { id: "bebidas", rotulo: "Bebidas" },
  { id: "limpeza", rotulo: "Limpeza" },
  { id: "higiene-pessoal", rotulo: "Higiene Pessoal" },
  { id: "bazar-utilidades", rotulo: "Bazar e Utilidades" },
  { id: "pet-outros", rotulo: "Pet e Outros" },
] as const;

export const ROTULO_SEM_DEPARTAMENTO = "Sem categoria";

export function departamentoValido(id: unknown): id is string {
  return typeof id === "string" && DEPARTAMENTOS_MERCADO.some((d) => d.id === id);
}

/** Aceita o id ou o rótulo, sem diferenciar caixa e acento; undefined se não reconhecer. */
export function departamentoPorTexto(texto: unknown): string | undefined {
  if (typeof texto !== "string") return undefined;
  const alvo = normalizarTexto(texto);
  if (!alvo) return undefined;
  return DEPARTAMENTOS_MERCADO.find((d) => d.id === alvo || normalizarTexto(d.rotulo) === alvo)?.id;
}

export function rotuloDepartamento(id: string | undefined): string {
  return DEPARTAMENTOS_MERCADO.find((d) => d.id === id)?.rotulo ?? ROTULO_SEM_DEPARTAMENTO;
}
