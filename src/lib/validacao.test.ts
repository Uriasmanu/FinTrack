import { describe, it, expect } from "vitest";
import {
  validarTransacao,
  validarConta,
  validarCartao,
  validarCategoria,
  validarAtivoFii,
  validarCompraFii,
  validarDividendoFii,
  validarTransferencia,
  valorDigitado,
  idOuVazio,
} from "@/lib/validacao";

const valida = {
  descricao: "Aluguel", valor: "1.234,56", data: "2026-11-05", categoriaId: "cat", contaId: "c1",
  tipoRecorrencia: "unica" as const, parcelaAtual: 1, totalParcelas: 1, intervaloDias: null,
};

describe("valorDigitado", () => {
  it("lê vírgula decimal e ponto de milhar", () => {
    expect(valorDigitado("1.234,56")).toBe(1234.56);
    expect(valorDigitado("12,5")).toBe(12.5);
    expect(valorDigitado("7")).toBe(7);
  });
  it("devolve NaN para vazio e texto", () => {
    expect(valorDigitado("")).toBeNaN();
    expect(valorDigitado("abc")).toBeNaN();
  });
});

describe("validarTransacao: Litros e Km", () => {
  it("aceita vírgula e ponto e deixa o campo vazio passar", () => {
    expect(validarTransacao({ ...valida, litros: "40,5", km: "412.3" })).toEqual({});
    expect(validarTransacao({ ...valida, litros: "40.5", km: "412,3" })).toEqual({});
    expect(validarTransacao({ ...valida, litros: "", km: "" })).toEqual({});
  });
  it("recusa texto, zero e negativo", () => {
    const erros = validarTransacao({ ...valida, litros: "abc", km: "-1" });
    expect(erros.litros).toBe("Informe um valor válido");
    expect(erros.km).toBe("Informe um valor válido");
    expect(validarTransacao({ ...valida, litros: "0" }).litros).toBe("Informe um valor válido");
  });
});

describe("validarTransacao", () => {
  it("formulário válido não tem erros", () => {
    expect(validarTransacao(valida)).toEqual({});
  });
  it("exige descrição, data, categoria e conta", () => {
    const e = validarTransacao({ ...valida, descricao: "  ", data: "", categoriaId: "", contaId: "" });
    expect(e.descricao).toBe("Descrição é obrigatória");
    expect(e.data).toBe("Data é obrigatória");
    expect(e.categoriaId).toBe("Categoria é obrigatória");
    expect(e.contaId).toBe("Conta é obrigatória");
  });
  it("valor vazio ou texto é inválido", () => {
    expect(validarTransacao({ ...valida, valor: "" }).valor).toBe("Informe um valor válido");
    expect(validarTransacao({ ...valida, valor: "abc" }).valor).toBe("Informe um valor válido");
  });
  it("valor zero ou negativo deve ser maior que zero", () => {
    for (const v of ["0", "0,00", "-5"]) {
      expect(validarTransacao({ ...valida, valor: v }).valor).toBe("Valor deve ser maior que zero");
    }
  });
  it("parcelado: parcela atual não passa do total", () => {
    const e = validarTransacao({ ...valida, tipoRecorrencia: "parcelado", parcelaAtual: 6, totalParcelas: 5 });
    expect(e.parcelaAtual).toBe("Parcela atual não pode ser maior que o total");
  });
  it("parcelado: total precisa ser ao menos 1", () => {
    const e = validarTransacao({ ...valida, tipoRecorrencia: "parcelado", parcelaAtual: 1, totalParcelas: 0 });
    expect(e.totalParcelas).toBe("Informe ao menos 1 parcela");
  });
  it("personalizado exige intervalo em dias", () => {
    const base = { ...valida, tipoRecorrencia: "recorrente_personalizado" as const };
    expect(validarTransacao({ ...base, intervaloDias: null }).intervaloDias).toBe("Informe o intervalo em dias");
    expect(validarTransacao({ ...base, intervaloDias: 0 }).intervaloDias).toBe("Informe o intervalo em dias");
    expect(validarTransacao({ ...base, intervaloDias: 25 })).toEqual({});
    expect(validarTransacao({ ...base, intervaloDias: 2.5 }).intervaloDias).toBe("Informe o intervalo em dias");
  });
  it("regras de parcela e intervalo só valem para o tipo correspondente", () => {
    const e = validarTransacao({ ...valida, parcelaAtual: 9, totalParcelas: 0, intervaloDias: 0 });
    expect(e).toEqual({});
  });
});

describe("validarConta", () => {
  it("exige banco e aceita saldo negativo", () => {
    expect(validarConta({ banco: "", saldoInicial: "0" }).banco).toBe("Banco é obrigatório");
    expect(validarConta({ banco: "Itaú", saldoInicial: "-10,5" })).toEqual({});
  });
  it("saldo em branco vale zero; texto é inválido", () => {
    expect(validarConta({ banco: "Itaú", saldoInicial: "" })).toEqual({});
    expect(validarConta({ banco: "Itaú", saldoInicial: "x" }).saldoInicial).toBe("Informe um valor válido");
  });
});

