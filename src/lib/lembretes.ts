import type { DadosApp } from "@/types";
import { formatarMoeda } from "@/lib/calculos";
import { configCarro, HORA_LEMBRETE_PADRAO, statusCalibragem } from "@/lib/carro";
import { hojeISO } from "@/lib/datas";
import { adicionarDias } from "@/lib/datas-serie";
import { dataDoAvisoReposicao } from "@/lib/mercado-estoque";
import { diasNoMes, navegarMes, periodoDe, primeiroDia } from "@/lib/periodo";

export const JANELA_DIAS_PAGAMENTO = 60;
export const DIAS_CALIBRAGEM_ATRASADA = 14;
export const DIAS_REPOSICAO_ATRASADA = 14;
export const HORAS_LEMBRETE_TREINO = 2;
export const MAX_LEMBRETES = 60;

export interface LembreteAgendado {
  id: string;
  quando: Date;
  titulo: string;
  corpo: string;
  destino: "/(tabs)/transacoes" | "/carro" | "/(tabs)/mercado" | "/investimentos" | "/academia";
}

/** Próxima ocorrência do dia do dividendo a partir de hoje; dia maior que o mês tem é limitado ao último dia dele. */
function dataDoDividendo(dia: number, hoje: string): string {
  const atual = periodoDe(hoje);
  const candidatoAtual = `${primeiroDia(atual).slice(0, 8)}${String(Math.min(dia, diasNoMes(atual))).padStart(2, "0")}`;
  if (candidatoAtual >= hoje) return candidatoAtual;
  const proximo = navegarMes(atual, 1);
  return `${primeiroDia(proximo).slice(0, 8)}${String(Math.min(dia, diasNoMes(proximo))).padStart(2, "0")}`;
}

function quandoDe(data: string, hora: string): Date {
  const [ano, mes, dia] = data.split("-").map(Number);
  const [h, min] = hora.split(":").map(Number);
  return new Date(ano, mes - 1, dia, h, min);
}

/** Decide o que agendar a partir dos dados; só entra o que ainda vai acontecer depois de `agora`. */
export function planejarLembretes(
  dados: Pick<DadosApp, "transacoes" | "calibragens" | "config"> &
    Partial<Pick<DadosApp, "produtosMercado" | "comprasMercado" | "ativosFii" | "execucoesTreino">>,
  agora: Date
): LembreteAgendado[] {
  const { lembretesAtivos, horaLembrete, intervaloCalibragemDias } = configCarro(dados.config);
  if (!lembretesAtivos) return [];
  const hora = /^([01]\d|2[0-3]):[0-5]\d$/.test(horaLembrete) ? horaLembrete : HORA_LEMBRETE_PADRAO;
  const hoje = hojeISO(agora);
  const lembretes: LembreteAgendado[] = [];

  const limite = adicionarDias(hoje, JANELA_DIAS_PAGAMENTO);
  const porDia = new Map<string, number[]>();
  for (const t of dados.transacoes) {
    if (t.tipo !== "despesa" || t.confirmada || t.data < hoje || t.data > limite) continue;
    porDia.set(t.data, [...(porDia.get(t.data) ?? []), t.valor]);
  }
  for (const [data, valores] of porDia) {
    const total = formatarMoeda(valores.reduce((soma, v) => soma + v, 0));
    lembretes.push({
      id: `pagar-${data}`,
      quando: quandoDe(data, hora),
      titulo: "Despesas para pagar",
      corpo: valores.length === 1 ? `1 despesa vence hoje: ${total}` : `${valores.length} despesas vencem hoje: ${total}`,
      destino: "/(tabs)/transacoes",
    });
  }

  const status = statusCalibragem(dados.calibragens, intervaloCalibragemDias, hoje);
  const primeiroAviso = status.tipo === "em-dia" ? status.vence : status.tipo === "atrasada" ? hoje : null;
  const diasDeAviso = primeiroAviso
    ? Array.from({ length: DIAS_CALIBRAGEM_ATRASADA }, (_, i) => adicionarDias(primeiroAviso, i))
    : [];
  for (const data of diasDeAviso) {
    lembretes.push({
      id: `calibrar-${data}`,
      quando: quandoDe(data, hora),
      titulo: "Calibrar os pneus",
      corpo: "Está na hora de calibrar os pneus do carro.",
      destino: "/carro",
    });
  }

  const reposicaoPorDia = new Map<string, string[]>();
  const maisAntigo = adicionarDias(hoje, -DIAS_REPOSICAO_ATRASADA);
  for (const produto of dados.produtosMercado ?? []) {
    const aviso = dataDoAvisoReposicao(dados.comprasMercado ?? [], produto.id);
    if (!aviso || aviso < maisAntigo) continue;
    const dia = aviso < hoje ? hoje : aviso;
    reposicaoPorDia.set(dia, [...(reposicaoPorDia.get(dia) ?? []), produto.nome]);
  }
  for (const [dia, nomes] of reposicaoPorDia) {
    lembretes.push({
      id: `repor-${dia}`,
      quando: quandoDe(dia, hora),
      titulo: "Repor no mercado",
      corpo:
        nomes.length === 1
          ? `${nomes[0]} deve estar acabando.`
          : `${nomes.length} produtos devem estar acabando: ${nomes.slice(0, 3).join(", ")}.`,
      destino: "/(tabs)/mercado",
    });
  }

  for (const ativoFii of dados.ativosFii ?? []) {
    if (!ativoFii.ativo) continue;
    const data = dataDoDividendo(ativoFii.diaDividendo, hoje);
    if (data > limite) continue;
    lembretes.push({
      id: `dividendo-${ativoFii.id}-${data}`,
      quando: quandoDe(data, hora),
      titulo: "Dividendo pode cair hoje",
      corpo: `${ativoFii.ticker} paga dividendo hoje.`,
      destino: "/investimentos",
    });
  }

  for (const execucao of dados.execucoesTreino ?? []) {
    if (execucao.fim) continue;
    lembretes.push({
      id: `treino-${execucao.id}`,
      quando: new Date(new Date(execucao.inicio).getTime() + HORAS_LEMBRETE_TREINO * 60 * 60 * 1000),
      titulo: "Ainda treinando?",
      corpo: "Um treino ficou em andamento há um tempo. Não esqueça de finalizar pra guardar a duração certinha.",
      destino: "/academia",
    });
  }

  return lembretes
    .filter((l) => l.quando.getTime() > agora.getTime())
    .sort((a, b) => a.quando.getTime() - b.quando.getTime())
    .slice(0, MAX_LEMBRETES);
}
