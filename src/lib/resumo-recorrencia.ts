import type { TipoRecorrencia } from "@/types";
import { formatarData } from "@/lib/calculos";
import { adicionarMeses } from "@/lib/datas-serie";

type Entrada = {
  tipoRecorrencia: TipoRecorrencia;
  data: string;
  parcelaAtual: number;
  totalParcelas: number;
  intervaloDias: number | null;
};

/** Frase que descreve a repetição escolhida; null quando é única ou os números ainda não são válidos. */
export function resumoRecorrencia(e: Entrada): string | null {
  const dia = e.data.slice(8, 10);
  if (e.tipoRecorrencia === "recorrente") return `Repete todo mês, sempre no dia ${dia}`;
  if (e.tipoRecorrencia === "recorrente_personalizado") {
    return Number.isInteger(e.intervaloDias) && (e.intervaloDias as number) > 0
      ? `Repete a cada ${e.intervaloDias} dia(s)`
      : null;
  }
  if (e.tipoRecorrencia !== "parcelado") return null;
  const restantes = e.totalParcelas - e.parcelaAtual + 1;
  if (!Number.isInteger(restantes) || restantes < 1 || e.parcelaAtual < 1) return null;
  const ultima = formatarData(adicionarMeses(e.data, restantes - 1));
  return `Repete ${restantes} vez(es), uma por mês, sempre no dia ${dia}. Termina em ${ultima}`;
}
