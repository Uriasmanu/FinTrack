const FOLGA = 0.1;

/** Converte valores em coordenadas: x espaçado de 0 a `largura`, y invertido com folga de 10%. */
export function escalarGrafico(
  valores: number[],
  media: number | null,
  largura: number,
  altura: number
): { pontos: { x: number; y: number }[]; yMedia: number | null } {
  if (valores.length === 0) return { pontos: [], yMedia: null };
  const todos = media === null ? valores : [...valores, media];
  const menor = Math.min(...todos);
  const maior = Math.max(...todos);
  const amplitude = maior - menor;
  const piso = amplitude === 0 ? menor - 0.5 : menor - amplitude * FOLGA;
  const teto = amplitude === 0 ? maior + 0.5 : maior + amplitude * FOLGA;
  const y = (v: number) => altura * (1 - (v - piso) / (teto - piso));

  return {
    pontos: valores.map((v, i) => ({
      x: valores.length === 1 ? largura / 2 : (i / (valores.length - 1)) * largura,
      y: y(v),
    })),
    yMedia: media === null ? null : y(media),
  };
}
