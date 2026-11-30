/** Pontos do polígono com centro na origem; eixo 0 no topo, sentido horário. */
export function pontosDoRadar(valores: number[], maximo: number, raio: number): { x: number; y: number }[] {
  const n = valores.length;
  return valores.map((v, i) => {
    const r = raio * (Math.min(Math.max(v, 0), maximo) / maximo);
    const angulo = ((-90 + (i * 360) / n) * Math.PI) / 180;
    return { x: r * Math.cos(angulo), y: r * Math.sin(angulo) };
  });
}
