import type { DadosApp, Transacao } from "@/types";
import { CAT_TRANSFERENCIA } from "@/lib/categorias-ids";

export type EstadoTransferencia = Pick<DadosApp, "transacoes">;

export interface EntradaTransferencia {
  data: string;
  valor: number;
  contaOrigemId: string;
  contaDestinoId: string;
  descricao?: string;
  confirmada: boolean;
}

function montarPerna(
  tipo: "despesa" | "receita",
  contaId: string,
  entrada: EntradaTransferencia,
  transferenciaId: string
): Omit<Transacao, "id" | "criadoEm"> {
  return {
    tipo,
    tipoRecorrencia: "unica",
    descricao: entrada.descricao?.trim() || "Transferência entre contas",
    valor: entrada.valor,
    data: entrada.data,
    categoriaId: CAT_TRANSFERENCIA,
    subtipoId: null,
    contaId,
    cartaoId: null,
    parcelaAtual: 1,
    totalParcelas: 1,
    grupoParcelaId: null,
    intervaloDias: null,
    confirmada: entrada.confirmada,
    transferenciaId,
  };
}

export function registrarTransferencia(
  estado: EstadoTransferencia,
  entrada: EntradaTransferencia,
  ids: { novoId: () => string; agora: string }
): EstadoTransferencia {
  const transferenciaId = ids.novoId();
  const despesa: Transacao = {
    ...montarPerna("despesa", entrada.contaOrigemId, entrada, transferenciaId),
    id: ids.novoId(),
    criadoEm: ids.agora,
  };
  const receita: Transacao = {
    ...montarPerna("receita", entrada.contaDestinoId, entrada, transferenciaId),
    id: ids.novoId(),
    criadoEm: ids.agora,
  };
  return { transacoes: [...estado.transacoes, despesa, receita] };
}

export function removerTransferencia(estado: EstadoTransferencia, transferenciaId: string): EstadoTransferencia {
  return { transacoes: estado.transacoes.filter((t) => t.transferenciaId !== transferenciaId) };
}

/** Mantém valor, data e confirmada iguais nas duas pernas; conta e categoria de cada perna não se mexem aqui. */
export function sincronizarPernaTransferencia(
  transacoes: Transacao[],
  original: Transacao,
  dados: Partial<Transacao>
): Transacao[] {
  if (!original.transferenciaId) return transacoes;
  const { valor, data, confirmada } = dados;
  if (valor === undefined && data === undefined && confirmada === undefined) return transacoes;
  return transacoes.map((t) =>
    t.transferenciaId === original.transferenciaId && t.id !== original.id
      ? { ...t, ...(valor !== undefined ? { valor } : {}), ...(data !== undefined ? { data } : {}), ...(confirmada !== undefined ? { confirmada } : {}) }
      : t
  );
}
