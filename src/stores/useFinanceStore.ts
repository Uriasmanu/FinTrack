import { create } from "zustand";
import type {
  DadosApp,
  Transacao,
  Categoria,
  Conta,
  Cartao,
  Meta,
  Config,
  AtivoFii,
  EntradaCompraMercado,
  EntradaTecnica,
  EntradaSerieAcademia,
  EntradaTreinoAcademia,
  ProdutoMercado,
} from "@/types";
import type { GrupoMuscular } from "@/lib/corpo";
import { incluirTecnica, registrarSessao, removerTecnica, substituirTecnica } from "@/lib/jiujitsu";
import {
  adicionarAparelhoExecucao,
  criarTreino,
  editarTreino,
  finalizarExecucao,
  iniciarExecucao,
  registrarSerie,
  removerAparelhoExecucao,
  removerSerie,
  removerTreino,
} from "@/lib/academia";
import { storage } from "@/lib/storage";
import { gerarId } from "@/lib/uuid";
import { registrarCompra, type EstadoMercado } from "@/lib/mercado-compras";
import {
  alinharDatasDasCompras,
  registrarCompraComDespesa,
  removerCompraComDespesa,
  removerDespesaDaCompra,
  substituirCompraComDespesa,
  type OpcoesDespesaCompra,
} from "@/lib/mercado-despesa";
import { registrarDividendo as registrarDividendoFiiSemReceita, type EstadoFii } from "@/lib/fii";
import type { EntradaAtivoFii, EntradaCompraFii, EntradaDividendoFii } from "@/lib/fii";
import { buscarCotacoesFii } from "@/lib/cotacoes-fii";
import { sincronizarReceitasDividendos } from "@/lib/fii-receitas";
import {
  adicionarAtivoFii as adicionarAtivoFiiLib,
  editarAtivoFii as editarAtivoFiiLib,
  registrarCompraComDespesa as registrarCompraFiiComDespesa,
  editarCompraComDespesa as editarCompraFiiComDespesa,
  registrarDividendoComReceita as registrarDividendoFiiComReceita,
  removerAtivoFiiComTransacoes,
  removerCompraComDespesa as removerCompraFiiComDespesa,
  removerDividendoComReceita as removerDividendoFiiComReceita,
  type EstadoFiiTransacoes,
  type OpcoesTransacaoFii,
} from "@/lib/fii-transacoes";
import {
  registrarTransferencia as registrarTransferenciaLib,
  sincronizarPernaTransferencia,
  type EntradaTransferencia,
} from "@/lib/transferencia";
import { aplicarIntervalo, completarSeriesPorDias, reagendarPendentesDeCombustivel } from "@/lib/serie-por-dias";
import { faturaAberta, sincronizarPagamentosFaturas } from "@/lib/fatura-cartao";
import { hojeISO } from "@/lib/datas";
import { listarAbastecimentos } from "@/lib/carro";
import {
  adicionarProdutoCatalogo,
  definirQuantidadeCostumeira,
  definirRepoeRegularmente,
  removerProdutoCatalogo,
  renomearProduto,
} from "@/lib/mercado-produtos";
import { renomearItemCatalogo } from "@/lib/mercado-catalogo";
import { CAT_INVESTIMENTOS } from "@/lib/categorias-ids";
import { obterCategoriasDefault, obterConfigDefault, obterMetasDefault } from "@/data/defaults";
import {
  completarSeriesMensais,
  criarTransacoesRecorrentes,
  excluirParcelasFuturas,
  recalcularParcelas,
} from "@/lib/transacoes";

