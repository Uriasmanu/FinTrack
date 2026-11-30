const MS_DIA = 86_400_000;

function partes(data: string): [number, number, number] {
  const [ano, mes, dia] = data.split("-").map(Number);
  return [ano, mes - 1, dia];
}

function formatar(ms: number): string {
  const d = new Date(ms);
  const mes = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dia = String(d.getUTCDate()).padStart(2, "0");
  return `${d.getUTCFullYear()}-${mes}-${dia}`;
}

/** Soma meses a partir da data-base, limitando o dia ao fim do mês de destino. */
export function adicionarMeses(data: string, meses: number): string {
  const [ano, mes, dia] = partes(data);
  const destino = new Date(Date.UTC(ano, mes + meses, 1));
  const ultimo = new Date(Date.UTC(destino.getUTCFullYear(), destino.getUTCMonth() + 1, 0)).getUTCDate();
  return formatar(Date.UTC(destino.getUTCFullYear(), destino.getUTCMonth(), Math.min(dia, ultimo)));
}

export function adicionarDias(data: string, dias: number): string {
  const [ano, mes, dia] = partes(data);
  return formatar(Date.UTC(ano, mes, dia) + dias * MS_DIA);
}

export function diasEntre(de: string, ate: string): number {
  const [a1, m1, d1] = partes(de);
  const [a2, m2, d2] = partes(ate);
  return Math.round((Date.UTC(a2, m2, d2) - Date.UTC(a1, m1, d1)) / MS_DIA);
}
