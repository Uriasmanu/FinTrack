import type { Transacao } from "@/types";
import { obterCategoriasDefault } from "@/data/defaults";

export function contarTransacoesDaCategoria(transacoes: Transacao[], categoriaId: string): number {
  return transacoes.filter((t) => t.categoriaId === categoriaId).length;
}

export function categoriaEmUso(transacoes: Transacao[], categoriaId: string): boolean {
  return transacoes.some((t) => t.categoriaId === categoriaId || t.subtipoId === categoriaId);
}

export function ehCategoriaPadrao(id: string): boolean {
  return obterCategoriasDefault().some((c) => c.id === id);
}
