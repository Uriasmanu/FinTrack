import type { OrigemCompra, UnidadeMedida } from "@/types";
import { formatarMoeda } from "@/lib/calculos";
import type { VariacaoPreco } from "@/lib/mercado-consulta";

export const ROTULO_ORIGEM_COMPRA: Record<OrigemCompra, string> = {
  ifood: "iFood",
  presencial: "Presencial",
  outra: "Outra",
};

export function textoPrecoBase(valor: number, unidadeBase: UnidadeMedida): string {
  return `${formatarMoeda(valor)}/${unidadeBase}`;
}

export function textoVariacao(v: VariacaoPreco): string {
  if (v.tipo === "primeira") return "primeira compra";
  if (v.tipo === "estavel") return "= estável";
  const percentual = Math.abs(v.percentual).toFixed(1).replace(".", ",");
  return `${v.tipo === "subiu" ? "▲" : "▼"} ${percentual}%`;
}

export function classeVariacao(v: VariacaoPreco): string {
  if (v.tipo === "subiu") return "text-despesa";
  if (v.tipo === "desceu") return "text-receita";
  return "text-suave";
}
