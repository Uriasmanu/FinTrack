import type { Conta, DadosApp, TipoConta, Transacao } from "@/types";
import { doMes, type Periodo } from "@/lib/periodo";

type DadosSaldo = Pick<DadosApp, "contas" | "transacoes">;

function efeito(t: Transacao): number {
  return t.tipo === "receita" ? t.valor : -t.valor;
}

/** Compra no cartão (`cartaoId` setado) não move a conta; só a fatura paga no vencimento move. */
export function saldoConta(conta: Conta, transacoes: Transacao[]): number {
  const movimento = transacoes
    .filter((t) => t.contaId === conta.id && t.confirmada && !t.cartaoId)
    .reduce((acc, t) => acc + efeito(t), 0);
  return conta.saldoInicial + movimento;
}

export function saldoPorTipo(dados: DadosSaldo, tipo: TipoConta): number {
  return dados.contas
    .filter((c) => c.tipo === tipo)
    .reduce((total, c) => total + saldoConta(c, dados.transacoes), 0);
}

function saldoCorrenteSe(dados: DadosSaldo, incluir: (t: Transacao) => boolean): number {
  const ids = new Set(dados.contas.filter((c) => c.tipo === "corrente").map((c) => c.id));
  const inicial = dados.contas
    .filter((c) => c.tipo === "corrente")
    .reduce((acc, c) => acc + (c.saldoInicial ?? 0), 0);
  const movimento = dados.transacoes
    .filter((t) => t.confirmada && !t.cartaoId && ids.has(t.contaId) && incluir(t))
    .reduce((acc, t) => acc + efeito(t), 0);
  return inicial + movimento;
}

export function saldoCorrenteAte(dados: DadosSaldo, dataLimite: string): number {
  return saldoCorrenteSe(dados, (t) => t.data <= dataLimite);
}

/** Saldo corrente até o fim do mês anterior ao informado (mes 0-11), sem passar de `hoje`. */
export function saldoCorrenteAntesDoMes(
  dados: DadosSaldo,
  mes: number,
  ano: number,
  hoje: string
): number {
  const inicioMes = `${ano}-${String(mes + 1).padStart(2, "0")}`;
  return saldoCorrenteSe(dados, (t) => t.data <= hoje && t.data.slice(0, 7) < inicioMes);
}

export function variacaoSaldo(
  atual: number,
  anterior: number
): { diferenca: number; percentual: number } {
  const diferenca = atual - anterior;
  const baseEhZero = Math.abs(anterior) < 0.01;
  return { diferenca, percentual: baseEhZero ? 0 : (diferenca / Math.abs(anterior)) * 100 };
}

export function saldoContaAte(conta: Conta, transacoes: Transacao[], hoje: string): number {
  const movimento = transacoes
    .filter((t) => t.contaId === conta.id && t.confirmada && !t.cartaoId && t.data <= hoje)
    .reduce((acc, t) => acc + efeito(t), 0);
  return conta.saldoInicial + movimento;
}

/** Saldo inicial + confirmadas antes do mês + todas as do mês, confirmadas ou não; compra no cartão não entra. */
export function saldoPrevistoFimDoMes(conta: Conta, transacoes: Transacao[], p: Periodo): number {
  const inicioMes = `${p.ano}-${String(p.mes + 1).padStart(2, "0")}`;
  const movimento = transacoes
    .filter(
      (t) =>
        t.contaId === conta.id &&
        !t.cartaoId &&
        (doMes(t.data, p) || (t.confirmada && t.data.slice(0, 7) < inicioMes))
    )
    .reduce((acc, t) => acc + efeito(t), 0);
  return conta.saldoInicial + movimento;
}
