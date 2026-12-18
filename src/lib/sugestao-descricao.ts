import { normalizarTexto } from "@/lib/mercado-produtos";
import type { Transacao, TipoTransacao } from "@/types";

export function sugerirDescricoes(transacoes: Transacao[], tipo: TipoTransacao, texto: string, limite = 5): string[] {
  const busca = normalizarTexto(texto);
  if (!busca) return [];

  const porChave = new Map<string, { descricao: string; vezes: number; ultimaData: string }>();
  for (const t of transacoes) {
    if (t.tipo !== tipo) continue;
    const chave = normalizarTexto(t.descricao);
    if (!chave.includes(busca)) continue;
    const atual = porChave.get(chave);
    if (atual) {
      atual.vezes += 1;
      if (t.data > atual.ultimaData) atual.ultimaData = t.data;
    } else {
      porChave.set(chave, { descricao: t.descricao, vezes: 1, ultimaData: t.data });
    }
  }

  return [...porChave.values()]
    .sort((a, b) => {
      const prefixoA = normalizarTexto(a.descricao).startsWith(busca) ? 0 : 1;
      const prefixoB = normalizarTexto(b.descricao).startsWith(busca) ? 0 : 1;
      return prefixoA - prefixoB || b.vezes - a.vezes || b.ultimaData.localeCompare(a.ultimaData) || a.descricao.localeCompare(b.descricao, "pt-BR");
    })
    .slice(0, limite)
    .map((x) => x.descricao);
}

export function ultimaCategoriaPorDescricao(transacoes: Transacao[], tipo: TipoTransacao, descricao: string): string | null {
  const chave = normalizarTexto(descricao);
  const encontradas = transacoes
    .filter((t) => t.tipo === tipo && normalizarTexto(t.descricao) === chave)
    .sort((a, b) => a.data.localeCompare(b.data) || a.criadoEm.localeCompare(b.criadoEm));
  return encontradas.length > 0 ? encontradas[encontradas.length - 1].categoriaId : null;
}
