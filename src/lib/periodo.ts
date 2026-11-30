export type Periodo = { mes: number; ano: number };

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export function nomeDoMes(mes: number): string {
  return MESES[mes];
}

export function navegarMes(p: Periodo, direcao: -1 | 1): Periodo {
  const mes = p.mes + direcao;
  if (mes < 0) return { mes: 11, ano: p.ano - 1 };
  if (mes > 11) return { mes: 0, ano: p.ano + 1 };
  return { mes, ano: p.ano };
}

export function mesAnterior(p: Periodo): Periodo {
  return navegarMes(p, -1);
}

export function diasNoMes(p: Periodo): number {
  return new Date(Date.UTC(p.ano, p.mes + 1, 0)).getUTCDate();
}

function prefixo(p: Periodo): string {
  return `${p.ano}-${String(p.mes + 1).padStart(2, "0")}`;
}

export function primeiroDia(p: Periodo): string {
  return `${prefixo(p)}-01`;
}

export function ultimoDia(p: Periodo): string {
  return `${prefixo(p)}-${String(diasNoMes(p)).padStart(2, "0")}`;
}

export function doMes(data: string, p: Periodo): boolean {
  return data.slice(0, 7) === prefixo(p);
}

export function periodoDe(data: string): Periodo {
  return { mes: Number(data.slice(5, 7)) - 1, ano: Number(data.slice(0, 4)) };
}