describe("validarCartao", () => {
  const valido = { nome: "Nubank", limite: "2000", diaFechamento: 1, diaVencimento: 10, contaId: "c1" };
  it("formulário válido não tem erros", () => {
    expect(validarCartao(valido)).toEqual({});
  });
  it("exige nome e conta vinculada", () => {
    const e = validarCartao({ ...valido, nome: " ", contaId: "" });
    expect(e.nome).toBe("Nome é obrigatório");
    expect(e.contaId).toBe("Conta é obrigatória");
  });
  it("limite em branco vale zero; negativo é inválido", () => {
    expect(validarCartao({ ...valido, limite: "" })).toEqual({});
    expect(validarCartao({ ...valido, limite: "-10" }).limite).toBe("Informe um valor válido");
  });
  it("dia de fechamento e vencimento precisam estar entre 1 e 31", () => {
    expect(validarCartao({ ...valido, diaFechamento: 0 }).diaFechamento).toBe("Informe um dia entre 1 e 31");
    expect(validarCartao({ ...valido, diaVencimento: 32 }).diaVencimento).toBe("Informe um dia entre 1 e 31");
  });
});

describe("validarCategoria", () => {
  it("exige nome e cor", () => {
    const e = validarCategoria({ nome: " ", cor: "" });
    expect(e.nome).toBe("Nome é obrigatório");
    expect(e.cor).toBe("Cor é obrigatória");
    expect(validarCategoria({ nome: "Lazer", cor: "#3B82F6" })).toEqual({});
  });
});

describe("validarAtivoFii", () => {
  it("exige ticker e dia entre 1 e 31", () => {
    const e = validarAtivoFii({ ticker: " ", diaDividendo: 32 });
    expect(e.ticker).toBe("Ticker é obrigatório");
    expect(e.diaDividendo).toBe("Informe um dia entre 1 e 31");
    expect(validarAtivoFii({ ticker: "XPTO11", diaDividendo: 15 })).toEqual({});
  });
  it("preço atual da cota é opcional, mas quando informado precisa ser válido", () => {
    expect(validarAtivoFii({ ticker: "XPTO11", diaDividendo: 15, precoAtualCota: "" })).toEqual({});
    expect(validarAtivoFii({ ticker: "XPTO11", diaDividendo: 15, precoAtualCota: "95,50" })).toEqual({});
    expect(validarAtivoFii({ ticker: "XPTO11", diaDividendo: 15, precoAtualCota: "-5" }).precoAtualCota).toBe(
      "Informe um preço válido"
    );
  });
});

describe("validarCompraFii", () => {
  const valida = { data: "2026-12-01", quantidadeCotas: "10", precoCota: "100", semPreco: false, contaId: "c1" };
  it("formulário válido não tem erros", () => {
    expect(validarCompraFii(valida)).toEqual({});
  });
  it("exige preço só quando não é cota antiga sem preço", () => {
    expect(validarCompraFii({ ...valida, semPreco: true, precoCota: "" })).toEqual({});
    expect(validarCompraFii({ ...valida, precoCota: "" }).precoCota).toBe("Informe um preço válido");
  });
  it("exige data, quantidade válida e conta", () => {
    const e = validarCompraFii({ ...valida, data: "", quantidadeCotas: "0", contaId: "" });
    expect(e.data).toBe("Data é obrigatória");
    expect(e.quantidadeCotas).toBe("Informe uma quantidade válida");
    expect(e.contaId).toBe("Conta é obrigatória");
  });
});

describe("validarDividendoFii", () => {
  const valida = { competencia: "2026-12", dataRecebimento: "2026-12-10", valorPorCota: "1,05", contaId: "c1" };
  it("formulário válido não tem erros", () => {
    expect(validarDividendoFii(valida)).toEqual({});
  });
  it("exige competência no formato AAAA-MM, data, valor e conta", () => {
    const e = validarDividendoFii({ competencia: "12/2026", dataRecebimento: "", valorPorCota: "0", contaId: "" });
    expect(e.competencia).toBe("Informe a competência no formato AAAA-MM");
    expect(e.dataRecebimento).toBe("Data é obrigatória");
    expect(e.valorPorCota).toBe("Informe um valor válido");
    expect(e.contaId).toBe("Conta é obrigatória");
  });
});

describe("validarTransferencia", () => {
  const valida = { valor: "50,00", data: "2026-12-01", contaOrigemId: "c1", contaDestinoId: "c2" };
  it("formulário válido não tem erros", () => {
    expect(validarTransferencia(valida)).toEqual({});
  });
  it("exige valor, data e contas, e barra origem igual ao destino", () => {
    const e = validarTransferencia({ valor: "0", data: "", contaOrigemId: "", contaDestinoId: "" });
    expect(e.valor).toBe("Valor deve ser maior que zero");
    expect(e.data).toBe("Data é obrigatória");
    expect(e.contaOrigemId).toBe("Conta de origem é obrigatória");
    expect(e.contaDestinoId).toBe("Conta de destino é obrigatória");

    const mesma = validarTransferencia({ ...valida, contaDestinoId: "c1" });
    expect(mesma.contaDestinoId).toBe("Conta de destino deve ser diferente da origem");
  });
});

describe("idOuVazio", () => {
  it("mantém o id que ainda existe e esvazia o que sumiu", () => {
    expect(idOuVazio("a", ["a", "b"])).toBe("a");
    expect(idOuVazio("excluida", ["a", "b"])).toBe("");
    expect(idOuVazio("a", [])).toBe("");
  });
});