interface FinanceState {
  dados: DadosApp | null;
  inicializar: () => Promise<void>;
  adicionarTransacao: (dados: Omit<Transacao, "id" | "criadoEm">) => Promise<void>;
  adicionarTransacoesRecorrentes: (dados: Omit<Transacao, "id" | "criadoEm">) => Promise<void>;
  registrarTransferencia: (entrada: EntradaTransferencia) => Promise<void>;
  editarTransacao: (id: string, dados: Partial<Transacao>) => Promise<void>;
  editarTransacoesEmLote: (ids: string[], dados: Partial<Transacao>) => Promise<void>;
  excluirTransacao: (id: string) => Promise<void>;
  aplicarIntervaloCombustivel: (grupoId: string, dias: number) => Promise<void>;
  salvarEstado: () => Promise<void>;
  substituirTransacoes: (transacoes: Transacao[]) => Promise<void>;
  excluirParcelasFuturas: (grupoParcelaId: string, dataLimite: string) => Promise<void>;
  recalcularParcelas: (grupoParcelaId: string, novoTotal: number) => Promise<void>;
  adicionarCategoria: (dados: Omit<Categoria, "id">) => Promise<void>;
  editarCategoria: (id: string, dados: Partial<Categoria>) => Promise<void>;
  excluirCategoria: (id: string) => Promise<void>;
  adicionarConta: (dados: Omit<Conta, "id">) => Promise<void>;
  editarConta: (id: string, dados: Partial<Conta>) => Promise<void>;
  excluirConta: (id: string) => Promise<void>;
  adicionarCartao: (dados: Omit<Cartao, "id">) => Promise<void>;
  editarCartao: (id: string, dados: Partial<Cartao>) => Promise<void>;
  excluirCartao: (id: string) => Promise<void>;
  adicionarMeta: (dados: Omit<Meta, "id">) => Promise<void>;
  editarMeta: (id: string, dados: Partial<Meta>) => Promise<void>;
  excluirMeta: (id: string) => Promise<void>;
  atualizarConfig: (dados: Partial<Config>) => Promise<void>;
  obterSaldoAtual: () => number;
  obterUltimasTransacoes: (quantidade: number) => Transacao[];
  obterSaldoConta: (contaId: string) => number;
  obterFaturaCartao: (cartaoId: string) => number;
  obterSaldoAtualSemTicket: () => number;
  obterSaldoInicialContas: (contaId?: string) => number;

  // Ativos FII
  adicionarAtivoFii: (dados: EntradaAtivoFii) => Promise<void>;
  editarAtivoFii: (id: string, dados: Partial<EntradaAtivoFii>) => Promise<void>;
  excluirAtivoFii: (id: string) => Promise<void>;
  registrarCompraFii: (ativoId: string, entrada: EntradaCompraFii, opcoes: OpcoesTransacaoFii) => Promise<void>;
  editarCompraFii: (ativoId: string, compraId: string, entrada: EntradaCompraFii, opcoes: OpcoesTransacaoFii) => Promise<void>;
  excluirCompraFii: (ativoId: string, compraId: string) => Promise<void>;
  registrarDividendoFii: (ativoId: string, entrada: EntradaDividendoFii, opcoes: OpcoesTransacaoFii) => Promise<void>;
  excluirDividendoFii: (ativoId: string, dividendoId: string) => Promise<void>;
  obterAtivosFiiAtivos: () => AtivoFii[];
  atualizarCotacoesFii: () => Promise<{ atualizados: number; erro?: string }>;

  // Mercado
  salvarCompraMercado: (entrada: EntradaCompraMercado, despesa?: OpcoesDespesaCompra) => Promise<void>;
  atualizarCompraMercado: (id: string, entrada: EntradaCompraMercado) => Promise<void>;
  excluirCompraMercado: (id: string) => Promise<void>;
  excluirDespesaDeCompra: (transacaoId: string, excluirCompra: boolean) => Promise<void>;
  renomearProdutoMercado: (id: string, nome: string, marca?: string, departamentoId?: string) => Promise<"ok" | "duplicado">;
  renomearItemCatalogoMercado: (ids: string[], nome: string, departamentoId?: string) => Promise<"ok" | "duplicado">;
  removerProdutoMercado: (id: string) => Promise<void>;
  adicionarProdutoCatalogoMercado: (dados: {
    nome: string;
    marca?: string;
    departamentoId?: string;
  }) => Promise<"ok" | "duplicado">;
  definirRepoeRegularmenteMercado: (id: string, ativo: boolean) => Promise<void>;
  definirQuantidadeCostumeiraMercado: (
    id: string,
    quantidade: ProdutoMercado["quantidadeCostumeira"] | undefined
  ) => Promise<void>;
  adicionarCalibragem: (dados: { data: string; psi?: number }) => Promise<void>;
  excluirCalibragem: (id: string) => Promise<void>;
  adicionarTecnica: (entrada: EntradaTecnica) => Promise<"ok" | "duplicado">;
  editarTecnica: (id: string, entrada: EntradaTecnica) => Promise<"ok" | "duplicado">;
  excluirTecnica: (id: string) => Promise<"ok">;
  registrarSessaoJiujitsu: (tecnicaIds: string[], gruposMusculares: GrupoMuscular[], lutei: boolean) => Promise<void>;

  // Academia
  criarTreinoAcademia: (entrada: EntradaTreinoAcademia) => Promise<"ok" | "duplicado" | "sem_aparelhos">;
  editarTreinoAcademia: (id: string, entrada: EntradaTreinoAcademia) => Promise<"ok" | "duplicado" | "sem_aparelhos">;
  excluirTreinoAcademia: (id: string) => Promise<void>;
  registrarSerieAcademia: (entrada: EntradaSerieAcademia) => Promise<void>;
  excluirSerieAcademia: (id: string) => Promise<void>;
  iniciarExecucaoTreino: (treinoId: string) => Promise<void>;
  finalizarExecucaoTreino: (execucaoId: string) => Promise<void>;
  adicionarAparelhoExecucao: (execucaoId: string, aparelhoId: string) => Promise<void>;
  removerAparelhoExecucao: (execucaoId: string, aparelhoId: string) => Promise<void>;
}

