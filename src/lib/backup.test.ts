import { describe, it, expect } from "vitest";
import { parseBackup, lerArmazenado } from "@/lib/backup";

describe("parseBackup — técnicas", () => {
  it("backup sem tecnicas ganha lista vazia", () => {
    expect(parseBackup('{"transacoes": []}')!.tecnicas).toEqual([]);
  });
  it("técnica inválida é descartada", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        tecnicas: [
          { id: "g1", nome: "  Guarda fechada ", tipo: "guarda", confianca: 7 },
          { id: "a", nome: "  ", tipo: "guarda", confianca: 5 },
          { id: "b", nome: "B", tipo: "voo", confianca: 5 },
          { id: "c", nome: "C", tipo: "guarda", confianca: 11 },
          { id: "d", nome: "D", tipo: "guarda", confianca: 7.5 },
          { nome: "E", tipo: "guarda", confianca: 1 },
          { id: "g1", nome: "Repetida", tipo: "guarda", confianca: 2 },
        ],
      })
    );
    expect(d!.tecnicas).toEqual([{ id: "g1", nome: "Guarda fechada", tipo: "guarda", confianca: 7 }]);
  });
  it("tipo contencao vira controle", () => {
    const d = parseBackup(
      JSON.stringify({ transacoes: [], tecnicas: [{ id: "c1", nome: "Costas", tipo: "contencao", confianca: 6 }] })
    )!;
    expect(d.tecnicas).toEqual([{ id: "c1", nome: "Costas", tipo: "controle", confianca: 6 }]);
  });
  it("aceita os tipos novos", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        tecnicas: [
          { id: "a", nome: "A", tipo: "chamada_guarda", confianca: 1 },
          { id: "b", nome: "B", tipo: "queda", confianca: 1 },
        ],
      })
    )!;
    expect(d.tecnicas.map((t) => t.tipo)).toEqual(["chamada_guarda", "queda"]);
  });
  it("migra as listas por posição para os contadores da Finalização", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        tecnicas: [
          { id: "tri", nome: "Triângulo", tipo: "finalizacao", confianca: 6, finalizacoesSofridas: [{ finalizacaoId: "tri", vezes: 1 }] },
          { id: "kim", nome: "Kimura", tipo: "finalizacao", confianca: 4 },
          {
            id: "gf",
            nome: "Guarda fechada",
            tipo: "guarda",
            confianca: 7,
            finalizacoesSofridas: [
              { finalizacaoId: "tri", vezes: 2 },
              { finalizacaoId: "tri", vezes: 1 },
              { finalizacaoId: "nao", vezes: 3 },
              { finalizacaoId: "gf", vezes: 1 },
              { finalizacaoId: "tri", vezes: 0 },
            ],
            finalizacoesAplicadas: [
              { finalizacaoId: "tri", vezes: 2.5 },
              { finalizacaoId: "kim", vezes: 4 },
            ],
          },
          {
            id: "pa",
            nome: "Passagem",
            tipo: "passagem",
            confianca: 5,
            finalizacoesSofridas: [{ finalizacaoId: "tri", vezes: 2 }],
            finalizacoesAplicadas: [{ finalizacaoId: "kim", vezes: 1 }],
          },
        ],
      })
    )!;
    const [tri, kim, gf, pa] = d.tecnicas;
    expect(tri).toEqual({ id: "tri", nome: "Triângulo", tipo: "finalizacao", confianca: 6, finalizaram: 5 });
    expect(kim).toEqual({ id: "kim", nome: "Kimura", tipo: "finalizacao", confianca: 4, finalizei: 5 });
    expect(gf).toEqual({ id: "gf", nome: "Guarda fechada", tipo: "guarda", confianca: 7 });
    expect(pa).toEqual({ id: "pa", nome: "Passagem", tipo: "passagem", confianca: 5 });
  });
  it("preserva contadores já existentes e a migração não se repete", () => {
    const primeiro = parseBackup(
      JSON.stringify({
        transacoes: [],
        tecnicas: [
          { id: "tri", nome: "Triângulo", tipo: "finalizacao", confianca: 6, finalizei: 2, finalizaram: 1.5 },
          { id: "gf", nome: "GF", tipo: "guarda", confianca: 7, finalizacoesAplicadas: [{ finalizacaoId: "tri", vezes: 3 }] },
        ],
      })
    )!;
    expect(primeiro.tecnicas[0]).toEqual({ id: "tri", nome: "Triângulo", tipo: "finalizacao", confianca: 6, finalizei: 5 });
    const segundo = parseBackup(JSON.stringify(primeiro))!;
    expect(segundo.tecnicas).toEqual(primeiro.tecnicas);
  });
});

