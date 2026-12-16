import type { VariacaoFii } from "@/lib/calculos-fii";

export function textoVariacaoFii(v: VariacaoFii): string {
  if (v.tipo === "indisponivel") return "sem dado suficiente";
  if (v.tipo === "primeira") return "primeiro registro";
  if (v.tipo === "estavel") return "= estável";
  const percentual = Math.abs(v.percentual).toFixed(1).replace(".", ",");
  return `${v.tipo === "subiu" ? "▲" : "▼"} ${percentual}%`;
}

/** Diferente do Mercado: aqui "subiu" é bom (cota valorizou ou dividendo aumentou), por isso usa a cor de receita. */
export function classeVariacaoFii(v: VariacaoFii): string {
  if (v.tipo === "subiu") return "text-receita";
  if (v.tipo === "desceu") return "text-despesa";
  return "text-suave";
}