async function salvar(state: DadosApp) {
  const ok = await storage.salvarDados(state);
  if (!ok) throw new Error("Falha ao salvar dados no aparelho");
}

function faturas(cartoes: Cartao[], transacoes: Transacao[]): Transacao[] {
  return sincronizarPagamentosFaturas(cartoes, transacoes, { novoId: gerarId, agora: new Date().toISOString() });
}

let inicializacaoEmAndamento = false;

function adicionarItensArray<T extends { id: string }>(
  array: T[],
  item: T
): T[] {
  return [...array, item];
}

function editarItemArray<T extends { id: string }>(
  array: T[],
  id: string,
  dados: Partial<T>
): T[] {
  return array.map((item) => (item.id === id ? { ...item, ...dados } : item));
}

function excluirItemArray<T extends { id: string }>(
  array: T[],
  id: string
): T[] {
  return array.filter((item) => item.id !== id);
}

async function gravarMercado(
  set: (parcial: { dados: DadosApp }) => void,
  anterior: DadosApp,
  novo: EstadoMercado & Partial<Pick<DadosApp, "transacoes">>
) {
  const dados: DadosApp = { ...anterior, ...novo };
  set({ dados });
  try {
    await salvar(dados);
  } catch (erro) {
    set({ dados: anterior });
    throw erro;
  }
}

async function gravarFii(
  set: (parcial: { dados: DadosApp }) => void,
  anterior: DadosApp,
  novo: EstadoFiiTransacoes
) {
  const dados: DadosApp = { ...anterior, ...novo };
  set({ dados });
  try {
    await salvar(dados);
  } catch (erro) {
    set({ dados: anterior });
    throw erro;
  }
}

async function gravarCarro(
  set: (parcial: { dados: DadosApp }) => void,
  anterior: DadosApp,
  novo: Pick<DadosApp, "calibragens">
) {
  const dados: DadosApp = { ...anterior, ...novo };
  set({ dados });
  try {
    await salvar(dados);
  } catch (erro) {
    set({ dados: anterior });
    throw erro;
  }
}

async function gravarJiujitsu(
  set: (parcial: { dados: DadosApp }) => void,
  anterior: DadosApp,
  novo: Partial<Pick<DadosApp, "tecnicas" | "sessoesJiujitsu">>
) {
  const dados: DadosApp = { ...anterior, ...novo };
  set({ dados });
  try {
    await salvar(dados);
  } catch (erro) {
    set({ dados: anterior });
    throw erro;
  }
}

async function gravarAcademia(
  set: (parcial: { dados: DadosApp }) => void,
  anterior: DadosApp,
  novo: Partial<Pick<DadosApp, "treinosAcademia" | "seriesAcademia" | "execucoesTreino">>
) {
  const dados: DadosApp = { ...anterior, ...novo };
  set({ dados });
  try {
    await salvar(dados);
  } catch (erro) {
    set({ dados: anterior });
    throw erro;
  }
}