describe("parseBackup", () => {
  it("rejeita texto que não é JSON", () => {
    expect(parseBackup("não é json")).toBeNull();
  });
  it("rejeita JSON sem transacoes em array", () => {
    expect(parseBackup('{"contas": []}')).toBeNull();
    expect(parseBackup('{"transacoes": {}}')).toBeNull();
    expect(parseBackup("null")).toBeNull();
  });
  it("completa um backup mínimo com listas vazias e config padrão", () => {
    const d = parseBackup('{"transacoes": []}');
    expect(d).not.toBeNull();
    expect(d!.categorias).toEqual([]);
    expect(d!.contas).toEqual([]);
    expect(d!.cartoes).toEqual([]);
    expect(d!.metas).toEqual([]);
    expect(d!.ativosFii).toEqual([]);
    expect(d!.comprasMercado).toEqual([]);
    expect(d!.produtosMercado).toEqual([]);
    expect(d!.config.moeda).toBe("BRL");
    expect(d!.config.multiplicadores.reservaEmergencia).toBe(6);
  });
  it("descarta operacoesFii e dividendosFii", () => {
    const d = parseBackup('{"transacoes": [], "operacoesFii": [], "dividendosFii": []}');
    expect(d).not.toBeNull();
    expect("operacoesFii" in d!).toBe(false);
    expect("dividendosFii" in d!).toBe(false);
  });
  it("completa multiplicadores ausentes e preserva o resto da config", () => {
    const d = parseBackup('{"transacoes": [], "config": {"salario": 4000, "tema": "escuro", "moeda": "BRL"}}');
    expect(d!.config.salario).toBe(4000);
    expect(d!.config.tema).toBe("escuro");
    expect(d!.config.multiplicadores.lazer).toBe(0.3);
  });
  it("preserva os dados existentes", () => {
    const d = parseBackup('{"transacoes": [{"id": "a"}], "contas": [{"id": "c"}]}');
    expect(d!.transacoes).toHaveLength(1);
    expect(d!.contas).toHaveLength(1);
  });
  it("preserva o saldo mínimo da conta", () => {
    const d = parseBackup('{"transacoes": [], "contas": [{"id": "c", "saldoMinimo": 500}]}');
    expect(d!.contas[0].saldoMinimo).toBe(500);
  });

  it("descarta itens que não são objetos nas listas", () => {
    const d = parseBackup('{"transacoes": [null, {"id": "a"}, 3], "contas": [null, {"id": "c"}], "categorias": ["x"]}');
    expect(d!.transacoes).toEqual([{ id: "a" }]);
    expect(d!.contas).toEqual([{ id: "c" }]);
    expect(d!.categorias).toEqual([]);
  });
  it("descarta compra de mercado no formato antigo (itens sem produtoId)", () => {
    const d = parseBackup(
      '{"transacoes": [], "comprasMercado": [{"id":"x","data":"2026-01-01","itens":[{"id":"i","nome":"Leite","unidade":"un","precoUnitario":5,"quantidade":1}]}], "catalogoMercado": [{"nomeNormalizado":"leite"}]}'
    );
    expect(d!.comprasMercado).toEqual([]);
    expect(d!.produtosMercado).toEqual([]);
    expect("catalogoMercado" in d!).toBe(false);
  });
  it("compra nova ganha taxas, descontos e origem padrão", () => {
    const d = parseBackup(
      '{"transacoes": [], "comprasMercado": [{"id":"x","data":"2026-01-01","itens":[{"id":"i","produtoId":"p","embalagem":{"valor":1,"unidade":"kg"},"quantidade":1,"precoPorEmbalagem":5}]}]}'
    );
    expect(d!.comprasMercado[0].taxas).toEqual([]);
    expect(d!.comprasMercado[0].descontos).toEqual([]);
    expect(d!.comprasMercado[0].origem).toBe("outra");
  });
  it("backup de mercado editado à mão: completa criadoEm e descarta o que não tem como funcionar", () => {
    const item = (extra: object) => ({
      id: "i", produtoId: "p", embalagem: { valor: 1, unidade: "kg" }, quantidade: 1, precoPorEmbalagem: 5, ...extra,
    });
    const compra = (extra: object, itens: object[]) => ({ id: "x", data: "2026-01-01", itens, ...extra });
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        produtosMercado: [{ id: "p", nome: "Café" }, { id: "q" }, { nome: "Sem id" }, { id: "r", nome: "Leite", marca: 3 }],
        comprasMercado: [
          compra({}, [item({})]),
          compra({ id: "y" }, [item({ embalagem: { valor: 1, unidade: "oz" } })]),
          compra({ id: "z" }, [item({ quantidade: "2" })]),
          compra({ id: "w", data: 5 }, [item({})]),
        ],
      })
    );
    expect(d!.produtosMercado).toEqual([{ id: "p", nome: "Café" }, { id: "r", nome: "Leite" }]);
    expect(d!.comprasMercado.map((c) => c.id)).toEqual(["x"]);
    expect(d!.comprasMercado[0].criadoEm).toBe("2026-01-01T00:00:00.000Z");
  });
  it("descarta compra de mercado sem itens", () => {
    const d = parseBackup('{"transacoes": [], "comprasMercado": [{"id":"x","itens":[]}]}');
    expect(d!.comprasMercado).toEqual([]);
  });
  it("backup sem calibragens ganha lista vazia", () => {
    expect(parseBackup('{"transacoes": []}')!.calibragens).toEqual([]);
  });
  it("calibragem inválida é descartada e PSI inválido é ignorado", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        calibragens: [
          { id: "a", data: "2026-11-10", psi: 32 },
          { id: "b", data: "2026-02-31" },
          { id: "c", data: "2026-11-11", psi: -3 },
          { id: "d" },
        ],
      })
    );
    expect(d!.calibragens).toEqual([
      { id: "a", data: "2026-11-10", psi: 32 },
      { id: "c", data: "2026-11-11" },
    ]);
  });
  it("litros e kmRodados inválidos da transação são descartados", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [
          { id: "t1", litros: 40, kmRodados: 480.5 },
          { id: "t2", litros: "40", kmRodados: -1 },
          { id: "t3", litros: 0 },
        ],
      })
    );
    const [t1, t2, t3] = d!.transacoes;
    expect(t1).toEqual({ id: "t1", litros: 40, kmRodados: 480.5 });
    expect("litros" in t2 || "kmRodados" in t2).toBe(false);
    expect("litros" in t3).toBe(false);
  });
  it("config do carro inválida volta ao padrão e a válida é mantida", () => {
    const ruim = parseBackup(
      '{"transacoes": [], "config": {"intervaloCalibragemDias": 0, "horaLembrete": "25:99", "lembretesAtivos": "sim"}}'
    )!.config;
    expect("intervaloCalibragemDias" in ruim).toBe(false);
    expect("horaLembrete" in ruim).toBe(false);
    expect("lembretesAtivos" in ruim).toBe(false);
    const boa = parseBackup(
      '{"transacoes": [], "config": {"intervaloCalibragemDias": 20, "horaLembrete": "07:30", "lembretesAtivos": false}}'
    )!.config;
    expect(boa.intervaloCalibragemDias).toBe(20);
    expect(boa.horaLembrete).toBe("07:30");
    expect(boa.lembretesAtivos).toBe(false);
  });
  it("multiplicador nulo ou não numérico volta ao padrão", () => {
    const d = parseBackup('{"transacoes": [], "config": {"multiplicadores": {"lazer": null, "contaFixa": "abc", "guardarPorMes": 0.2}}}');
    expect(d!.config.multiplicadores.lazer).toBe(0.3);
    expect(d!.config.multiplicadores.contaFixa).toBe(0.6);
    expect(d!.config.multiplicadores.guardarPorMes).toBe(0.2);
  });
  it("meta com receitasBase nulo ganha lista vazia", () => {
    const d = parseBackup('{"transacoes": [], "metas": [{"id": "m", "receitasBase": null}]}');
    expect(d!.metas[0].receitasBase).toEqual([]);
  });
});

