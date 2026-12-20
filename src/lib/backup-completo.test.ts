import { describe, it, expect } from "vitest";
import { obterConfigDefault } from "@/data/defaults";
import { parseBackup } from "@/lib/backup";
import type { DadosApp } from "@/types";

/** Tipado como DadosApp: coleção nova em DadosApp quebra a compilação até entrar aqui. */
const completo: DadosApp = {
  transacoes: [
    {
      id: "t1", tipo: "despesa", tipoRecorrencia: "unica", descricao: "Gasolina", valor: 200, data: "2026-11-27",
      categoriaId: "combustivel", subtipoId: null, contaId: "c1", cartaoId: "k1", parcelaAtual: 1, totalParcelas: 1,
      grupoParcelaId: null, intervaloDias: null, criadoEm: "2026-11-27T10:00:00Z", confirmada: true,
      litros: 40, kmRodados: 480, precoPorLitro: 5, foraDaReserva: true,
    },
    {
      id: "t2", tipo: "despesa", tipoRecorrencia: "unica", descricao: "Compra de mercado (iFood)", valor: 30, data: "2026-12-01",
      categoriaId: "alimentacao", subtipoId: null, contaId: "c1", cartaoId: null, parcelaAtual: 1, totalParcelas: 1,
      grupoParcelaId: null, intervaloDias: null, criadoEm: "2026-12-01T10:00:00Z", confirmada: false,
      compraMercadoId: "compra1",
    },
  ],
  categorias: [{ id: "alimentacao", nome: "Alimentação", cor: "#111111", icone: "restaurant", tipo: "despesa" }],
  contas: [{ id: "c1", banco: "Banco", saldoInicial: 1000, tipo: "corrente" }],
  cartoes: [{ id: "k1", nome: "Cartão", bandeira: "visa", limite: 3000, diaFechamento: 5, diaVencimento: 12, contaId: "c1" }],
  metas: [
    {
      id: "m1", nome: "Reserva", tipo: "personalizado", ativo: true, valorAlvo: 10000, valorAtual: 500, meses: 12,
      parcelaMensal: 800, dataInicio: "2026-01-01", dataFim: "2026-12-31", status: "em_andamento", receitasBase: ["salario"],
    },
  ],
  ativosFii: [
    {
      id: "f1", ticker: "XPTO11", segmento: "tijolo", diaDividendo: 15, ativo: true, criadoEm: "2026-01-10T00:00:00Z",
      compras: [{ id: "cf1", data: "2026-01-10", quantidadeCotas: 10, precoCota: 100, criadoEm: "2026-01-10T00:00:00Z" }],
      dividendos: [{ id: "df1", competencia: "2026-10", dataRecebimento: "2026-10-15", valorPorCota: 1, criadoEm: "2026-10-15T00:00:00Z" }],
    },
  ],
  produtosMercado: [
    { id: "p1", nome: "Tapioca", marca: "Dona Maria", departamentoId: "graos-cereais" },
    { id: "p2", nome: "Sabão", departamentoId: "limpeza" },
    { id: "p3", nome: "Contra filé", departamentoId: "carnes-peixes", vendidoPorPeso: true },
    { id: "p4", nome: "Água de coco", repoeRegularmente: true, quantidadeCostumeira: { valor: "2", unidade: "un" } },
  ],
  comprasMercado: [
    {
      id: "compra1", data: "2026-12-01", origem: "ifood", taxas: [{ descricao: "Entrega", valor: 5 }],
      descontos: [{ descricao: "Cupom", valor: 2 }], observacoes: "Pedido grande", criadoEm: "2026-12-01T10:00:00Z",
      itens: [
        { id: "i1", produtoId: "p1", embalagem: { valor: 500, unidade: "g" }, quantidade: 7, precoPorEmbalagem: 4, sobra: 2 },
        { id: "i2", produtoId: "p2", embalagem: { valor: 1, unidade: "L" }, quantidade: 1, precoPorEmbalagem: 5 },
      ],
    },
  ],
  calibragens: [{ id: "cal1", data: "2026-11-20", psi: 32 }],
  sessoesJiujitsu: [{ id: "sj1", data: "2026-12-19", tecnicaIds: ["b"], gruposMusculares: ["abdomen", "quadriceps"], lutei: true }],
  treinosAcademia: [{ id: "tr1", nome: "Treino A — Peito e tríceps", aparelhoIds: ["supino-reto", "triceps-polia"] }],
  seriesAcademia: [
    { id: "sa1", treinoId: "tr1", aparelhoId: "supino-reto", data: "2026-12-19", carga: 40, reps: 10, serie: 1, criadoEm: "2026-12-19T10:00:00Z", execucaoId: "ex1" },
    { id: "sa2", treinoId: "tr1", aparelhoId: "bicicleta", data: "2026-12-19", carga: 0, reps: 0, minutos: 30, nivel: 5, serie: 1, criadoEm: "2026-12-19T10:30:00Z", execucaoId: "ex1" },
  ],
  execucoesTreino: [
    { id: "ex1", treinoId: "tr1", data: "2026-12-19", aparelhoIds: ["supino-reto", "triceps-polia"], inicio: "2026-12-19T10:00:00Z", fim: "2026-12-19T10:48:00Z", duracaoSegundos: 2880 },
  ],
  tecnicas: [
    { id: "a", nome: "Puxada de guarda", tipo: "chamada_guarda", confianca: 4 },
    { id: "b", nome: "Guarda fechada", tipo: "guarda", confianca: 7, contextos: { pesado: 6, azul: 4, preta: 0 } },
    { id: "c", nome: "Costas", tipo: "controle", confianca: 6, defesa: 4 },
    { id: "f", nome: "Leglock", tipo: "finalizacao", confianca: 0, soDefesa: true, defesa: 3 },
    { id: "d", nome: "Queda de quadril", tipo: "queda", confianca: 3 },
    { id: "e", nome: "Triângulo", tipo: "finalizacao", confianca: 6, finalizei: 3, finalizaram: 2 },
  ],
  config: {
    ...obterConfigDefault(),
    intervaloCalibragemDias: 20,
    horaLembrete: "08:30",
    lembretesAtivos: false,
    leituraKm: { data: "2026-12-01", km: 70 },
    intervaloCombustivelRecusado: 13,
  },
};

describe("exportar e importar sem perda", () => {
  it("devolve o mesmo estado, com todos os campos novos", () => {
    expect(parseBackup(JSON.stringify(completo))).toEqual(completo);
  });
  it("importar de novo o que foi importado não muda nada", () => {
    const primeiro = parseBackup(JSON.stringify(completo))!;
    expect(parseBackup(JSON.stringify(primeiro))).toEqual(primeiro);
  });
  it("cada coleção de DadosApp chega ao resultado", () => {
    const r = parseBackup(JSON.stringify(completo))!;
    for (const chave of Object.keys(completo) as (keyof DadosApp)[]) {
      expect(r[chave], chave).toBeDefined();
    }
  });
});
