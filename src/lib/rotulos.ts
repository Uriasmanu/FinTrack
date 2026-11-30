import type { Conta, TipoConta } from "@/types";

export const ROTULO_TIPO_CONTA: Record<TipoConta, string> = {
  corrente: "Corrente",
  poupanca: "Poupança",
  investimento: "Investimento",
  ticket: "Ticket (Mercado)",
};

export function rotuloConta(conta: Pick<Conta, "banco" | "tipo">): string {
  return `${conta.banco} (${ROTULO_TIPO_CONTA[conta.tipo]})`;
}
