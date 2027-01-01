import { dividendoEsperadoPorCota, quantidadeCotasAtual } from "@/lib/calculos-fii";
import { adicionarDias } from "@/lib/datas-serie";
import { idPrevisto, montarReceitaDividendo, opcoesPadraoFii, type EstadoFiiTransacoes } from "@/lib/fii-transacoes";
import type { Ids } from "@/lib/fii";
import { diasNoMes, periodoDe } from "@/lib/periodo";
import type { AtivoFii, DadosApp, Transacao } from "@/types";

// Cobre o dividendo do fim do mês quando o app só é aberto no começo do seguinte.
const DIAS_DE_ATRASO = 7;

function dataNoMes(competencia: string, dia: number): string {
  const ultimo = diasNoMes(periodoDe(`${competencia}-01`));
  return `${competencia}-${String(Math.min(dia, ultimo)).padStart(2, "0")}`;
}

/** Conta escolhida no ativo; sem ela, a da compra mais recente ou a conta padrão. */
export function contaDoAtivo(ativo: AtivoFii, dados: Pick<DadosApp, "transacoes" | "contas">): string {
  if (dados.contas.some((c) => c.id === ativo.contaDividendoId)) return ativo.contaDividendoId as string;
  for (const compra of [...ativo.compras].reverse()) {
    const despesa = dados.transacoes.find((t) => t.compraFiiId === compra.id);
    if (despesa && dados.contas.some((c) => c.id === despesa.contaId)) return despesa.contaId;
  }
  return opcoesPadraoFii(dados).contaId;
}

/** Troca a estimativa ainda pendente pelo valor e data do dividendo real, quando ele aparece no histórico. */
function atualizarEstimativas(ativo: AtivoFii, transacoes: Transacao[]): Transacao[] {
  let resultado = transacoes;
  for (const d of ativo.dividendos) {
    const estimada = resultado.find((t) => t.dividendoFiiId === idPrevisto(ativo.id, d.competencia) && !t.confirmada);
    if (!estimada) continue;
    const real = { ...estimada, dividendoFiiId: d.id, data: d.dataRecebimento, valor: d.valorPorCota * quantidadeCotasAtual(ativo) };
    resultado = resultado.map((t) => (t === estimada ? real : t));
  }
  return resultado;
}

/** Cria como pendente a receita de cada dividendo que já venceu, uma única vez por ativo e mês. */
export function sincronizarReceitasDividendos(
  dados: Pick<DadosApp, "ativosFii" | "transacoes" | "contas">,
  hoje: string,
  ids: Ids
): EstadoFiiTransacoes {
  let { ativosFii, transacoes } = dados;
  const limite = adicionarDias(hoje, -DIAS_DE_ATRASO);
  const competencias = [...new Set([limite.slice(0, 7), hoje.slice(0, 7)])];

  for (const ativo of dados.ativosFii) {
    if (!ativo.ativo) continue;
    transacoes = atualizarEstimativas(ativo, transacoes);
    const geradas = [...(ativo.receitasGeradas ?? [])];

    for (const competencia of competencias) {
      const real = ativo.dividendos.find((d) => d.competencia === competencia);
      const data = real?.dataRecebimento ?? dataNoMes(competencia, ativo.diaDividendo);
      const valorPorCota = real?.valorPorCota ?? dividendoEsperadoPorCota(ativo);
      const id = real?.id ?? idPrevisto(ativo.id, competencia);
      const vencido = data <= hoje && (data >= limite || competencia === hoje.slice(0, 7));
      if (!vencido || geradas.includes(competencia) || transacoes.some((t) => t.dividendoFiiId === id)) continue;

      const contaId = contaDoAtivo(ativo, { transacoes, contas: dados.contas });
      if (!contaId || valorPorCota * quantidadeCotasAtual(ativo) <= 0) continue;
      const receita = montarReceitaDividendo(
        ativo,
        { id, competencia, dataRecebimento: data, valorPorCota, criadoEm: ids.agora },
        { contaId, confirmada: false }
      );
      transacoes = [...transacoes, { ...receita, id: ids.novoId(), criadoEm: ids.agora }];
      geradas.push(competencia);
    }

    if (geradas.length !== (ativo.receitasGeradas?.length ?? 0)) {
      ativosFii = ativosFii.map((a) => (a.id === ativo.id ? { ...a, receitasGeradas: geradas } : a));
    }
  }
  return { ativosFii, transacoes };
}
