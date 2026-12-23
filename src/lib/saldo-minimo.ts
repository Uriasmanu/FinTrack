import { formatarMoeda } from "@/lib/calculos";
import { periodoDe, ultimoDia } from "@/lib/periodo";
import type { Conta, Transacao } from "@/types";

type Movimento = Pick<Transacao, "tipo" | "valor" | "data" | "contaId" | "cartaoId">;

/** Saldo projetado da conta no fim do mês de `data`, pela mesma regra do Extrato. */
export function saldoProjetado(conta: Conta, movimentos: Movimento[], data: string): number {
  const limite = ultimoDia(periodoDe(data));
  return movimentos
    .filter((t) => t.contaId === conta.id && !t.cartaoId && t.data <= limite)
    .reduce((total, t) => total + (t.tipo === "receita" ? t.valor : -t.valor), conta.saldoInicial);
}

/** Aviso quando o saldo projetado da conta fica abaixo do mínimo; senão `null`. */
export function avisoSaldoMinimo(conta: Conta, movimentos: Movimento[], data: string): string | null {
  const minimo = conta.saldoMinimo;
  if (!minimo) return null;
  const saldo = saldoProjetado(conta, movimentos, data);
  const falta = Math.round((minimo - saldo) * 100) / 100;
  if (falta <= 0) return null;
  return `Abaixo do mínimo de ${formatarMoeda(minimo)}: saldo projetado ${formatarMoeda(saldo)} (faltam ${formatarMoeda(falta)})`;
}
