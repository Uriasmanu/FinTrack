import type { DadosApp } from "@/types";
import { formatarMoeda } from "@/lib/calculos";
import { configCarro, HORA_LEMBRETE_PADRAO, statusCalibragem } from "@/lib/carro";
import { hojeISO } from "@/lib/datas";
import { adicionarDias } from "@/lib/datas-serie";

export const JANELA_DIAS_PAGAMENTO = 60;
export const DIAS_CALIBRAGEM_ATRASADA = 14;
export const MAX_LEMBRETES = 60;

export interface LembreteAgendado {
  id: string;
  quando: Date;
  titulo: string;
  corpo: string;
  destino: "/(tabs)/transacoes" | "/carro";
}

function quandoDe(data: string, hora: string): Date {
  const [ano, mes, dia] = data.split("-").map(Number);
  const [h, min] = hora.split(":").map(Number);
  return new Date(ano, mes - 1, dia, h, min);
}

/** Decide o que agendar a partir dos dados; só entra o que ainda vai acontecer depois de `agora`. */
export function planejarLembretes(
  dados: Pick<DadosApp, "transacoes" | "calibragens" | "config">,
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

  return lembretes
    .filter((l) => l.quando.getTime() > agora.getTime())
    .sort((a, b) => a.quando.getTime() - b.quando.getTime())
    .slice(0, MAX_LEMBRETES);
}