export const useFinanceStore = create<FinanceState>((set, get) => ({
  dados: null,

  inicializar: async () => {
    if (inicializacaoEmAndamento) return;
    inicializacaoEmAndamento = true;
    try {

      let dados = await storage.carregarDados();
      let houveMudanca = false;

      const categoriasVistas = new Set<string>();
      const categoriasSemDuplicatas = dados.categorias.filter((c) => {
        if (categoriasVistas.has(c.id)) return false;
        categoriasVistas.add(c.id);
        return true;
      });
      if (categoriasSemDuplicatas.length !== dados.categorias.length) {
        dados.categorias = categoriasSemDuplicatas;
        houveMudanca = true;
      }

      const categoriasDefault = obterCategoriasDefault();
      const categoriasExistentes = new Set(dados.categorias.map(c => c.id));
      const novasCategorias = categoriasDefault.filter(c => !categoriasExistentes.has(c.id));
      
      if (novasCategorias.length > 0) {
        dados.categorias = [...dados.categorias, ...novasCategorias];
        houveMudanca = true;
      }

      const investimentos = dados.categorias.find((c) => c.id === CAT_INVESTIMENTOS);
      if (investimentos && investimentos.tipo === "receita") {
        dados.categorias = dados.categorias.map((c) => (c.id === CAT_INVESTIMENTOS ? { ...c, tipo: "ambos" } : c));
        houveMudanca = true;
      }

      const configDefault = obterConfigDefault();
      if (!dados.config.criadoEm) {
        dados.config = {
          salario: dados.config.salario || configDefault.salario,
          tema: dados.config.tema || configDefault.tema,
          moeda: dados.config.moeda || configDefault.moeda,
          multiplicadores: dados.config.multiplicadores || configDefault.multiplicadores,
          criadoEm: dados.config.criadoEm || new Date().toISOString(),
        };
        houveMudanca = true;
      }

      if (dados.metas.length === 0) {
        dados.metas = obterMetasDefault();
        houveMudanca = true;
      }

      const comSeries = completarSeriesPorDias(dados.transacoes, hojeISO());
      if (comSeries !== dados.transacoes) {
        dados.transacoes = comSeries;
        houveMudanca = true;
      }

      const comSeriesMensais = completarSeriesMensais(dados.transacoes, hojeISO());
      if (comSeriesMensais !== dados.transacoes) {
        dados.transacoes = comSeriesMensais;
        houveMudanca = true;
      }

      const comFaturas = faturas(dados.cartoes, dados.transacoes);
      if (comFaturas !== dados.transacoes) {
        dados.transacoes = comFaturas;
        houveMudanca = true;
      }

      const comDividendos = sincronizarReceitasDividendos(dados, hojeISO(), { novoId: gerarId, agora: new Date().toISOString() });
      if (comDividendos.transacoes !== dados.transacoes) {
        Object.assign(dados, comDividendos);
        houveMudanca = true;
      }

      if (houveMudanca) {
        await salvar(dados);
      }
      set({ dados });
    } finally {
      inicializacaoEmAndamento = false;
    }
  },

  adicionarTransacao: async (dados) => {
    const state = get().dados;
    if (!state) return;

    const novaTransacao: Transacao = {
      ...dados,
      id: gerarId(),
      criadoEm: new Date().toISOString(),
    };

    const novoState: DadosApp = {
      ...state,
      transacoes: faturas(state.cartoes, adicionarItensArray(state.transacoes, novaTransacao)),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  registrarTransferencia: async (entrada) => {
    const state = get().dados;
    if (!state) return;

    const novoState: DadosApp = {
      ...state,
      ...registrarTransferenciaLib(state, entrada, { novoId: gerarId, agora: new Date().toISOString() }),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  editarTransacao: async (id, dados) => {
    const state = get().dados;
    if (!state) return;

    const original = state.transacoes.find((t) => t.id === id);
    let transacoes = editarItemArray(state.transacoes, id, dados);
    if (original && !original.confirmada && dados.confirmada === true && original.grupoParcelaId) {
      transacoes = reagendarPendentesDeCombustivel(transacoes, id, dados.data ?? original.data);
      transacoes = completarSeriesPorDias(transacoes, hojeISO(), [original.grupoParcelaId]);
      transacoes = completarSeriesMensais(transacoes, hojeISO(), [original.grupoParcelaId]);
    }
    if (original) transacoes = sincronizarPernaTransferencia(transacoes, original, dados);
    const novoState: DadosApp = {
      ...state,
      transacoes: faturas(state.cartoes, transacoes),
      comprasMercado: alinharDatasDasCompras(transacoes, state.comprasMercado),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  aplicarIntervaloCombustivel: async (grupoId, dias) => {
    const state = get().dados;
    if (!state) return;

    const abastecimentos = listarAbastecimentos(state.transacoes);
    const base = abastecimentos[abastecimentos.length - 1]?.data ?? hojeISO();
    const novoState: DadosApp = { ...state, transacoes: aplicarIntervalo(state.transacoes, grupoId, dias, base, hojeISO()) };
    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  editarTransacoesEmLote: async (ids, dados) => {
    const state = get().dados;
    if (!state) return;

    const idsSet = new Set(ids);
    const transacoes = state.transacoes.map((t) => (idsSet.has(t.id) ? { ...t, ...dados } : t));
    const novoState: DadosApp = {
      ...state,
      transacoes,
      comprasMercado: alinharDatasDasCompras(transacoes, state.comprasMercado),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  salvarEstado: async () => {
    const state = get().dados;
    if (!state) return;
    await salvar(state);
  },

  substituirTransacoes: async (transacoes) => {
    const state = get().dados;
    if (!state) return;

    const novoState: DadosApp = {
      ...state,
      transacoes: faturas(state.cartoes, transacoes),
      comprasMercado: alinharDatasDasCompras(transacoes, state.comprasMercado),
    };
    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  excluirTransacao: async (id) => {
    const state = get().dados;
    if (!state) return;

    const alvo = state.transacoes.find((t) => t.id === id);
    const transacoes = alvo?.transferenciaId
      ? state.transacoes.filter((t) => t.transferenciaId !== alvo.transferenciaId)
      : excluirItemArray(state.transacoes, id);
    const novoState: DadosApp = {
      ...state,
      transacoes: faturas(state.cartoes, transacoes),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  adicionarTransacoesRecorrentes: async (dados) => {
    const state = get().dados;
    if (!state) return;

    const novasTransacoes = criarTransacoesRecorrentes({
      tipo: dados.tipo,
      tipoRecorrencia: dados.tipoRecorrencia,
      descricao: dados.descricao,
      valor: dados.valor,
      dataInicio: dados.data,
      categoriaId: dados.categoriaId,
      subtipoId: dados.subtipoId,
      contaId: dados.contaId,
      cartaoId: dados.cartaoId,
      parcelaAtual: dados.parcelaAtual,
      totalParcelas: dados.totalParcelas,
      intervaloDias: dados.intervaloDias ?? null,
    });

    const novoState: DadosApp = {
      ...state,
      transacoes: faturas(state.cartoes, [...state.transacoes, ...novasTransacoes]),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  excluirParcelasFuturas: async (grupoParcelaId, dataLimite) => {
    const state = get().dados;
    if (!state) return;

    const novoState: DadosApp = {
      ...state,
      transacoes: excluirParcelasFuturas(
        state.transacoes,
        grupoParcelaId,
        dataLimite
      ),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  recalcularParcelas: async (grupoParcelaId, novoTotal) => {
    const state = get().dados;
    if (!state) return;

    const novoState: DadosApp = {
      ...state,
      transacoes: recalcularParcelas(
        state.transacoes,
        grupoParcelaId,
        novoTotal
      ),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  adicionarCategoria: async (dados) => {
    const state = get().dados;
    if (!state) return;

    const novaCategoria: Categoria = { ...dados, id: gerarId() };

    const novoState: DadosApp = {
      ...state,
      categorias: adicionarItensArray(state.categorias, novaCategoria),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  editarCategoria: async (id, dados) => {
    const state = get().dados;
    if (!state) return;

    const novoState: DadosApp = {
      ...state,
      categorias: editarItemArray(state.categorias, id, dados),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  excluirCategoria: async (id) => {
    const state = get().dados;
    if (!state) return;

    const novoState: DadosApp = {
      ...state,
      categorias: excluirItemArray(state.categorias, id),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  adicionarConta: async (dados) => {
    const state = get().dados;
    if (!state) return;

    const agora = new Date().toISOString();
    const novaConta: Conta = { ...dados, id: gerarId(), criadoEm: agora, atualizadoEm: agora };

    const novoState: DadosApp = {
      ...state,
      contas: adicionarItensArray(state.contas, novaConta),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  editarConta: async (id, dados) => {
    const state = get().dados;
    if (!state) return;

    const novoState: DadosApp = {
      ...state,
      contas: editarItemArray(state.contas, id, {
        ...dados,
        atualizadoEm: new Date().toISOString(),
      }),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  excluirConta: async (id) => {
    const state = get().dados;
    if (!state) return;

    const novoState: DadosApp = {
      ...state,
      contas: excluirItemArray(state.contas, id),
      transacoes: state.transacoes.filter((t) => t.contaId !== id),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  adicionarCartao: async (dados) => {
    const state = get().dados;
    if (!state) return;

    const novoCartao: Cartao = { ...dados, id: gerarId() };

    const novoState: DadosApp = {
      ...state,
      cartoes: adicionarItensArray(state.cartoes, novoCartao),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  editarCartao: async (id, dados) => {
    const state = get().dados;
    if (!state) return;

    const novoState: DadosApp = {
      ...state,
      cartoes: editarItemArray(state.cartoes, id, dados),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  excluirCartao: async (id) => {
    const state = get().dados;
    if (!state) return;

    const novoState: DadosApp = {
      ...state,
      cartoes: excluirItemArray(state.cartoes, id),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  adicionarMeta: async (dados) => {
    const state = get().dados;
    if (!state) return;

    const novaMeta: Meta = { ...dados, id: gerarId() };

    const novoState: DadosApp = {
      ...state,
      metas: adicionarItensArray(state.metas, novaMeta),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  editarMeta: async (id, dados) => {
    const state = get().dados;
    if (!state) return;

    const novoState: DadosApp = {
      ...state,
      metas: editarItemArray(state.metas, id, dados),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  excluirMeta: async (id) => {
    const state = get().dados;
    if (!state) return;

    const novoState: DadosApp = {
      ...state,
      metas: excluirItemArray(state.metas, id),
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  atualizarConfig: async (dados) => {
    const state = get().dados;
    if (!state) return;

    const novoState: DadosApp = {
      ...state,
      config: { ...state.config, ...dados },
    };

    set({ dados: novoState });
    try {
      await salvar(novoState);
    } catch (erro) {
      set({ dados: state });
      throw erro;
    }
  },

  obterSaldoAtual: () => {
    const state = get().dados;
    if (!state) return 0;

    return state.transacoes
      .filter((t) => t.confirmada && !t.cartaoId)
      .reduce((saldo, t) => {
        return t.tipo === "receita" ? saldo + t.valor : saldo - t.valor;
      }, 0);
  },

  obterUltimasTransacoes: (quantidade) => {
    const state = get().dados;
    if (!state) return [];

    return [...state.transacoes]
      .sort((a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime())
      .slice(0, quantidade);
  },

  obterSaldoConta: (contaId) => {
    const state = get().dados;
    if (!state) return 0;

    const conta = state.contas.find((c) => c.id === contaId);
    if (!conta) return 0;

    const saldoTransacoes = state.transacoes
      .filter((t) => t.contaId === contaId && t.confirmada && !t.cartaoId)
      .reduce((acc, t) => (t.tipo === "receita" ? acc + t.valor : acc - t.valor), 0);

    return conta.saldoInicial + saldoTransacoes;
  },

  obterFaturaCartao: (cartaoId) => {
    const state = get().dados;
    if (!state) return 0;

    const cartao = state.cartoes.find((c) => c.id === cartaoId);
    if (!cartao) return 0;

    return faturaAberta(cartao, state.transacoes, hojeISO());
  },

  obterSaldoAtualSemTicket: () => {
    const state = get().dados;
    if (!state) return 0;

    const contaIdsTicket = state.contas
      .filter((c) => c.tipo === "ticket")
      .map((c) => c.id);

    return state.transacoes
      .filter((t) => !contaIdsTicket.includes(t.contaId) && t.confirmada && !t.cartaoId)
      .reduce((saldo, t) => {
        return t.tipo === "receita" ? saldo + t.valor : saldo - t.valor;
      }, 0);
  },

  obterSaldoInicialContas: (contaId?: string) => {
    const state = get().dados;
    if (!state) return 0;

    return state.contas
      .filter((c) => {
        if (contaId && c.id !== contaId) return false;
        return true;
      })
      .reduce((acc, c) => acc + (c.saldoInicial ?? 0), 0);
  },

  // ==================== FII ====================

  adicionarAtivoFii: async (dados) => {
    const state = get().dados;
    if (!state) return;
    const ids = { novoId: gerarId, agora: new Date().toISOString() };
    await gravarFii(set, state, adicionarAtivoFiiLib(state, dados, ids));
  },

  editarAtivoFii: async (id, dados) => {
    const state = get().dados;
    if (!state) return;
    await gravarFii(set, state, editarAtivoFiiLib(state, id, dados));
  },

  excluirAtivoFii: async (id) => {
    const state = get().dados;
    if (!state) return;
    await gravarFii(set, state, removerAtivoFiiComTransacoes(state, id));
  },

  registrarCompraFii: async (ativoId, entrada, opcoes) => {
    const state = get().dados;
    if (!state) return;
    const ids = { novoId: gerarId, agora: new Date().toISOString() };
    await gravarFii(set, state, registrarCompraFiiComDespesa(state, ativoId, entrada, opcoes, ids));
  },

  editarCompraFii: async (ativoId, compraId, entrada, opcoes) => {
    const state = get().dados;
    if (!state) return;
    const ids = { novoId: gerarId, agora: new Date().toISOString() };
    await gravarFii(set, state, editarCompraFiiComDespesa(state, ativoId, compraId, entrada, opcoes, ids));
  },

  excluirCompraFii: async (ativoId, compraId) => {
    const state = get().dados;
    if (!state) return;
    await gravarFii(set, state, removerCompraFiiComDespesa(state, ativoId, compraId));
  },

  registrarDividendoFii: async (ativoId, entrada, opcoes) => {
    const state = get().dados;
    if (!state) return;
    const ids = { novoId: gerarId, agora: new Date().toISOString() };
    await gravarFii(set, state, registrarDividendoFiiComReceita(state, ativoId, entrada, opcoes, ids));
  },

  excluirDividendoFii: async (ativoId, dividendoId) => {
    const state = get().dados;
    if (!state) return;
    await gravarFii(set, state, removerDividendoFiiComReceita(state, ativoId, dividendoId));
  },

  obterAtivosFiiAtivos: () => {
    const state = get().dados;
    if (!state) return [];
    return state.ativosFii.filter((a) => a.ativo);
  },

  atualizarCotacoesFii: async () => {
    const state = get().dados;
    if (!state) return { atualizados: 0 };
    const ativos = state.ativosFii.filter((a) => a.ativo);
    if (ativos.length === 0) return { atualizados: 0 };

    const token = storage.lerTokenBrapi() ?? "";
    const { precos, dividendos, faixas, erro } = await buscarCotacoesFii(
      ativos.map((a) => a.ticker),
      token
    );
    if (Object.keys(precos).length === 0 && Object.keys(dividendos).length === 0) return { atualizados: 0, erro };

    const atual = get().dados;
    if (!atual) return { atualizados: 0, erro };
    const ids = { novoId: gerarId, agora: new Date().toISOString() };

    const comPreco = atual.ativosFii.map((a) =>
      a.ticker in precos
        ? { ...a, precoAtualCota: precos[a.ticker], precoAtualCotaDaApi: true, ...(faixas?.[a.ticker] ? { faixa12Meses: faixas[a.ticker] } : {}) }
        : a
    );
    let fiiState: EstadoFii = { ativosFii: comPreco };
    for (const [ticker, lista] of Object.entries(dividendos)) {
      const ativo = fiiState.ativosFii.find((a) => a.ticker === ticker);
      if (!ativo) continue;
      for (const entrada of lista) {
        fiiState = registrarDividendoFiiSemReceita(fiiState, ativo.id, { ...entrada, daApi: true }, ids);
      }
    }

    const comReceitas = sincronizarReceitasDividendos({ ...atual, ativosFii: fiiState.ativosFii }, hojeISO(), ids);
    await gravarFii(set, atual, comReceitas);
    return { atualizados: Object.keys(precos).length, erro };
  },

  // ==================== Mercado ====================

  salvarCompraMercado: async (entrada, despesa) => {
    const state = get().dados;
    if (!state) return;
    const ids = { novoId: gerarId, agora: new Date().toISOString() };
    const novo = despesa ? registrarCompraComDespesa(state, entrada, despesa, ids) : registrarCompra(state, entrada, ids);
    await gravarMercado(set, state, novo);
  },

  atualizarCompraMercado: async (id, entrada) => {
    const state = get().dados;
    if (!state) return;
    await gravarMercado(set, state, substituirCompraComDespesa(state, id, entrada, gerarId));
  },

  excluirCompraMercado: async (id) => {
    const state = get().dados;
    if (!state) return;
    await gravarMercado(set, state, removerCompraComDespesa(state, id));
  },

  excluirDespesaDeCompra: async (transacaoId, excluirCompra) => {
    const state = get().dados;
    if (!state) return;
    await gravarMercado(set, state, removerDespesaDaCompra(state, transacaoId, excluirCompra));
  },

  renomearProdutoMercado: async (id, nome, marca, departamentoId) => {
    const state = get().dados;
    if (!state) return "ok";
    const produtos = renomearProduto(state.produtosMercado, id, nome, marca, departamentoId);
    if (produtos === "duplicado") return "duplicado";
    await gravarMercado(set, state, { produtosMercado: produtos, comprasMercado: state.comprasMercado });
    return "ok";
  },

  adicionarProdutoCatalogoMercado: async (dados) => {
    const state = get().dados;
    if (!state) return "ok";
    const produtos = adicionarProdutoCatalogo(state.produtosMercado, dados, gerarId);
    if (produtos === "duplicado") return "duplicado";
    await gravarMercado(set, state, { produtosMercado: produtos, comprasMercado: state.comprasMercado });
    return "ok";
  },

  definirRepoeRegularmenteMercado: async (id, ativo) => {
    const state = get().dados;
    if (!state) return;
    const produtos = definirRepoeRegularmente(state.produtosMercado, id, ativo);
    await gravarMercado(set, state, { produtosMercado: produtos, comprasMercado: state.comprasMercado });
  },

  definirQuantidadeCostumeiraMercado: async (id, quantidade) => {
    const state = get().dados;
    if (!state) return;
    const produtos = definirQuantidadeCostumeira(state.produtosMercado, id, quantidade);
    await gravarMercado(set, state, { produtosMercado: produtos, comprasMercado: state.comprasMercado });
  },

  renomearItemCatalogoMercado: async (ids, nome, departamentoId) => {
    const state = get().dados;
    if (!state) return "ok";
    const produtos = renomearItemCatalogo(state.produtosMercado, ids, nome, departamentoId);
    if (produtos === "duplicado") return "duplicado";
    await gravarMercado(set, state, { produtosMercado: produtos, comprasMercado: state.comprasMercado });
    return "ok";
  },

  removerProdutoMercado: async (id) => {
    const state = get().dados;
    if (!state) return;
    const produtos = removerProdutoCatalogo(state.produtosMercado, state.comprasMercado, id);
    await gravarMercado(set, state, { produtosMercado: produtos, comprasMercado: state.comprasMercado });
  },

  // ==================== Carro ====================

  adicionarCalibragem: async ({ data, psi }) => {
    const state = get().dados;
    if (!state) return;
    const calibragem = psi === undefined ? { id: gerarId(), data } : { id: gerarId(), data, psi };
    await gravarCarro(set, state, { calibragens: [...state.calibragens, calibragem] });
  },

  excluirCalibragem: async (id) => {
    const state = get().dados;
    if (!state) return;
    await gravarCarro(set, state, { calibragens: state.calibragens.filter((c) => c.id !== id) });
  },

  // ==================== Jiu-jitsu ====================

  adicionarTecnica: async (entrada) => {
    const state = get().dados;
    if (!state) return "ok";
    const r = incluirTecnica(state.tecnicas, entrada, gerarId());
    if (typeof r === "string") return r;
    await gravarJiujitsu(set, state, { tecnicas: r });
    return "ok";
  },

  editarTecnica: async (id, entrada) => {
    const state = get().dados;
    if (!state) return "ok";
    const r = substituirTecnica(state.tecnicas, id, entrada);
    if (typeof r === "string") return r;
    await gravarJiujitsu(set, state, { tecnicas: r });
    return "ok";
  },

  excluirTecnica: async (id) => {
    const state = get().dados;
    if (!state) return "ok";
    await gravarJiujitsu(set, state, { tecnicas: removerTecnica(state.tecnicas, id) });
    return "ok";
  },

  registrarSessaoJiujitsu: async (tecnicaIds, gruposMusculares, lutei) => {
    const state = get().dados;
    if (!state) return;
    const sessoes = registrarSessao(state.sessoesJiujitsu, tecnicaIds, gruposMusculares, hojeISO(), gerarId(), lutei);
    await gravarJiujitsu(set, state, { sessoesJiujitsu: sessoes });
  },

  // ==================== Academia ====================

  criarTreinoAcademia: async (entrada) => {
    const state = get().dados;
    if (!state) return "ok";
    const r = criarTreino(state.treinosAcademia, entrada, gerarId());
    if (typeof r === "string") return r;
    await gravarAcademia(set, state, { treinosAcademia: r });
    return "ok";
  },

  editarTreinoAcademia: async (id, entrada) => {
    const state = get().dados;
    if (!state) return "ok";
    const r = editarTreino(state.treinosAcademia, id, entrada);
    if (typeof r === "string") return r;
    await gravarAcademia(set, state, { treinosAcademia: r });
    return "ok";
  },

  excluirTreinoAcademia: async (id) => {
    const state = get().dados;
    if (!state) return;
    await gravarAcademia(set, state, { treinosAcademia: removerTreino(state.treinosAcademia, id) });
  },

  registrarSerieAcademia: async (entrada) => {
    const state = get().dados;
    if (!state) return;
    const series = registrarSerie(state.seriesAcademia, entrada, gerarId(), new Date().toISOString());
    await gravarAcademia(set, state, { seriesAcademia: series });
  },

  excluirSerieAcademia: async (id) => {
    const state = get().dados;
    if (!state) return;
    await gravarAcademia(set, state, { seriesAcademia: removerSerie(state.seriesAcademia, id) });
  },

  iniciarExecucaoTreino: async (treinoId) => {
    const state = get().dados;
    if (!state) return;
    const treino = state.treinosAcademia.find((t) => t.id === treinoId);
    if (!treino) return;
    const agora = new Date().toISOString();
    const execucoes = iniciarExecucao(state.execucoesTreino, treino, gerarId(), agora, hojeISO());
    await gravarAcademia(set, state, { execucoesTreino: execucoes });
  },

  finalizarExecucaoTreino: async (execucaoId) => {
    const state = get().dados;
    if (!state) return;
    const execucoes = finalizarExecucao(state.execucoesTreino, execucaoId, new Date().toISOString());
    await gravarAcademia(set, state, { execucoesTreino: execucoes });
  },

  adicionarAparelhoExecucao: async (execucaoId, aparelhoId) => {
    const state = get().dados;
    if (!state) return;
    await gravarAcademia(set, state, { execucoesTreino: adicionarAparelhoExecucao(state.execucoesTreino, execucaoId, aparelhoId) });
  },

  removerAparelhoExecucao: async (execucaoId, aparelhoId) => {
    const state = get().dados;
    if (!state) return;
    await gravarAcademia(set, state, { execucoesTreino: removerAparelhoExecucao(state.execucoesTreino, execucaoId, aparelhoId) });
  },
}));
