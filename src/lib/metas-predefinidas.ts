import type { DadosApp, Meta, Transacao } from "@/types";
import { CATEGORIA_GUARDAR, CATEGORIA_LAZER } from "@/lib/categorias-ids";
import { saldoConta, saldoPorTipo } from "@/lib/saldos";

const MULTIPLICADORES_PADRAO = {
  viverDeRenda: 200,
  reservaEmergencia: 6,
  guardarPorMes: 0.1,
  contaFixa: 0.6,
  lazer: 0.3,
};

function arredondar2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function mesDe(data: string): string {
  return data.slice(0, 7);
}

export function calcularSalarioMensal(
  dados: Pick<DadosApp, "transacoes" | "categorias">,
  receitasBase?: string[] | null
): number {
  const categoriasBase =
    receitasBase && receitasBase.length > 0
      ? receitasBase
      : dados.categorias
          .filter((c) => (c.tipo === "receita" || c.tipo === "ambos") && c.id !== CATEGORIA_GUARDAR)
          .map((c) => c.id);

  const porMes = new Map<string, number>();
  for (const t of dados.transacoes) {
    if (t.tipo !== "receita" || !categoriasBase.includes(t.categoriaId)) continue;
    porMes.set(mesDe(t.data), (porMes.get(mesDe(t.data)) ?? 0) + t.valor);
  }
  if (porMes.size === 0) return 0;

  const soma = [...porMes.values()].reduce((total, v) => total + v, 0);
  return arredondar2(soma / porMes.size);
}

function despesasFixasNoMes(transacoes: Transacao[], mes: string, categoriaIds?: string[]): number {
  return transacoes
    .filter((t) => {
      if (t.tipo !== "despesa") return false;
      if (t.tipoRecorrencia !== "recorrente" && t.tipoRecorrencia !== "parcelado") return false;
      if (categoriaIds && !categoriaIds.includes(t.categoriaId)) return false;
      return mesDe(t.data) === mes;
    })
    .reduce((total, t) => total + t.valor, 0);
}

function guardadoNoMes(transacoes: Transacao[], mes: string): number {
  return transacoes
    .filter((t) => t.categoriaId === CATEGORIA_GUARDAR && mesDe(t.data) === mes)
    .reduce((total, t) => total + t.valor, 0);
}

/** Metas padrão são calculadas pelo nome; as personalizadas usam os próprios valores. `hoje` é YYYY-MM-DD. */
export function calcularValorMeta(
  meta: Meta,
  dados: DadosApp,
  hoje: string
): { valorAlvo: number; valorAtualCalculado: number | null } {
  if (meta.tipo !== "padrao") {
    const conta = meta.contaId ? dados.contas.find((c) => c.id === meta.contaId) : undefined;
    return {
      valorAlvo: meta.valorAlvo,
      valorAtualCalculado: conta ? saldoConta(conta, dados.transacoes) : meta.valorAtual,
    };
  }

  const salario = calcularSalarioMensal(dados, meta.receitasBase);
  if (salario <= 0) return { valorAlvo: 0, valorAtualCalculado: null };

  const m = { ...MULTIPLICADORES_PADRAO, ...dados.config?.multiplicadores };
  const mes = mesDe(hoje);

  switch (meta.nome) {
    case "Viver de Renda":
      return {
        valorAlvo: arredondar2(salario * m.viverDeRenda),
        valorAtualCalculado: saldoPorTipo(dados, "poupanca"),
      };
    case "Reserva de Emergencia":
      return {
        valorAlvo: arredondar2(salario * m.reservaEmergencia),
        valorAtualCalculado: saldoPorTipo(dados, "poupanca"),
      };
    case "Guardar por Mes":
      return {
        valorAlvo: arredondar2(salario * m.guardarPorMes),
        valorAtualCalculado: guardadoNoMes(dados.transacoes, mes),
      };
    case "Conta Fixa":
      return {
        valorAlvo: arredondar2(salario * m.contaFixa),
        valorAtualCalculado: arredondar2(despesasFixasNoMes(dados.transacoes, mes)),
      };
    case "Lazer":
      return {
        valorAlvo: arredondar2(salario * m.lazer),
        valorAtualCalculado: arredondar2(despesasFixasNoMes(dados.transacoes, mes, [CATEGORIA_LAZER])),
      };
    default:
      return { valorAlvo: 0, valorAtualCalculado: null };
  }
}