describe("lerArmazenado", () => {
  it("nada armazenado não é corrupção", () => {
    expect(lerArmazenado(undefined)).toEqual({ dados: null, corrompido: false });
  });
  it("texto válido devolve os dados", () => {
    const r = lerArmazenado('{"transacoes": []}');
    expect(r.corrompido).toBe(false);
    expect(r.dados?.transacoes).toEqual([]);
  });
  it("texto que não é um backup válido é marcado como corrompido", () => {
    expect(lerArmazenado("{quebrado")).toEqual({ dados: null, corrompido: true });
    expect(lerArmazenado('{"contas": []}')).toEqual({ dados: null, corrompido: true });
  });
});

describe("parseBackup — mercado", () => {
  it("preserva departamento válido do produto e descarta o inválido", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        produtosMercado: [
          { id: "a", nome: "Sabão", marca: "Omo", departamentoId: "limpeza" },
          { id: "b", nome: "Arroz", departamentoId: "xyz" },
        ],
      })
    )!;
    expect(d.produtosMercado).toEqual([
      { id: "a", nome: "Sabão", marca: "Omo", departamentoId: "limpeza" },
      { id: "b", nome: "Arroz" },
    ]);
  });
  it("preserva repoeRegularmente e quantidadeCostumeira válidos", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        produtosMercado: [
          { id: "a", nome: "Água de coco", repoeRegularmente: true, quantidadeCostumeira: { valor: "2", unidade: "un" } },
        ],
      })
    )!;
    expect(d.produtosMercado).toEqual([
      { id: "a", nome: "Água de coco", repoeRegularmente: true, quantidadeCostumeira: { valor: "2", unidade: "un" } },
    ]);
  });
  it("descarta repoeRegularmente e quantidadeCostumeira inválidos", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        produtosMercado: [
          { id: "a", nome: "Café", repoeRegularmente: "sim", quantidadeCostumeira: { valor: 2, unidade: "un" } },
          { id: "b", nome: "Leite", quantidadeCostumeira: { valor: "2", unidade: "caixa" } },
        ],
      })
    )!;
    expect(d.produtosMercado).toEqual([{ id: "a", nome: "Café" }, { id: "b", nome: "Leite" }]);
  });
});

