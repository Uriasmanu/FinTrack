import { gerarId } from "./uuid";
import { adicionarMeses } from "./datas-serie";
import { datasPorDias, HORIZONTE_MESES } from "./serie-por-dias";
import type { Transacao, TipoRecorrencia } from "@/types";

interface CriarParcelasParams {
  tipo: "receita" | "despesa";
  descricao: string;
  valor: number;
  dataInicio: string;
  categoriaId: string;
  subtipoId?: string | null;
  contaId: string;
  cartaoId: string | null;
  tipoRecorrencia: TipoRecorrencia;
  parcelaAtual?: number;
  totalParcelas?: number;
  intervaloDias?: number | null;
}

const MESES_FUTUROS = 12;

export function criarTransacoesRecorrentes({
  tipo,
  descricao,
  valor,
  dataInicio,
  categoriaId,
  subtipoId = null,
  contaId,
  cartaoId,
  tipoRecorrencia,
  parcelaAtual = 1,
  totalParcelas = 1,
  intervaloDias = null,
}: CriarParcelasParams): Transacao[] {
  const grupoId = gerarId();

  function montar(campos: Partial<Transacao>): Transacao {
    return {
      id: gerarId(),
      tipo,
      tipoRecorrencia,
      descricao,
      valor,
      data: dataInicio,
      categoriaId,
      subtipoId,
      contaId,
      cartaoId,
      parcelaAtual: 1,
      totalParcelas: 1,
      grupoParcelaId: grupoId,
      intervaloDias: null,
      criadoEm: new Date().toISOString(),
      confirmada: cartaoId !== null,
      ...campos,
    };
  }

  if (tipoRecorrencia === "unica") {
    return [montar({ grupoParcelaId: null })];
  }

  if (tipoRecorrencia === "parcelado") {
    const qtdParcelas = totalParcelas - parcelaAtual + 1;
    return Array.from({ length: Math.max(qtdParcelas, 0) }, (_, i) => {
      const numParcela = parcelaAtual + i;
      return montar({
        data: adicionarMeses(dataInicio, i),
        parcelaAtual: numParcela,
        totalParcelas,
      });
    });
  }

  if (tipoRecorrencia === "recorrente") {
    return Array.from({ length: MESES_FUTUROS }, (_, i) =>
      montar({ data: adicionarMeses(dataInicio, i) })
    );
  }

  if (tipoRecorrencia === "recorrente_personalizado") {
    const dias = intervaloDias && intervaloDias > 0 ? intervaloDias : 30;
    return datasPorDias(dataInicio, dias, adicionarMeses(dataInicio, HORIZONTE_MESES)).map((data) =>
      montar({ data, intervaloDias: dias })
    );
  }

  return [];
}

function ehMensal(t: Transacao): boolean {
  return t.tipoRecorrencia === "recorrente" && !!t.grupoParcelaId;
}

function maisRecente(lista: Transacao[]): Transacao {
  return lista.reduce((a, b) => (b.data > a.data ? b : a));
}

function clonarMensal(modelo: Transacao, data: string): Transacao {
  const { litros: _l, kmRodados: _k, kmHodometro: _h, precoPorLitro: _p, foraDaReserva: _f, ...resto } = modelo;
  return { ...resto, id: gerarId(), data, confirmada: !!modelo.cartaoId, criadoEm: new Date().toISOString() };
}

/** Mantém sempre 12 meses de ocorrências geradas à frente de hoje. Sem grupoIds, só séries que ainda têm pendente. */
export function completarSeriesMensais(transacoes: Transacao[], hoje: string, grupoIds?: string[]): Transacao[] {
  const limite = adicionarMeses(hoje, MESES_FUTUROS);
  const grupos = new Map<string, Transacao[]>();
  for (const t of transacoes) {
    if (!ehMensal(t)) continue;
    const id = t.grupoParcelaId as string;
    grupos.set(id, [...(grupos.get(id) ?? []), t]);
  }
  const novas: Transacao[] = [];
  for (const [id, membros] of grupos) {
    const pedida = grupoIds ? grupoIds.includes(id) : membros.some((t) => !t.confirmada || !!t.cartaoId);
    if (!pedida) continue;
    const ultima = maisRecente(membros);
    for (let data = adicionarMeses(ultima.data, 1); data <= limite; data = adicionarMeses(data, 1)) {
      novas.push(clonarMensal(ultima, data));
    }
  }
  return novas.length ? [...transacoes, ...novas] : transacoes;
}

export function excluirParcelasFuturas(
  transacoes: Transacao[],
  grupoParcelaId: string,
  dataLimite: string
): Transacao[] {
  return transacoes.filter((t) => {
    if (t.grupoParcelaId !== grupoParcelaId) return true;
    return t.data < dataLimite;
  });
}

export const SUFIXO_PARCELA = /\s\d+\/\d+$/;

export function semSufixoParcela(descricao: string): string {
  return descricao.replace(SUFIXO_PARCELA, "");
}

export function recalcularParcelas(
  transacoes: Transacao[],
  grupoParcelaId: string,
  novoTotal: number
): Transacao[] {
  const primeiraParcela = transacoes.find(
    (t) => t.grupoParcelaId === grupoParcelaId
  );

  if (!primeiraParcela) return transacoes;

  const transacoesSemGrupo = transacoes.filter(
    (t) => t.grupoParcelaId !== grupoParcelaId
  );

  const novasParcelas = criarTransacoesRecorrentes({
    tipo: primeiraParcela.tipo,
    descricao: semSufixoParcela(primeiraParcela.descricao),
    valor: primeiraParcela.valor,
    dataInicio: primeiraParcela.data,
    categoriaId: primeiraParcela.categoriaId,
    subtipoId: primeiraParcela.subtipoId,
    contaId: primeiraParcela.contaId,
    cartaoId: primeiraParcela.cartaoId,
    tipoRecorrencia: "parcelado",
    parcelaAtual: primeiraParcela.parcelaAtual,
    totalParcelas: novoTotal,
  });

  return [...transacoesSemGrupo, ...novasParcelas];
}
