/** Quebra o rótulo em até 2 linhas de `maxPorLinha` caracteres; o excesso vira reticências. */
export function quebrarRotulo(texto: string, maxPorLinha: number): string[] {
  const cortar = (s: string) => (s.length > maxPorLinha ? `${s.slice(0, maxPorLinha - 1)}…` : s);
  const palavras = texto.split(/\s+/).filter(Boolean).map(cortar);
  const linhas: string[] = [];
  let atual = "";
  for (const palavra of palavras) {
    const candidata = atual ? `${atual} ${palavra}` : palavra;
    if (candidata.length <= maxPorLinha) {
      atual = candidata;
    } else {
      linhas.push(atual);
      atual = palavra;
    }
  }
  if (atual) linhas.push(atual);
  if (linhas.length <= 2) return linhas;
  return [linhas[0], cortar(linhas.slice(1).join(" "))];
}

/** Pontos do polígono com centro na origem; eixo 0 no topo, sentido horário. */
export function pontosDoRadar(valores: number[], maximo: number, raio: number): { x: number; y: number }[] {
  const n = valores.length;
  return valores.map((v, i) => {
    const r = raio * (Math.min(Math.max(v, 0), maximo) / maximo);
    const angulo = ((-90 + (i * 360) / n) * Math.PI) / 180;
    return { x: r * Math.cos(angulo), y: r * Math.sin(angulo) };
  });
}