describe("parseBackup — FII", () => {
  const ativo = (extra: object, compras: object[] = [], dividendos: object[] = []) => ({
    id: "f1", ticker: "XPTO11", diaDividendo: 15, compras, dividendos, ...extra,
  });
  it("preserva segmento informado e usa tijolo quando o backup é antigo e não tem o campo", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        ativosFii: [ativo({ segmento: "papel" }), ativo({ id: "f2" })],
      })
    )!;
    expect(d.ativosFii[0].segmento).toBe("papel");
    expect(d.ativosFii[1].segmento).toBe("tijolo");
  });
  it("preserva a conta que recebe o dividendo", () => {
    const d = parseBackup(JSON.stringify({ transacoes: [], ativosFii: [ativo({ contaDividendoId: "c2" })] }))!;
    expect(d.ativosFii[0].contaDividendoId).toBe("c2");
  });
  it("preserva dividendoEsperadoPorCota quando válido e descarta quando negativo ou ausente", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        ativosFii: [ativo({ dividendoEsperadoPorCota: 0.85 }), ativo({ id: "f2", dividendoEsperadoPorCota: -1 })],
      })
    )!;
    expect(d.ativosFii[0].dividendoEsperadoPorCota).toBe(0.85);
    expect(d.ativosFii[1].dividendoEsperadoPorCota).toBeUndefined();
  });
  it("preserva precoAtualCota quando válido e descarta quando negativo ou ausente", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        ativosFii: [ativo({ precoAtualCota: 95.5 }), ativo({ id: "f2", precoAtualCota: -5 })],
      })
    )!;
    expect(d.ativosFii[0].precoAtualCota).toBe(95.5);
    expect(d.ativosFii[1].precoAtualCota).toBeUndefined();
  });
  it("preserva precoAtualCotaDaApi e daApi só junto de um preço/dividendo válido", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        ativosFii: [
          ativo({ precoAtualCota: 95.5, precoAtualCotaDaApi: true }, [], [
            { id: "d1", competencia: "2026-11", dataRecebimento: "2026-11-10", valorPorCota: 1, daApi: true },
            { id: "d2", competencia: "2026-10", dataRecebimento: "2026-10-10", valorPorCota: 0.9 },
          ]),
          ativo({ id: "f2", precoAtualCotaDaApi: true }),
        ],
      })
    )!;
    expect(d.ativosFii[0].precoAtualCotaDaApi).toBe(true);
    expect(d.ativosFii[0].dividendos.find((x) => x.competencia === "2026-11")?.daApi).toBe(true);
    expect(d.ativosFii[0].dividendos.find((x) => x.competencia === "2026-10")?.daApi).toBeUndefined();
    expect(d.ativosFii[1].precoAtualCota).toBeUndefined();
    expect(d.ativosFii[1].precoAtualCotaDaApi).toBeUndefined();
  });
  it("preserva compra com preço conhecido e compra sem preço (cota antiga)", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        ativosFii: [
          ativo({}, [
            { id: "c1", data: "2026-01-10", quantidadeCotas: 10, precoCota: 100, criadoEm: "2026-01-10T00:00:00Z" },
            { id: "c2", data: "2025-01-10", quantidadeCotas: 5, precoCota: null, criadoEm: "2025-01-10T00:00:00Z" },
          ]),
        ],
      })
    )!;
    expect(d.ativosFii[0].compras).toHaveLength(2);
    expect(d.ativosFii[0].compras[1].precoCota).toBeNull();
  });
  it("descarta compra com quantidade inválida ou preço negativo", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        ativosFii: [
          ativo({}, [
            { id: "c1", data: "2026-01-10", quantidadeCotas: 0, precoCota: 100, criadoEm: "x" },
            { id: "c2", data: "2026-01-10", quantidadeCotas: 5, precoCota: -1, criadoEm: "x" },
            { id: "c3", data: "data-invalida", quantidadeCotas: 5, precoCota: 1, criadoEm: "x" },
          ]),
        ],
      })
    )!;
    expect(d.ativosFii[0].compras).toEqual([]);
  });
  it("descarta dividendo sem competência, data inválida ou valor negativo", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        ativosFii: [
          ativo({}, [], [
            { id: "d1", competencia: "", dataRecebimento: "2026-10-15", valorPorCota: 1 },
            { id: "d2", competencia: "2026-10", dataRecebimento: "x", valorPorCota: 1 },
            { id: "d3", competencia: "2026-10", dataRecebimento: "2026-10-15", valorPorCota: -1 },
          ]),
        ],
      })
    )!;
    expect(d.ativosFii[0].dividendos).toEqual([]);
  });
  it("descarta ativo sem ticker ou com dia do dividendo fora de 1-31", () => {
    const d = parseBackup(
      JSON.stringify({
        transacoes: [],
        ativosFii: [
          ativo({ ticker: "" }),
          ativo({ id: "f3", diaDividendo: 32 }),
        ],
      })
    )!;
    expect(d.ativosFii).toEqual([]);
  });
  it("ativo sem campo ativo vira ativo=true e observações vazias somem", () => {
    const d = parseBackup(
      JSON.stringify({ transacoes: [], ativosFii: [ativo({ observacoes: "  " })] })
    )!;
    expect(d.ativosFii[0].ativo).toBe(true);
    expect("observacoes" in d.ativosFii[0]).toBe(false);
  });
});

