import type { TipoRecorrencia, Transacao } from "@/types";
import { adicionarDias, adicionarMeses, diasEntre } from "@/lib/datas-serie";
import { CATEGORIA_TRANSFERENCIA } from "@/lib/categorias-ids";
import { ehDespesaDeCombustivel } from "@/lib/carro";
import { criarTransacoesRecorrentes } from "@/lib/transacoes";

export type DadosFormTransacao = Omit<Transacao, "id" | "criadoEm" | "grupoParcelaId">;
export type EscopoEdicao = "so_esta" | "seguintes";

const TIPOS_SERIE: TipoRecorrencia[] = ["recorrente", "recorrente_personalizado", "parcelado"];
const SUFIXO_PARCELA = /\s\d+\/\d+$/;

export function exigeEscopo(original: Transacao, novo: DadosFormTransacao): boolean {
  if (!TIPOS_SERIE.includes(original.tipoRecorrencia) || novo.tipoRecorrencia === "unica") return false;
  return (
    original.valor !== novo.valor ||
    original.data !== novo.data ||
    original.categoriaId !== novo.categoriaId ||
    original.subtipoId !== novo.subtipoId ||
    original.parcelaAtual !== novo.parcelaAtual ||
    original.totalParcelas !== novo.totalParcelas
  );
}

/** Parcelas seguem a ordem da parcela, não a data; transferência é sempre o grupo todo. */
function ehSeguinte(t: Transacao, original: Transacao): boolean {
  if (t.grupoParcelaId !== original.grupoParcelaId) return false;
  if (original.categoriaId === CATEGORIA_TRANSFERENCIA) return true;
  if (original.tipoRecorrencia === "parcelado") return t.parcelaAtual >= original.parcelaAtual;
  return t.data >= original.data;
}

function semCamposDoCarro(t: Transacao): Transacao {
  if (ehDespesaDeCombustivel(t)) return t;
  const { litros: _l, kmRodados: _k, precoPorLitro: _p, foraDaReserva: _f, ...resto } = t;
  return resto;
}

function comoEditada(original: Transacao, novo: DadosFormTransacao): Transacao {
  return semCamposDoCarro({ ...original, ...novo, grupoParcelaId: original.grupoParcelaId });
}

function trocar(transacoes: Transacao[], editada: Transacao): Transacao[] {
  return transacoes.map((t) => (t.id === editada.id ? editada : t));
}

function soEsta(transacoes: Transacao[], original: Transacao, novo: DadosFormTransacao): Transacao[] {
  const editada = comoEditada(original, novo);
  const mudouParcela =
    original.tipoRecorrencia === "parcelado" &&
    (original.parcelaAtual !== novo.parcelaAtual || original.totalParcelas !== novo.totalParcelas);
  if (mudouParcela) {
    editada.descricao = `${novo.descricao.replace(SUFIXO_PARCELA, "")} ${novo.parcelaAtual}/${novo.totalParcelas}`;
  }
  return trocar(transacoes, editada);
}

function regenerarParcelas(
  transacoes: Transacao[],
  original: Transacao,
  novo: DadosFormTransacao
): Transacao[] {
  const descricaoBase = original.descricao.replace(SUFIXO_PARCELA, "");
  const mudouTotal = original.totalParcelas !== novo.totalParcelas;
  const mantidas = transacoes
    .filter((t) => t.grupoParcelaId !== original.grupoParcelaId || t.parcelaAtual < novo.parcelaAtual)
    .map((t) =>
      mudouTotal && t.grupoParcelaId === original.grupoParcelaId
        ? { ...t, totalParcelas: novo.totalParcelas, descricao: `${descricaoBase} ${t.parcelaAtual}/${novo.totalParcelas}` }
        : t
    );
  const novas = criarTransacoesRecorrentes({
    tipo: original.tipo,
    descricao: descricaoBase,
    valor: novo.valor,
    dataInicio: adicionarMeses(novo.data, novo.parcelaAtual - original.parcelaAtual),
    categoriaId: novo.categoriaId,
    subtipoId: novo.subtipoId,
    contaId: original.contaId,
    cartaoId: original.cartaoId,
    tipoRecorrencia: "parcelado",
    parcelaAtual: novo.parcelaAtual,
    totalParcelas: novo.totalParcelas,
  });
  return [...mantidas, ...novas];
}

/** Ocorrências já confirmadas são fatos já conferidos com o banco; "seguintes" não pode reescrevê-las. */
function propagarParaSeguintes(
  transacoes: Transacao[],
  original: Transacao,
  novo: DadosFormTransacao
): Transacao[] {
  const deslocamento = novo.data !== original.data ? diasEntre(original.data, novo.data) : 0;
  return transacoes.map((t) => {
    if (t.id === original.id) return comoEditada(original, novo);
    if (!ehSeguinte(t, original) || t.confirmada) return t;
    return semCamposDoCarro({
      ...t,
      valor: novo.valor,
      categoriaId: novo.categoriaId,
      subtipoId: novo.subtipoId,
      data: deslocamento ? adicionarDias(t.data, deslocamento) : t.data,
    });
  });
}

export function aplicarEdicao(
  transacoes: Transacao[],
  original: Transacao,
  novo: DadosFormTransacao,
  escopo: EscopoEdicao = "so_esta"
): Transacao[] {
  if (original.tipoRecorrencia === "unica" && novo.tipoRecorrencia !== "unica") {
    const novas = criarTransacoesRecorrentes({
      tipo: novo.tipo,
      descricao: novo.descricao,
      valor: novo.valor,
      dataInicio: novo.data,
      categoriaId: novo.categoriaId,
      subtipoId: novo.subtipoId,
      contaId: novo.contaId,
      cartaoId: novo.cartaoId,
      tipoRecorrencia: novo.tipoRecorrencia,
      parcelaAtual: novo.parcelaAtual,
      totalParcelas: novo.totalParcelas,
      intervaloDias: novo.intervaloDias,
    });
    return [...transacoes.filter((t) => t.id !== original.id), ...novas];
  }

  if (original.tipoRecorrencia !== "unica" && novo.tipoRecorrencia === "unica" && original.grupoParcelaId) {
    const editada = semCamposDoCarro({ ...original, ...novo, grupoParcelaId: null });
    const restantes = transacoes.filter(
      (t) => t.id === original.id || t.grupoParcelaId !== original.grupoParcelaId
    );
    return trocar(restantes, editada);
  }

  if (!exigeEscopo(original, novo)) return trocar(transacoes, comoEditada(original, novo));
  if (escopo === "so_esta" || !original.grupoParcelaId) return soEsta(transacoes, original, novo);

  const mudouParcelas =
    original.parcelaAtual !== novo.parcelaAtual || original.totalParcelas !== novo.totalParcelas;
  if (original.tipoRecorrencia === "parcelado" && mudouParcelas) {
    return regenerarParcelas(transacoes, original, novo);
  }
  return propagarParaSeguintes(transacoes, original, novo);
}

export function excluirSomenteEsta(transacoes: Transacao[], id: string): Transacao[] {
  return transacoes.filter((t) => t.id !== id);
}

export function excluirEstaEAsSeguintes(transacoes: Transacao[], original: Transacao): Transacao[] {
  if (!original.grupoParcelaId) return excluirSomenteEsta(transacoes, original.id);
  return transacoes.filter((t) => t.id !== original.id && !ehSeguinte(t, original));
}
