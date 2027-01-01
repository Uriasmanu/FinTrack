import type { GrupoMuscular } from "@/lib/corpo";

export type TipoTransacao = "receita" | "despesa";

export type TipoRecorrencia = "unica" | "recorrente" | "recorrente_personalizado" | "parcelado";

export type TipoConta = "corrente" | "poupanca" | "investimento" | "ticket";

export type StatusMeta = "em_andamento" | "concluida" | "cancelada";

export type TipoMeta = "padrao" | "personalizado";

export type Tema = "claro" | "escuro";

export interface Transacao {
  id: string;
  tipo: TipoTransacao;
  tipoRecorrencia: TipoRecorrencia;
  descricao: string;
  valor: number;
  data: string;
  categoriaId: string;
  subtipoId: string | null;
  contaId: string;
  cartaoId: string | null;
  parcelaAtual: number;
  totalParcelas: number;
  grupoParcelaId: string | null;
  intervaloDias: number | null;
  criadoEm: string;
  confirmada: boolean;
  litros?: number;
  kmRodados?: number;
  /** Km total do hodômetro no abastecimento; os km rodados vêm da diferença para o abastecimento anterior. */
  kmHodometro?: number;
  precoPorLitro?: number;
  /** Abastecimento feito longe da reserva; o ciclo que ele fecha não entra na média do tanque. */
  foraDaReserva?: boolean;
  compraMercadoId?: string;
  /** Marca a transação gerada no vencimento da fatura; ausente nas compras normais do cartão. */
  pagamentoFaturaCartaoId?: string | null;
  /** Vencimento do ciclo que esta fatura paga; fica fixo mesmo se a data for alterada ao efetivar. */
  vencimentoFatura?: string;
  compraFiiId?: string | null;
  dividendoFiiId?: string | null;
  /** Mesmo id nas duas pernas (despesa na origem, receita no destino) de uma Transferência. */
  transferenciaId?: string | null;
}

export interface Calibragem {
  id: string;
  data: string;
  psi?: number;
}

export type TipoTecnica =
  | "chamada_guarda"
  | "guarda"
  | "passagem"
  | "controle"
  | "raspagem"
  | "queda"
  | "finalizacao";

export type ContextoTecnica = "pesado" | "azul" | "roxa" | "marrom" | "preta";

export interface Tecnica {
  id: string;
  nome: string;
  tipo: TipoTecnica;
  confianca: number;
  /** Notas opcionais em outros contextos; a base vale contra faixa branca e parceiro leve. */
  contextos?: Partial<Record<ContextoTecnica, number>>;
  /** Nota de 0 a 10 de quanto o usuário se defende desta técnica quando aplicada nele. */
  defesa?: number;
  /** Técnica que o usuário só defende; fica fora das médias de Confiança. */
  soDefesa?: true;
  /** Contadores só existem em técnica do Tipo Finalização. */
  finalizei?: number;
  finalizaram?: number;
}

export type EntradaTecnica = Omit<Tecnica, "id">;

/** Sessão de Jiu-jitsu: técnicas treinadas num dia, e os grupos musculares sentidos naquele treino. */
export interface SessaoJiujitsu {
  id: string;
  data: string;
  tecnicaIds: string[];
  gruposMusculares: GrupoMuscular[];
  /** Houve luta (rolo) além do treino de posição; ausente em sessões antigas. */
  lutei?: boolean;
}

export type EntradaSessaoJiujitsu = Omit<SessaoJiujitsu, "id">;

export interface Categoria {
  id: string;
  nome: string;
  cor: string;
  icone: string;
  tipo: TipoTransacao | "ambos";
}

export interface Conta {
  id: string;
  banco: string;
  saldoInicial: number;
  tipo: TipoConta;
  saldoMinimo?: number;
  dataCriacao?: string;
  criadoEm?: string;
  atualizadoEm?: string;
}

export interface Cartao {
  id: string;
  nome: string;
  bandeira: string;
  limite: number;
  diaFechamento: number;
  diaVencimento: number;
  /** Conta debitada no vencimento, pelo total da fatura fechada. */
  contaId: string;
}

export interface Meta {
  id: string;
  nome: string;
  tipo: TipoMeta;
  ativo: boolean;
  valorAlvo: number;
  valorAtual: number;
  meses: number;
  parcelaMensal: number;
  dataInicio: string;
  dataFim: string;
  status: StatusMeta;
  receitasBase: string[];
  contaId?: string;
}

export interface Multiplicadores {
  viverDeRenda: number;
  reservaEmergencia: number;
  guardarPorMes: number;
  contaFixa: number;
  lazer: number;
}

export interface Config {
  salario: number;
  tema: Tema;
  moeda: string;
  multiplicadores: Multiplicadores;
  criadoEm?: string;
  intervaloCalibragemDias?: number;
  horaLembrete?: string;
  lembretesAtivos?: boolean;
  /** Última leitura do hodômetro parcial, para o tanque do carro. */
  leituraKm?: { data: string; km: number };
  /** Intervalo sugerido para a repetição de combustível que o usuário recusou. */
  intervaloCombustivelRecusado?: number;
  placaCarro?: string;
}

export interface CompraFii {
  id: string;
  data: string;
  quantidadeCotas: number;
  /** null quando é uma cota antiga e o preço pago não é lembrado. */
  precoCota: number | null;
  criadoEm: string;
}