describe("parseBackup — sobra", () => {
  const compraComSobra = (sobra: unknown) => ({
    id: "c1", data: "2026-11-27", origem: "presencial", taxas: [], descontos: [], criadoEm: "2026-11-27T00:00:00Z",
    itens: [{ id: "i1", produtoId: "p1", embalagem: { valor: 1, unidade: "un" }, quantidade: 7, precoPorEmbalagem: 5, sobra }],
  });
  it("preserva sobra válida e descarta a inválida", () => {
    const valida = parseBackup(JSON.stringify({ transacoes: [], comprasMercado: [compraComSobra(2)] }))!;
    expect(valida.comprasMercado[0].itens[0].sobra).toBe(2);
    for (const ruim of [-1, "x", null]) {
      const d = parseBackup(JSON.stringify({ transacoes: [], comprasMercado: [compraComSobra(ruim)] }))!;
      expect("sobra" in d.comprasMercado[0].itens[0]).toBe(false);
    }
  });
});

describe("parseBackup — preço por litro", () => {
  const transacao = (extras: object) => ({
    id: "t1", tipo: "despesa", tipoRecorrencia: "unica", descricao: "Gasolina", valor: 200, data: "2026-11-01",
    categoriaId: "c", subtipoId: null, contaId: "c1", cartaoId: null, parcelaAtual: 1, totalParcelas: 1,
    grupoParcelaId: null, intervaloDias: null, criadoEm: "", confirmada: true, ...extras,
  });
  it("preserva preço por litro positivo e descarta o inválido", () => {
    const d = parseBackup(JSON.stringify({ transacoes: [transacao({ precoPorLitro: 5.499 })] }))!;
    expect((d.transacoes[0] as { precoPorLitro?: number }).precoPorLitro).toBe(5.499);
    for (const ruim of [0, -1, "x", null]) {
      const r = parseBackup(JSON.stringify({ transacoes: [transacao({ precoPorLitro: ruim })] }))!;
      expect("precoPorLitro" in r.transacoes[0]).toBe(false);
    }
  });
});

