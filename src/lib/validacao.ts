import type { TipoRecorrencia } from "@/types";
import { parseValorMoeda } from "@/lib/calculos";

export type Erros<T extends string> = Partial<Record<T, string>>;

export function valorDigitado(texto: string): number {
  return parseValorMoeda(texto);
}

export function validarTransacao(f: {
  descricao: string;
  valor: string;
  data: string;
  categoriaId: string;
  contaId: string;
  tipoRecorrencia: TipoRecorrencia;
  parcelaAtual: number;
  totalParcelas: number;
  intervaloDias: number | null;
  litros?: string;
  km?: string;
  precoPorLitro?: string;
}): Erros<
  | "descricao"
  | "valor"
  | "data"
  | "categoriaId"
  | "contaId"
  | "parcelaAtual"
  | "totalParcelas"
  | "intervaloDias"
  | "litros"
  | "km"
  | "precoPorLitro"
> {
  const erros: ReturnType<typeof validarTransacao> = {};

  for (const campo of ["litros", "km", "precoPorLitro"] as const) {
    const texto = f[campo];
    if (texto?.trim() && !(valorDigitado(texto) > 0)) erros[campo] = "Informe um valor válido";
  }

  if (!f.descricao.trim()) erros.descricao = "Descrição é obrigatória";

  const valor = valorDigitado(f.valor);
  if (Number.isNaN(valor)) erros.valor = "Informe um valor válido";
  else if (valor < 0.01) erros.valor = "Valor deve ser maior que zero";

  if (!f.data) erros.data = "Data é obrigatória";
  if (!f.categoriaId) erros.categoriaId = "Categoria é obrigatória";
  if (!f.contaId) erros.contaId = "Conta é obrigatória";

  if (f.tipoRecorrencia === "parcelado") {
    if (!Number.isInteger(f.totalParcelas) || f.totalParcelas < 1) {
      erros.totalParcelas = "Informe ao menos 1 parcela";
    } else if (!Number.isInteger(f.parcelaAtual) || f.parcelaAtual < 1) {
      erros.parcelaAtual = "Informe a parcela atual";
    } else if (f.parcelaAtual > f.totalParcelas) {
      erros.parcelaAtual = "Parcela atual não pode ser maior que o total";
    }
  }

  if (f.tipoRecorrencia === "recorrente_personalizado") {
    if (!Number.isInteger(f.intervaloDias) || (f.intervaloDias ?? 0) < 1) {
      erros.intervaloDias = "Informe o intervalo em dias";
    }
  }

  return erros;
}

export function validarConta(f: { banco: string; saldoInicial: string }): Erros<"banco" | "saldoInicial"> {
  const erros: Erros<"banco" | "saldoInicial"> = {};
  if (!f.banco.trim()) erros.banco = "Banco é obrigatório";
  if (f.saldoInicial.trim() && Number.isNaN(valorDigitado(f.saldoInicial))) {
    erros.saldoInicial = "Informe um valor válido";
  }
  return erros;
}

export function validarCartao(f: {
  nome: string;
  limite: string;
  diaFechamento: number;
  diaVencimento: number;
  contaId: string;
}): Erros<"nome" | "limite" | "diaFechamento" | "diaVencimento" | "contaId"> {
  const erros: ReturnType<typeof validarCartao> = {};
  if (!f.nome.trim()) erros.nome = "Nome é obrigatório";
  if (f.limite.trim() && (Number.isNaN(valorDigitado(f.limite)) || valorDigitado(f.limite) < 0)) {
    erros.limite = "Informe um valor válido";
  }
  if (!Number.isInteger(f.diaFechamento) || f.diaFechamento < 1 || f.diaFechamento > 31) {
    erros.diaFechamento = "Informe um dia entre 1 e 31";
  }
  if (!Number.isInteger(f.diaVencimento) || f.diaVencimento < 1 || f.diaVencimento > 31) {
    erros.diaVencimento = "Informe um dia entre 1 e 31";
  }
  if (!f.contaId) erros.contaId = "Conta é obrigatória";
  return erros;
}

