import { describe, it, expect } from "vitest";
import { registrarTransferencia, removerTransferencia, sincronizarPernaTransferencia, type EstadoTransferencia } from "@/lib/transferencia";
import { CAT_TRANSFERENCIA } from "@/lib/categorias-ids";

const ids = { novoId: (() => { let n = 0; return () => `id${++n}`; })(), agora: "2026-12-01T00:00:00Z" };

function estadoVazio(): EstadoTransferencia {
  return { transacoes: [] };
}

describe("registrarTransferencia", () => {
  it("cria uma despesa na origem e uma receita no destino, mesmo valor, mesmo transferenciaId", () => {
    const r = registrarTransferencia(
      estadoVazio(),
      { data: "2026-12-01", valor: 50, contaOrigemId: "corrente", contaDestinoId: "investimento", confirmada: true },
      ids
    );
    expect(r.transacoes).toHaveLength(2);
    const [despesa, receita] = r.transacoes;
    expect(despesa).toMatchObject({ tipo: "despesa", contaId: "corrente", valor: 50, categoriaId: CAT_TRANSFERENCIA });
    expect(receita).toMatchObject({ tipo: "receita", contaId: "investimento", valor: 50, categoriaId: CAT_TRANSFERENCIA });
    expect(despesa.transferenciaId).toBe(receita.transferenciaId);
  });

  it("usa descrição padrão quando nenhuma é informada", () => {
    const r = registrarTransferencia(
      estadoVazio(),
      { data: "2026-12-01", valor: 10, contaOrigemId: "a", contaDestinoId: "b", confirmada: false },
      ids
    );
    expect(r.transacoes[0].descricao).toBe("Transferência entre contas");
  });
});

describe("removerTransferencia", () => {
  it("remove as duas pernas", () => {
    const estado = registrarTransferencia(
      estadoVazio(),
      { data: "2026-12-01", valor: 50, contaOrigemId: "a", contaDestinoId: "b", confirmada: true },
      ids
    );
    const r = removerTransferencia(estado, estado.transacoes[0].transferenciaId!);
    expect(r.transacoes).toEqual([]);
  });
});

describe("sincronizarPernaTransferencia", () => {
  it("replica valor, data e confirmada para a outra perna", () => {
    const estado = registrarTransferencia(
      estadoVazio(),
      { data: "2026-12-01", valor: 50, contaOrigemId: "a", contaDestinoId: "b", confirmada: false },
      ids
    );
    const [despesa] = estado.transacoes;
    const r = sincronizarPernaTransferencia(estado.transacoes, despesa, { valor: 80, confirmada: true });
    const receita = r.find((t) => t.id !== despesa.id)!;
    expect(receita.valor).toBe(80);
    expect(receita.confirmada).toBe(true);
    expect(receita.contaId).toBe("b");
  });

  it("não mexe em nada quando a transação não é perna de transferência", () => {
    const estado = { transacoes: [{ ...registrarTransferencia(estadoVazio(), { data: "2026-12-01", valor: 1, contaOrigemId: "a", contaDestinoId: "b", confirmada: true }, ids).transacoes[0], transferenciaId: null }] };
    const r = sincronizarPernaTransferencia(estado.transacoes, estado.transacoes[0], { valor: 99 });
    expect(r).toBe(estado.transacoes);
  });
});
