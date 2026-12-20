import { DEPARTAMENTOS_MERCADO, ROTULO_SEM_DEPARTAMENTO } from "@/lib/departamentos-mercado";

export interface GrupoDepartamento<T> {
  rotulo: string;
  itens: T[];
}

/** Agrupa na ordem dos departamentos; "Sem categoria" por último; grupos vazios somem. */
export function agruparPorDepartamento<T extends { departamentoId?: string }>(itens: T[]): GrupoDepartamento<T>[] {
  const grupos: GrupoDepartamento<T>[] = DEPARTAMENTOS_MERCADO.map((d) => ({
    rotulo: d.rotulo,
    itens: itens.filter((i) => i.departamentoId === d.id)
  }));
  const conhecidos = new Set<string>(DEPARTAMENTOS_MERCADO.map((d) => d.id));
  grupos.push({
    rotulo: ROTULO_SEM_DEPARTAMENTO,
    itens: itens.filter((i) => !i.departamentoId || !conhecidos.has(i.departamentoId))
  });
  return grupos.filter((g) => g.itens.length > 0);
}

export function textoDiasRestantes(dias: number): string {
  const d = Math.ceil(dias);
  if (d <= 0) return "provavelmente já acabou";
  return d === 1 ? "deve acabar em 1 dia" : `deve acabar em ${d} dias`;
}