export function validarAtivoFii(f: {
  ticker: string;
  diaDividendo: number;
  precoAtualCota?: string;
}): Erros<"ticker" | "diaDividendo" | "precoAtualCota"> {
  const erros: ReturnType<typeof validarAtivoFii> = {};
  if (!f.ticker.trim()) erros.ticker = "Ticker é obrigatório";
  if (!Number.isInteger(f.diaDividendo) || f.diaDividendo < 1 || f.diaDividendo > 31) {
    erros.diaDividendo = "Informe um dia entre 1 e 31";
  }
  if (f.precoAtualCota?.trim()) {
    const valor = parseValorMoeda(f.precoAtualCota);
    if (!Number.isFinite(valor) || valor < 0) erros.precoAtualCota = "Informe um preço válido";
  }
  return erros;
}

export function validarCompraFii(f: {
  data: string;
  quantidadeCotas: string;
  precoCota: string;
  semPreco: boolean;
  contaId: string;
}): Erros<"data" | "quantidadeCotas" | "precoCota" | "contaId"> {
  const erros: ReturnType<typeof validarCompraFii> = {};
  if (!f.data) erros.data = "Data é obrigatória";
  const quantidade = valorDigitado(f.quantidadeCotas);
  if (Number.isNaN(quantidade) || quantidade <= 0) erros.quantidadeCotas = "Informe uma quantidade válida";
  if (!f.semPreco) {
    const preco = valorDigitado(f.precoCota);
    if (Number.isNaN(preco) || preco <= 0) erros.precoCota = "Informe um preço válido";
    if (!f.contaId) erros.contaId = "Conta é obrigatória";
  }
  return erros;
}

export function validarDividendoFii(f: {
  competencia: string;
  dataRecebimento: string;
  valorPorCota: string;
  contaId: string;
}): Erros<"competencia" | "dataRecebimento" | "valorPorCota" | "contaId"> {
  const erros: ReturnType<typeof validarDividendoFii> = {};
  if (!/^\d{4}-\d{2}$/.test(f.competencia)) erros.competencia = "Informe a competência no formato AAAA-MM";
  if (!f.dataRecebimento) erros.dataRecebimento = "Data é obrigatória";
  const valor = valorDigitado(f.valorPorCota);
  if (Number.isNaN(valor) || valor <= 0) erros.valorPorCota = "Informe um valor válido";
  if (!f.contaId) erros.contaId = "Conta é obrigatória";
  return erros;
}

export function validarTransferencia(f: {
  valor: string;
  data: string;
  contaOrigemId: string;
  contaDestinoId: string;
}): Erros<"valor" | "data" | "contaOrigemId" | "contaDestinoId"> {
  const erros: ReturnType<typeof validarTransferencia> = {};
  const valor = valorDigitado(f.valor);
  if (Number.isNaN(valor) || valor < 0.01) erros.valor = "Valor deve ser maior que zero";
  if (!f.data) erros.data = "Data é obrigatória";
  if (!f.contaOrigemId) erros.contaOrigemId = "Conta de origem é obrigatória";
  if (!f.contaDestinoId) erros.contaDestinoId = "Conta de destino é obrigatória";
  if (f.contaOrigemId && f.contaOrigemId === f.contaDestinoId) {
    erros.contaDestinoId = "Conta de destino deve ser diferente da origem";
  }
  return erros;
}

export function validarCategoria(f: { nome: string; cor: string }): Erros<"nome" | "cor"> {
  const erros: Erros<"nome" | "cor"> = {};
  if (!f.nome.trim()) erros.nome = "Nome é obrigatório";
  if (!f.cor) erros.cor = "Cor é obrigatória";
  return erros;
}

/** Evita gravar referência a conta ou categoria que não existe mais. */
export function idOuVazio(id: string, validos: string[]): string {
  return validos.includes(id) ? id : "";
}
