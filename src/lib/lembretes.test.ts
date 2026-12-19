import { describe, it, expect } from "vitest";
import { planejarLembretes } from "@/lib/lembretes";
import { adicionarDias } from "@/lib/datas-serie";
import type { Calibragem, Config, ExecucaoTreino, Transacao } from "@/types";

function despesa(id: string, data: string, campos: Partial<Transacao> = {}): Transacao {
  return {
    id,
    tipo: "despesa",
    tipoRecorrencia: "unica",
    descricao: "Conta",
    valor: 100,
    data,
    categoriaId: "c",
    subtipoId: null,
    contaId: "c1",
    cartaoId: null,
    parcelaAtual: 1,
    totalParcelas: 1,
    grupoParcelaId: null,
    intervaloDias: null,
    criadoEm: "",
    confirmada: false,
    ...campos,
  };
}

function dados(transacoes: Transacao[], calibragens: Calibragem[] = [], config: Partial<Config> = {}) {
  return { transacoes, calibragens, config: config as Config };
}

const AGORA = new Date(2026, 10, 30, 8, 0);

describe("planejarLembretes", () => {
  it("agrupa as Despesas não confirmadas do mesmo dia num lembrete às 09:00", () => {
    const r = planejarLembretes(dados([despesa("a", "2026-12-02"), despesa("b", "2026-12-02", { valor: 50 })]), AGORA);
    expect(r).toHaveLength(1);
    expect(r[0].id).toBe("pagar-2026-12-02");
    expect(r[0].quando).toEqual(new Date(2026, 11, 2, 9, 0));
    expect(r[0].corpo).toContain("2 despesas");
    expect(r[0].destino).toBe("/(tabs)/transacoes");
  });
  it("ignora receita, despesa confirmada e despesa além de 60 dias", () => {
    const r = planejarLembretes(
      dados([
        despesa("r", "2026-12-02", { tipo: "receita" }),
        despesa("c", "2026-12-02", { confirmada: true }),
        despesa("longe", adicionarDias("2026-11-30", 61)),
      ]),
      AGORA
    );
    expect(r).toEqual([]);
  });
  it("despesa de hoje só entra se o horário ainda não passou", () => {
    const hoje = [despesa("a", "2026-11-30")];
    expect(planejarLembretes(dados(hoje), new Date(2026, 10, 30, 10, 0))).toEqual([]);
    expect(planejarLembretes(dados(hoje), new Date(2026, 10, 30, 9, 0, 0))).toEqual([]);
    expect(planejarLembretes(dados(hoje), new Date(2026, 10, 30, 8, 0))).toHaveLength(1);
  });
  it("calibragem em dia já deixa agendado o aviso diário a partir do vencimento", () => {
    const r = planejarLembretes(dados([], [{ id: "k", data: "2026-11-20" }]), AGORA);
    expect(r).toHaveLength(14);
    expect(r[0].id).toBe("calibrar-2026-12-05");
    expect(r[13].id).toBe("calibrar-2026-12-18");
    expect(r[0].destino).toBe("/carro");
  });
  it("calibragem atrasada avisa todo dia nos próximos 14 dias", () => {
    const r = planejarLembretes(dados([], [{ id: "k", data: "2026-11-20" }]), new Date(2026, 11, 10, 8, 0));
    expect(r).toHaveLength(14);
    expect(r[0].id).toBe("calibrar-2026-12-10");
    expect(r[13].id).toBe("calibrar-2026-12-23");
  });
  it("sem calibragem registrada não há aviso de calibragem", () => {
    expect(planejarLembretes(dados([], []), AGORA)).toEqual([]);
  });
  it("respeita o horário configurado, cai em 09:00 se for inválido e some se desligado", () => {
    const t = [despesa("a", "2026-12-02")];
    expect(planejarLembretes(dados(t, [], { horaLembrete: "07:30" }), AGORA)[0].quando).toEqual(new Date(2026, 11, 2, 7, 30));
    expect(planejarLembretes(dados(t, [], { horaLembrete: "25:99" }), AGORA)[0].quando).toEqual(new Date(2026, 11, 2, 9, 0));
    expect(planejarLembretes(dados(t, [], { lembretesAtivos: false }), AGORA)).toEqual([]);
  });
  it("corta em 60 lembretes, os mais próximos primeiro", () => {
    const transacoes = Array.from({ length: 60 }, (_, i) => despesa(`d${i}`, adicionarDias("2026-11-30", i + 1)));
    const r = planejarLembretes(dados(transacoes, [{ id: "k", data: "2026-10-01" }]), AGORA);
    expect(r).toHaveLength(60);
    const tempos = r.map((l) => l.quando.getTime());
    expect([...tempos].sort((a, b) => a - b)).toEqual(tempos);
  });
});

