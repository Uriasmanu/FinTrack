import type { Transacao } from "@/types";

export function formatarMoeda(valor: number): string {
  const arredondado = Math.round(valor * 100) / 100;
  return arredondado.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function gruposDeMilhar(parte: string, separador: string): boolean {
  const grupos = parte.split(separador);
  return grupos[0].length >= 1 && grupos[0].length <= 3 && grupos.slice(1).every((g) => /^\d{3}$/.test(g));
}

/** Vírgula e ponto valem como decimal; com os dois, o último é o decimal e o outro é milhar. */
export function parseValorMoeda(texto: string): number {
  const limpo = String(texto ?? "").replace(/\s/g, "").replace(/^R\$/i, "");
  if (!/^-?(\d|[.,]\d)[\d.,]*$/.test(limpo)) return NaN;
  const negativo = limpo.startsWith("-");
  const corpo = negativo ? limpo.slice(1) : limpo;
  const separadores = [...corpo].filter((c) => c === "," || c === ".");

  let numero: number;
  if (separadores.length <= 1) {
    numero = Number(corpo.replace(",", "."));
  } else if (separadores.every((s) => s === separadores[0])) {
    numero = gruposDeMilhar(corpo, separadores[0]) ? Number(corpo.split(separadores[0]).join("")) : NaN;
  } else {
    const decimal = separadores[separadores.length - 1];
    const milhar = decimal === "," ? "." : ",";
    const posicao = corpo.lastIndexOf(decimal);
    const inteira = corpo.slice(0, posicao);
    numero =
      !inteira.includes(decimal) && gruposDeMilhar(inteira, milhar)
        ? Number(`${inteira.split(milhar).join("")}.${corpo.slice(posicao + 1)}`)
        : NaN;
  }
  if (!Number.isFinite(numero)) return NaN;
  return negativo ? -numero : numero;
}

export function formatarData(data: string): string {
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

export function formatarParcela(atual: number, total: number): string {
  return `${atual}/${total}`;
}

export function formatarPrazo(meses: number): string {
  if (meses < 12) {
    return `${meses} ${meses === 1 ? "mês" : "meses"}`;
  }

  const anos = Math.floor(meses / 12);
  const mesesRestantes = meses % 12;

  if (mesesRestantes === 0) {
    return `${anos} ${anos === 1 ? "ano" : "anos"}`;
  }

  return `${anos} ${anos === 1 ? "ano" : "anos"} e ${mesesRestantes} ${
    mesesRestantes === 1 ? "mês" : "meses"
  }`;
}

export function calcularParcelaMensal(valorAlvo: number, meses: number): number {
  if (meses <= 0) return 0;
  return valorAlvo / meses;
}

export function calcularSaldo(transacoes: Transacao[]): number {
  return transacoes.reduce((saldo, t) => {
    return t.tipo === "receita" ? saldo + t.valor : saldo - t.valor;
  }, 0);
}

export function calcularVariacaoMes(atual: number, anterior: number): number {
  if (anterior === 0) return 0;
  return ((atual - anterior) / Math.abs(anterior)) * 100;
}

export function calcularMediaGastoDiario(
  despesas: number,
  diasNoMes: number
): number {
  if (diasNoMes === 0) return 0;
  return despesas / diasNoMes;
}

export function calcularMaiorTransacao(
  transacoes: Transacao[]
): Transacao | null {
  if (transacoes.length === 0) return null;
  return transacoes.reduce((maior, t) => (t.valor > maior.valor ? t : maior));
}

export function calcularPercentualEconomia(
  receitas: number,
  despesas: number
): number {
  if (receitas === 0) return 0;
  return ((receitas - despesas) / receitas) * 100;
}
