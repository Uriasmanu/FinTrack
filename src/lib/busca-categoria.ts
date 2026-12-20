import type { Categoria } from "@/types";

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

export function filtrarCategoriasPorNome(categorias: Categoria[], busca: string): Categoria[] {
  const termo = normalizar(busca);
  return termo ? categorias.filter((c) => normalizar(c.nome).includes(termo)) : categorias;
}