describe("lembrete de reposição do mercado", () => {
  const compraDe = (id: string, data: string, itens: { produtoId: string; quantidade: number; sobra?: number }[]) => ({
    id,
    data,
    origem: "presencial" as const,
    taxas: [],
    descontos: [],
    criadoEm: `${data}T00:00:00Z`,
    itens: itens.map((i, n) => ({
      id: `${id}-${n}`,
      produtoId: i.produtoId,
      embalagem: { valor: 1, unidade: "un" as const },
      quantidade: i.quantidade,
      precoPorEmbalagem: 1,
      ...(i.sobra !== undefined ? { sobra: i.sobra } : {}),
    })),
  });
  const base = (compras: ReturnType<typeof compraDe>[], produtos = [{ id: "tap", nome: "Tapioca" }]) => ({
    ...dados([]),
    produtosMercado: produtos,
    comprasMercado: compras,
  });

  it("agenda no dia em que o estoque estimado chega a 10% do ciclo", () => {
    const r = planejarLembretes(
      base([
        compraDe("a", "2026-11-01", [{ produtoId: "tap", quantidade: 8 }]),
        compraDe("b", "2026-11-27", [{ produtoId: "tap", quantidade: 7, sobra: 2 }]),
      ]),
      AGORA
    );
    expect(r).toHaveLength(1);
    expect(r[0].id).toBe("repor-2027-01-02");
    expect(r[0].quando).toEqual(new Date(2027, 0, 2, 9, 0));
    expect(r[0].destino).toBe("/(tabs)/mercado");
    expect(r[0].corpo).toContain("Tapioca");
  });
  it("aviso que já passou há pouco vira lembrete de hoje", () => {
    const r = planejarLembretes(
      base([
        compraDe("a", "2026-10-01", [{ produtoId: "tap", quantidade: 8 }]),
        compraDe("b", "2026-10-31", [{ produtoId: "tap", quantidade: 8 }]),
      ]),
      AGORA
    );
    expect(r.map((l) => l.id)).toEqual(["repor-2026-11-30"]);
  });
  it("ignora produto cujo aviso passou há mais de 14 dias", () => {
    const r = planejarLembretes(
      base([
        compraDe("a", "2026-09-01", [{ produtoId: "tap", quantidade: 8 }]),
        compraDe("b", "2026-10-01", [{ produtoId: "tap", quantidade: 8 }]),
      ]),
      AGORA
    );
    expect(r).toEqual([]);
  });
  it("junta produtos do mesmo dia num lembrete só", () => {
    const itens = (qtd: number) => [
      { produtoId: "tap", quantidade: qtd },
      { produtoId: "arroz", quantidade: qtd },
    ];
    const r = planejarLembretes(
      base(
        [compraDe("a", "2026-10-01", itens(8)), compraDe("b", "2026-10-31", itens(8))],
        [{ id: "tap", nome: "Tapioca" }, { id: "arroz", nome: "Arroz" }]
      ),
      AGORA
    );
    expect(r).toHaveLength(1);
    expect(r[0].corpo).toContain("2 produtos");
  });
  it("sem ciclo completo não agenda nada", () => {
    expect(planejarLembretes(base([compraDe("a", "2026-11-01", [{ produtoId: "tap", quantidade: 8 }])]), AGORA)).toEqual([]);
  });
});

describe("lembrete de dividendo do FII", () => {
  const ativoFii = (p: Partial<{ id: string; ticker: string; diaDividendo: number; ativo: boolean }> = {}) => ({
    id: "f1", ticker: "XPTO11", segmento: "tijolo" as const, diaDividendo: 15, compras: [], dividendos: [], ativo: true, criadoEm: "", ...p,
  });

  it("agenda no próximo dia do dividendo, hoje é 2026-11-30 e o dia é 15", () => {
    const r = planejarLembretes({ ...dados([]), ativosFii: [ativoFii()] }, AGORA);
    expect(r).toHaveLength(1);
    expect(r[0].id).toBe("dividendo-f1-2026-12-15");
    expect(r[0].destino).toBe("/investimentos");
    expect(r[0].corpo).toContain("XPTO11");
  });

  it("dia do dividendo já maior que hoje no mesmo mês cai neste mês", () => {
    const r = planejarLembretes({ ...dados([]), ativosFii: [ativoFii({ diaDividendo: 5 })] }, new Date(2026, 10, 1, 8, 0));
    expect(r[0].id).toBe("dividendo-f1-2026-11-05");
  });

  it("dia maior que o mês tem é limitado ao último dia dele", () => {
    const r = planejarLembretes({ ...dados([]), ativosFii: [ativoFii({ diaDividendo: 31 })] }, new Date(2026, 1, 20, 8, 0));
    expect(r[0].id).toBe("dividendo-f1-2026-02-28");
  });

  it("ativo inativo não gera lembrete", () => {
    expect(planejarLembretes({ ...dados([]), ativosFii: [ativoFii({ ativo: false })] }, AGORA)).toEqual([]);
  });
});

const INICIO_1H_ANTES = new Date(2026, 10, 30, 7, 0).toISOString();

function execucao(p: Partial<ExecucaoTreino> = {}): ExecucaoTreino {
  return { id: "e1", treinoId: "t1", data: "2026-11-30", aparelhoIds: ["supino-reto"], inicio: INICIO_1H_ANTES, ...p };
}

describe("lembrete de treino em andamento", () => {
  it("agenda 2h depois do início de uma execução ainda sem fim", () => {
    const r = planejarLembretes({ ...dados([]), execucoesTreino: [execucao()] }, AGORA);
    expect(r).toHaveLength(1);
    expect(r[0].id).toBe("treino-e1");
    expect(r[0].destino).toBe("/academia");
    expect(r[0].quando).toEqual(new Date(new Date(INICIO_1H_ANTES).getTime() + 2 * 60 * 60 * 1000));
  });

  it("execução já finalizada não gera lembrete", () => {
    const r = planejarLembretes({ ...dados([]), execucoesTreino: [execucao({ fim: new Date(2026, 10, 30, 7, 30).toISOString() })] }, AGORA);
    expect(r).toEqual([]);
  });

  it("lembrete no passado é filtrado, como os outros tipos", () => {
    const r = planejarLembretes(
      { ...dados([]), execucoesTreino: [execucao({ inicio: new Date(2020, 0, 1, 8, 0).toISOString() })] },
      AGORA
    );
    expect(r).toEqual([]);
  });
});
