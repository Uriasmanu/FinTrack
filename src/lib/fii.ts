import type { AtivoFii, CompraFii, DadosApp, DividendoFii, SegmentoFii } from "@/types";

export type EstadoFii = Pick<DadosApp, "ativosFii">;

export type Ids = { novoId: () => string; agora: string };

export interface EntradaAtivoFii {
  ticker: string;
  segmento: SegmentoFii;
  diaDividendo: number;
  contaDividendoId?: string;
  observacoes?: string;
  dividendoEsperadoPorCota?: number;
  precoAtualCota?: number;
  precoAtualCotaDaApi?: boolean;
}

export interface EntradaCompraFii {
  data: string;
  quantidadeCotas: number;
  precoCota: number | null;
}

export interface EntradaDividendoFii {
  competencia: string;
  dataRecebimento: string;
  valorPorCota: number;
  daApi?: boolean;
}

export function adicionarAtivo(estado: EstadoFii, entrada: EntradaAtivoFii, ids: Ids): EstadoFii {
  const ativo: AtivoFii = { ...entrada, id: ids.novoId(), compras: [], dividendos: [], ativo: true, criadoEm: ids.agora };
  return { ativosFii: [...estado.ativosFii, ativo] };
}

export function editarAtivo(estado: EstadoFii, id: string, dados: Partial<EntradaAtivoFii>): EstadoFii {
  return { ativosFii: estado.ativosFii.map((a) => (a.id === id ? { ...a, ...dados } : a)) };
}

export function removerAtivo(estado: EstadoFii, id: string): EstadoFii {
  return { ativosFii: estado.ativosFii.filter((a) => a.id !== id) };
}

export function registrarCompra(estado: EstadoFii, ativoId: string, entrada: EntradaCompraFii, ids: Ids): EstadoFii {
  const compra: CompraFii = { id: ids.novoId(), ...entrada, criadoEm: ids.agora };
  return {
    ativosFii: estado.ativosFii.map((a) => (a.id === ativoId ? { ...a, compras: [...a.compras, compra] } : a)),
  };
}

export function editarCompra(estado: EstadoFii, ativoId: string, compraId: string, entrada: EntradaCompraFii): EstadoFii {
  return {
    ativosFii: estado.ativosFii.map((a) =>
      a.id === ativoId ? { ...a, compras: a.compras.map((c) => (c.id === compraId ? { ...c, ...entrada } : c)) } : a
    ),
  };
}

export function removerCompra(estado: EstadoFii, ativoId: string, compraId: string): EstadoFii {
  return {
    ativosFii: estado.ativosFii.map((a) =>
      a.id === ativoId ? { ...a, compras: a.compras.filter((c) => c.id !== compraId) } : a
    ),
  };
}

/** Upsert por competência: registrar de novo o mesmo mês corrige o valor anterior em vez de duplicar. */
export function registrarDividendo(estado: EstadoFii, ativoId: string, entrada: EntradaDividendoFii, ids: Ids): EstadoFii {
  return {
    ativosFii: estado.ativosFii.map((a) => {
      if (a.id !== ativoId) return a;
      const existente = a.dividendos.find((d) => d.competencia === entrada.competencia);
      const dividendos: DividendoFii[] = existente
        ? a.dividendos.map((d) => (d.competencia === entrada.competencia ? { ...d, ...entrada } : d))
        : [...a.dividendos, { id: ids.novoId(), ...entrada, criadoEm: ids.agora }];
      return { ...a, dividendos };
    }),
  };
}

export function removerDividendo(estado: EstadoFii, ativoId: string, dividendoId: string): EstadoFii {
  return {
    ativosFii: estado.ativosFii.map((a) =>
      a.id === ativoId ? { ...a, dividendos: a.dividendos.filter((d) => d.id !== dividendoId) } : a
    ),
  };
}