describe("parseBackup — reserva e leitura de km", () => {
  const tx = (extras: object) => ({
    id: "t1", tipo: "despesa", tipoRecorrencia: "unica", descricao: "Gasolina", valor: 200, data: "2026-11-01",
    categoriaId: "c", subtipoId: null, contaId: "c1", cartaoId: null, parcelaAtual: 1, totalParcelas: 1,
    grupoParcelaId: null, intervaloDias: null, criadoEm: "", confirmada: true, ...extras,
  });
  it("preserva foraDaReserva verdadeiro e descarta o resto", () => {
    const d = parseBackup(JSON.stringify({ transacoes: [tx({ foraDaReserva: true })] }))!;
    expect((d.transacoes[0] as { foraDaReserva?: boolean }).foraDaReserva).toBe(true);
    for (const ruim of [false, "sim", 1, null]) {
      const r = parseBackup(JSON.stringify({ transacoes: [tx({ foraDaReserva: ruim })] }))!;
      expect("foraDaReserva" in r.transacoes[0]).toBe(false);
    }
  });
  it("preserva leituraKm válida na config e descarta a inválida", () => {
    const ok = parseBackup(JSON.stringify({ transacoes: [], config: { leituraKm: { data: "2026-11-25", km: 70 } } }))!;
    expect(ok.config.leituraKm).toEqual({ data: "2026-11-25", km: 70 });
    for (const ruim of [{ data: "2026-02-30", km: 70 }, { data: "2026-11-25", km: -1 }, { data: "x", km: 1 }, "x", null]) {
      const r = parseBackup(JSON.stringify({ transacoes: [], config: { leituraKm: ruim } }))!;
      expect("leituraKm" in r.config).toBe(false);
    }
  });
  it("preserva placaCarro com texto e descarta string vazia ou tipo errado", () => {
    const ok = parseBackup(JSON.stringify({ transacoes: [], config: { placaCarro: "ABC1D23" } }))!;
    expect(ok.config.placaCarro).toBe("ABC1D23");
    for (const ruim of ["", "   ", 123, null]) {
      const r = parseBackup(JSON.stringify({ transacoes: [], config: { placaCarro: ruim } }))!;
      expect("placaCarro" in r.config).toBe(false);
    }
  });
});
