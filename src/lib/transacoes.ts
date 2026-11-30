import { gerarId } from "./uuid";
import { adicionarMeses, adicionarDias } from "./datas-serie";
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
      confirmada: false,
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
        descricao: `${descricao} ${numParcela}/${totalParcelas}`,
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
    const totalDias = 365 * MESES_FUTUROS;
    const transacoes: Transacao[] = [];
    for (let i = 0; i <= totalDias; i += dias) {
      transacoes.push(montar({ data: adicionarDias(dataInicio, i), intervaloDias: dias }));
    }
    return transacoes;
  }

  return [];
}

export function gerarParcelasMesAtual(
  transacoes: Transacao[],
  mes: number,
  ano: number
): Transacao[] {
  return transacoes.filter((t) => {
    if (t.tipoRecorrencia !== "recorrente") return false;
    const data = new Date(t.data);
    return data.getDate() <= new Date(ano, mes + 1, 0).getDate();
  });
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
    descricao: primeiraParcela.descricao.replace(/\s\d+\/\d+$/, ""),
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