export interface DividendoFii {
  id: string;
  competencia: string;
  dataRecebimento: string;
  valorPorCota: number;
  /** true quando veio da sincronização automática com a brapi.dev, em vez de digitado manualmente. */
  daApi?: boolean;
  criadoEm: string;
}

export type SegmentoFii = "tijolo" | "papel" | "hibrido" | "fof";

export interface AtivoFii {
  id: string;
  ticker: string;
  segmento: SegmentoFii;
  diaDividendo: number;
  contaDividendoId?: string;
  compras: CompraFii[];
  dividendos: DividendoFii[];
  /** Meses (AAAA-MM) que já tiveram receita criada; apagar a receita não a recria. */
  receitasGeradas?: string[];
  observacoes?: string;
  /** Editado livremente no card; usado para projetar o recebimento quando não é igual ao último dividendo registrado. */
  dividendoEsperadoPorCota?: number;
  /** Editado livremente no card; substitui o preço médio de compra no cálculo da posição quando o usuário sabe o valor atual da cota. */
  precoAtualCota?: number;
  /** true quando precoAtualCota veio da sincronização automática com a brapi.dev, em vez de digitado manualmente. */
  precoAtualCotaDaApi?: boolean;
  /** Mínimo e máximo de 12 meses da cota, vindos da brapi.dev na última sincronização. */
  faixa12Meses?: { minimo: number; maximo: number };
  ativo: boolean;
  criadoEm: string;
}

export type UnidadeMedida = "un" | "kg" | "g" | "L" | "ml";

export type OrigemCompra = "ifood" | "presencial" | "outra";

export interface ProdutoMercado {
  id: string;
  nome: string;
  marca?: string;
  departamentoId?: string;
  /** Comprado pelo peso real, como no açougue; a próxima compra já abre por peso. */
  vendidoPorPeso?: true;
  /** Candidato automático toda vez que uma nova Rodada de Compra é montada. */
  repoeRegularmente?: true;
  /** Só usada para preencher uma linha nova quando o Produto ainda não tem nenhuma Compra de Mercado. */
  quantidadeCostumeira?: { valor: string; unidade: UnidadeMedida };
}

export interface Embalagem {
  valor: number;
  unidade: UnidadeMedida;
}

export interface ItemMercado {
  id: string;
  produtoId: string;
  embalagem: Embalagem;
  quantidade: number;
  precoPorEmbalagem: number;
  /** Quanto do Produto ainda havia em casa ao comprar; ausente vale 0. */
  sobra?: number;
}

export interface AjusteCompra {
  descricao: string;
  valor: number;
}

export interface CompraMercado {
  id: string;
  data: string;
  origem: OrigemCompra;
  itens: ItemMercado[];
  taxas: AjusteCompra[];
  descontos: AjusteCompra[];
  observacoes?: string;
  criadoEm: string;
}

export interface LinhaEntradaMercado {
  nome: string;
  marca?: string;
  departamentoId?: string;
  embalagem: Embalagem;
  quantidade: number;
  precoPorEmbalagem: number;
  sobra?: number;
  /** true marca o produto como vendido por peso; false remove a marca; ausente mantém. */
  vendidoPorPeso?: boolean;
}

export interface EntradaCompraMercado {
  data: string;
  origem: OrigemCompra;
  linhas: LinhaEntradaMercado[];
  taxas: AjusteCompra[];
  descontos: AjusteCompra[];
  observacoes?: string;
}

export interface TreinoAcademia {
  id: string;
  nome: string;
  /** Ids de AparelhoAcademia, do catálogo fixo em @/lib/academia. */
  aparelhoIds: string[];
}

export type EntradaTreinoAcademia = Omit<TreinoAcademia, "id">;

export interface SerieAcademia {
  id: string;
  treinoId: string;
  aparelhoId: string;
  data: string;
  carga: number;
  reps: number;
  /** Só em cardio: tempo feito, com carga e reps em 0. */
  minutos?: number;
  /** Só em cardio: nível/intensidade da máquina, opcional. */
  nivel?: number;
  serie: number;
  criadoEm: string;
  /** Execução em que a série foi registrada; ausente em séries de antes dessa funcionalidade. */
  execucaoId?: string;
}

export type EntradaSerieAcademia = Omit<SerieAcademia, "id" | "criadoEm">;

/** Treino executado de verdade num dia: separado do treino planejado (TreinoAcademia), que não muda. */
export interface ExecucaoTreino {
  id: string;
  treinoId: string;
  data: string;
  /** Aparelhos do treino naquele dia: começa como cópia do planejado, mas pode ganhar/perder itens só ali. */
  aparelhoIds: string[];
  inicio: string;
  fim?: string;
  duracaoSegundos?: number;
}

export interface DadosApp {
  transacoes: Transacao[];
  categorias: Categoria[];
  contas: Conta[];
  cartoes: Cartao[];
  metas: Meta[];
  config: Config;
  ativosFii: AtivoFii[];
  produtosMercado: ProdutoMercado[];
  comprasMercado: CompraMercado[];
  calibragens: Calibragem[];
  tecnicas: Tecnica[];
  sessoesJiujitsu: SessaoJiujitsu[];
  treinosAcademia: TreinoAcademia[];
  seriesAcademia: SerieAcademia[];
  execucoesTreino: ExecucaoTreino[];
}
