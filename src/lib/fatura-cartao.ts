import type { Cartao, DadosApp, Transacao } from "@/types";
import { adicionarDias } from "@/lib/datas-serie";
import { CATEGORIA_TRANSFERENCIA } from "@/lib/categorias-ids";

export type Ciclo = { inicio: string; fim: string };

const LIMITE_CICLOS_PARA_GERAR = 12;

function partes(data: string): [number, number, number] {
  const [ano, mes, dia] = data.split("-").map(Number);
  return [ano, mes - 1, dia];
}

function diaDoMes(ano: number, mes: number, dia: number): string {
  const ultimo = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const d = new Date(Date.UTC(ano, mes, Math.min(dia, ultimo)));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

/** Ciclo que contém `data`: começa no dia seguinte ao fechamento anterior e termina no fechamento deste. */
export function cicloDoCartao(cartao: Pick<Cartao, "diaFechamento">, data: string): Ciclo {
  const [ano, mes] = partes(data);
  let fim = diaDoMes(ano, mes, cartao.diaFechamento);
  if (data > fim) fim = diaDoMes(ano, mes + 1, cartao.diaFechamento);
  const [anoFim, mesFim] = partes(fim);
  const fimAnterior = diaDoMes(anoFim, mesFim - 1, cartao.diaFechamento);
  return { inicio: adicionarDias(fimAnterior, 1), fim };
}

/** Vencimento depois do fechamento cai no mesmo mês; antes ou igual, no mês seguinte. */
export function vencimentoDoCiclo(cartao: Pick<Cartao, "diaFechamento" | "diaVencimento">, fimCiclo: string): string {
  const [ano, mes] = partes(fimCiclo);
  return cartao.diaVencimento > cartao.diaFechamento
    ? diaDoMes(ano, mes, cartao.diaVencimento)
    : diaDoMes(ano, mes + 1, cartao.diaVencimento);
}

/** Compra no cartão já nasce efetivada no cartão: não passa pelo ciclo pendente/efetivado do extrato. */
export function compraNoCartaoEfetivada(t: Pick<Transacao, "cartaoId" | "confirmada">): boolean {
  return t.confirmada || !!t.cartaoId;
}

export function totalComprasNoCiclo(cartaoId: string, transacoes: Transacao[], ciclo: Ciclo): number {
  return transacoes
    .filter((t) => t.cartaoId === cartaoId && t.tipo === "despesa" && t.data >= ciclo.inicio && t.data <= ciclo.fim)
    .reduce((acc, t) => acc + t.valor, 0);
}

export function faturaAberta(cartao: Cartao, transacoes: Transacao[], hoje: string): number {
  return totalComprasNoCiclo(cartao.id, transacoes, cicloDoCartao(cartao, hoje));
}

export function montarPagamentoFatura(cartao: Cartao, valor: number, vencimento: string): Omit<Transacao, "id" | "criadoEm"> {
  return {
    tipo: "despesa",
    tipoRecorrencia: "unica",
    descricao: `Fatura ${cartao.nome}`,
    valor,
    data: vencimento,
    categoriaId: CATEGORIA_TRANSFERENCIA,
    subtipoId: null,
    contaId: cartao.contaId,
    cartaoId: null,
    parcelaAtual: 1,
    totalParcelas: 1,
    grupoParcelaId: null,
    intervaloDias: null,
    confirmada: false,
    pagamentoFaturaCartaoId: cartao.id,
  };
}

/** Anda ciclos fechados para trás gerando o pagamento que falta; para ao achar um já gerado. */
function pagamentosDoCartao(
  cartao: Cartao,
  transacoes: Transacao[],
  hoje: string,
  ids: { novoId: () => string; agora: string }
): Transacao[] {
  const novas: Transacao[] = [];
  let ciclo = cicloDoCartao(cartao, hoje);
  for (let i = 0; i < LIMITE_CICLOS_PARA_GERAR; i++) {
    ciclo = cicloDoCartao(cartao, adicionarDias(ciclo.inicio, -1));
    const vencimento = vencimentoDoCiclo(cartao, ciclo.fim);
    if (vencimento > hoje) continue;
    const jaGerado = transacoes.some((t) => t.pagamentoFaturaCartaoId === cartao.id && t.data === vencimento);
    if (jaGerado) break;
    const total = totalComprasNoCiclo(cartao.id, transacoes, ciclo);
    if (total > 0) {
      novas.push({ ...montarPagamentoFatura(cartao, total, vencimento), id: ids.novoId(), criadoEm: ids.agora });
    }
  }
  return novas;
}

export function gerarPagamentosFaturas(
  dados: Pick<DadosApp, "cartoes" | "transacoes">,
  hoje: string,
  ids: { novoId: () => string; agora: string }
): Transacao[] {
  return dados.cartoes.flatMap((cartao) => pagamentosDoCartao(cartao, dados.transacoes, hoje, ids));
}
