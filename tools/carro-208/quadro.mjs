// Um quadro do carro visto de um Ã¢ngulo (?az=graus na URL do mÃ³dulo). O build.mjs importa um por Ã¢ngulo.
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { LIMITES_LUZ, NIVEIS, nivelDaLuz } from "./paleta.mjs";

const AZ = Number(new URL(import.meta.url).searchParams.get("az") ?? 38);
const KIT = process.env.ANATOMY_KIT ?? "C:/Users/maano/.claude/skills/anatomy/kit";
const k = await import(pathToFileURL(join(KIT, "iso-kit.mjs")).href);
const G = await import(pathToFileURL(join(KIT, "lathe.mjs")).href);

export const LARGURA = 600;
export const ALTURA = 470;

// Medidas em cm de um Peugeot 208 (4,05 m x 1,74 m x 1,43 m, entre-eixos 2,54 m).
const X_FRENTE = 202;
const X_TRAS = -202;
const MEIA_LARGURA = 87;
const Z_SOLEIRA = 17;
const EIXO_DIANTE = 119;
const EIXO_TRAS = -135;
const R_PNEU = 31;
const Z_RODA = 31;
const Y_RODA = 74;
const L_PNEU = 19;
const FRENTE = 202.2;
const TRASEIRA = -202.2;
const Z_TETO = 144;
const COROA = 3.5;

const arredondar = (n) => Math.round(n * 2) / 2;
const fino = (n) => Math.round(n * 10) / 10;

// A escala e a origem vÃªm de um cÃ­rculo em volta do carro: nÃ£o mudam quando ele gira.
const circuloDeAjuste = [];
for (let a = 0; a < 16; a++) for (const z of [0, 146]) circuloDeAjuste.push([224 * Math.cos((a * Math.PI) / 8), 224 * Math.sin((a * Math.PI) / 8), z]);
const P = k.fitProjection(circuloDeAjuste, LARGURA, ALTURA, { pad: 6, azimuth: AZ, elevation: 34 });

const iso = (p) => k.iso(p, P);
const par = (p) => `${arredondar(p[0])} ${arredondar(p[1])}`;
const parFino = (p) => `${fino(p[0])} ${fino(p[1])}`;
const poligono = (pontos) => `M${pontos.map(iso).map(par).join(" ")}Z`;
const tracado = (pontos) => `M${pontos.map(iso).map(parFino).join(" ")}`;
const segmento = (a, b) => tracado([a, b]);

const visao = G.viewOf(P);
const luz = G.lightOf(P);
const de = (normal) => G.dot3(G.unit3(normal), visao) > 0.02;

// ---- perfis suaves ao longo do comprimento ----
function porTrechos(nos) {
  return (x) => {
    if (x <= nos[0][0]) return nos[0][1];
    for (let i = 1; i < nos.length; i++) {
      if (x <= nos[i][0]) {
        const [x0, y0] = nos[i - 1];
        const [x1, y1] = nos[i];
        return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
      }
    }
    return nos[nos.length - 1][1];
  };
}

function suavizar(f, sigma) {
  const raio = Math.ceil(sigma * 3);
  const peso = Array.from({ length: raio * 2 + 1 }, (_, i) => Math.exp(-((i - raio) ** 2) / (2 * sigma * sigma)));
  const soma = peso.reduce((a, b) => a + b, 0);
  const valores = [];
  for (let x = -260; x <= 260; x++) valores.push(peso.reduce((acc, p, i) => acc + p * f(x + i - raio), 0) / soma);
  return (x) => {
    const t = Math.min(valores.length - 1.001, Math.max(0, x + 260));
    const i = Math.floor(t);
    return valores[i] + (valores[i + 1] - valores[i]) * (t - i);
  };
}

const zTopo = suavizar(
  porTrechos([[-260, 94], [-202, 98], [-186, 112], [-125, 141.5], [-60, 144], [36, 143.5], [100, 93], [150, 86], [190, 79], [202, 77], [260, 70]]),
  6,
);
const zCintura = suavizar(
  porTrechos([[-260, 92], [-202, 94], [-150, 96], [-100, 96], [90, 96], [110, 88], [150, 81], [202, 76], [260, 74]]),
  9,
);
const cinturaEfetiva = (x) => Math.min(zCintura(x), zTopo(x) - 3);

function fatorPlanta(x) {
  const fim = (t) => 1 - 0.3 * Math.min(1, t) ** 2.2;
  if (x > 164) return fim((x - 164) / 38);
  if (x < -166) return fim((-166 - x) / 36);
  return 1;
}

function larguraLateral(x, z) {
  const zc = cinturaEfetiva(x);
  const f = fatorPlanta(x);
  const base = MEIA_LARGURA * f;
  if (z <= zc) return base * (1 - 0.045 * ((z - Z_SOLEIRA) / (zc - Z_SOLEIRA)) ** 2);
  const naCintura = base * 0.955;
  return naCintura - (naCintura - 60 * f) * Math.min(1, (z - zc) / (Z_TETO - zc));
}

const NS = 9;
const raioDoTeto = (x) => Math.min(9, (zTopo(x) - Z_SOLEIRA) / 4);
function meiaSecao(x) {
  const zt = zTopo(x);
  const rc = raioDoTeto(x);
  const zLado = zt - rc;
  const pontos = [];
  for (let i = 0; i < NS; i++) {
    const z = Z_SOLEIRA + ((zLado - Z_SOLEIRA) * i) / (NS - 1);
    pontos.push([larguraLateral(x, z), z]);
  }
  const yTopo = larguraLateral(x, zt) - rc * 0.9;
  const ancora = pontos[pontos.length - 1];
  for (let i = 1; i <= 4; i++) {
    const fi = (i * Math.PI) / 8;
    pontos.push([yTopo + (ancora[0] - yTopo) * Math.cos(fi), zLado + rc * Math.sin(fi)]);
  }
  for (let i = 1; i <= 4; i++) {
    const y = yTopo * (1 - i / 4);
    pontos.push([y, zt + COROA * (1 - (y / yTopo) ** 2)]);
  }
  return pontos;
}

const bordaDoTeto = (x) => larguraLateral(x, zTopo(x)) - raioDoTeto(x) * 0.9;
const alturaDoTeto = (x, y) => zTopo(x) + COROA * (1 - Math.min(1, (y / bordaDoTeto(x)) ** 2));

// ---- malha da carroceria ----
const SECOES = 35;
const grade = [];
for (let i = 0; i < SECOES; i++) {
  const x = X_FRENTE + ((X_TRAS - X_FRENTE) * i) / (SECOES - 1);
  const meia = meiaSecao(x);
  grade.push([...meia.map(([y, z]) => [x, y, z]), ...meia.slice(0, -1).reverse().map(([y, z]) => [x, -y, z])]);
}
const M = grade[0].length;

const niveis = Array.from({ length: NIVEIS }, () => []);
const bordas = new Map();

const paraFora = (normal, ponto) => (G.dot3(normal, G.sub3(ponto, [ponto[0], 0, 62])) < 0 ? G.mul3(normal, -1) : normal);

const normais = grade.map((secao, i) =>
  secao.map((ponto, j) => {
    const dx = G.sub3(grade[Math.min(SECOES - 1, i + 1)][j], grade[Math.max(0, i - 1)][j]);
    const dy = G.sub3(secao[Math.min(M - 1, j + 1)], secao[Math.max(0, j - 1)]);
    return paraFora(G.unit3(G.cross3(dx, dy)), ponto);
  }),
);

// A luz de cada vÃ©rtice Ã© suavizada com os vizinhos: tira o serrilhado dos contornos entre tons.
let luzGrade = normais.map((secao) => secao.map((n) => G.dot3(n, luz)));
for (let passo = 0; passo < 2; passo++) {
  luzGrade = luzGrade.map((secao, i) =>
    secao.map((valor, j) => {
      let soma = valor * 4;
      let peso = 4;
      for (const [di, dj] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const v = luzGrade[i + di]?.[j + dj];
        if (v !== undefined) {
          soma += v;
          peso += 1;
        }
      }
      return soma / peso;
    }),
  );
}

function cortar(poligonoLuz, mantem, limite) {
  const saida = [];
  poligonoLuz.forEach((a, n) => {
    const b = poligonoLuz[(n + 1) % poligonoLuz.length];
    const dentroA = mantem(a.s, limite);
    const dentroB = mantem(b.s, limite);
    if (dentroA) saida.push(a);
    if (dentroA !== dentroB) {
      const t = (limite - a.s) / (b.s - a.s);
      saida.push({ p: [a.p[0] + (b.p[0] - a.p[0]) * t, a.p[1] + (b.p[1] - a.p[1]) * t], s: limite });
    }
  });
  return saida;
}

// Cada polÃ­gono Ã© cortado nos limites de tom do kit; quando cabe num tom sÃ³, vai inteiro, sem dividir.
function repartirPorTom(poligonoLuz) {
  const menor = Math.min(...poligonoLuz.map((v) => v.s));
  const maior = Math.max(...poligonoLuz.map((v) => v.s));
  const primeiro = nivelDaLuz(menor);
  const ultimo = nivelDaLuz(maior);
  if (primeiro === ultimo) {
    niveis[primeiro].push(`M${poligonoLuz.map(({ p }) => par(p)).join(" ")}Z`);
    return;
  }
  for (let nivel = primeiro; nivel <= ultimo; nivel++) {
    let parte = poligonoLuz;
    if (nivel > 0) parte = cortar(parte, (s, l) => s >= l, LIMITES_LUZ[nivel - 1]);
    if (nivel < NIVEIS - 1 && parte.length > 2) parte = cortar(parte, (s, l) => s <= l, LIMITES_LUZ[nivel]);
    if (parte.length >= 3) niveis[nivel].push(`M${parte.map(({ p }) => par(p)).join(" ")}Z`);
  }
}

const chaveAresta = (i0, j0, i1, j1) => {
  const a = i0 * M + (j0 % M);
  const b = i1 * M + (j1 % M);
  return a < b ? `${a}:${b}` : `${b}:${a}`;
};

// Quadriláteros vizinhos de um mesmo tom viram uma faixa só: menos vértices para guardar e desenhar.
function emitirFaixa(i, de, ate, tom) {
  const linhaDeCima = [];
  const linhaDeBaixo = [];
  for (let jj = de; jj <= ate + 1; jj++) {
    linhaDeCima.push(iso(grade[i][jj % M]));
    linhaDeBaixo.push(iso(grade[i + 1][jj % M]));
  }
  niveis[tom].push(`M${[...linhaDeCima, ...linhaDeBaixo.reverse()].map(par).join(" ")}Z`);
}

for (let i = 0; i < SECOES - 1; i++) {
  let faixa = null;
  for (let j = 0; j < M - 1; j++) {
    const j1 = (j + 1) % M;
    const a = grade[i][j];
    const b = grade[i + 1][j];
    const c = grade[i + 1][j1];
    const d = grade[i][j1];
    const centro = G.mul3(G.add3(G.add3(a, b), G.add3(c, d)), 0.25);
    const normal = paraFora(G.unit3(G.cross3(G.sub3(b, a), G.sub3(d, a))), centro);
    const visivel = G.dot3(normal, visao) > 1e-6;
    const arestas = [
      [chaveAresta(i, j, i + 1, j), [a, b]],
      [chaveAresta(i + 1, j, i + 1, j1), [b, c]],
      [chaveAresta(i, j1, i + 1, j1), [d, c]],
      [chaveAresta(i, j, i, j1), [a, d]],
    ];
    for (const [chave, extremos] of arestas) {
      const e = bordas.get(chave) ?? { total: 0, visiveis: 0, extremos };
      e.total++;
      if (visivel) e.visiveis++;
      bordas.set(chave, e);
    }
    if (!visivel) {
      if (faixa) emitirFaixa(i, faixa.de, faixa.ate, faixa.tom);
      faixa = null;
      continue;
    }
    const vertices = [[a, luzGrade[i][j]], [b, luzGrade[i + 1][j]], [c, luzGrade[i + 1][j1]], [d, luzGrade[i][j1]]].map(([ponto, s]) => ({ p: iso(ponto), s }));
    const tons = new Set(vertices.map((v) => nivelDaLuz(v.s)));
    if (tons.size === 1) {
      const tom = [...tons][0];
      if (faixa && faixa.tom === tom && faixa.ate === j - 1) faixa.ate = j;
      else {
        if (faixa) emitirFaixa(i, faixa.de, faixa.ate, faixa.tom);
        faixa = { de: j, ate: j, tom };
      }
      continue;
    }
    if (faixa) emitirFaixa(i, faixa.de, faixa.ate, faixa.tom);
    faixa = null;
    for (const triangulo of [[0, 1, 2], [0, 2, 3]]) repartirPorTom(triangulo.map((n) => vertices[n]));
  }
  if (faixa) emitirFaixa(i, faixa.de, faixa.ate, faixa.tom);
}

const elementos = [];
const empilhar = (e) => elementos.push(e);

function solido(caminhos, classe, { crease = true } = {}) {
  empilhar({ d: caminhos.fill, f: `${classe}.base` });
  caminhos.shades.forEach((d, i) => {
    if (!d) return;
    empilhar(caminhos.seamless ? { d, f: `${classe}.s${i}`, s: `${classe}.s${i}`, w: 0.4 } : { d, f: `${classe}.s${i}` });
  });
  if (caminhos.top) {
    empilhar(caminhos.seamless ? { d: caminhos.top, f: `${classe}.top`, s: `${classe}.top`, w: 0.4 } : { d: caminhos.top, f: `${classe}.top` });
  }
  if (crease && caminhos.crease) empilhar({ d: caminhos.crease, s: "linha.lo", w: 0.8 });
  if (crease && caminhos.bevel) empilhar({ d: caminhos.bevel, s: "linha.mid", w: 0.8 });
  empilhar({ d: caminhos.outline, s: `${classe}.borda`, w: 1.2 });
}

const linha = (d, tom = "lo", w = 0.9) => d && empilhar({ d, s: `linha.${tom}`, w });
const decal = (pontos, classe, w = 1) => empilhar({ d: poligono(pontos), f: `${classe}.base`, s: `${classe}.borda`, w });
const reflexo = (pontos, o = 0.14) => empilhar({ d: poligono(pontos), f: "linha.lit", o });

function bolinha(p3, r, chave) {
  const [x, y] = iso(p3).map(arredondar);
  empilhar({ d: `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, f: chave });
}

function capa(indice, normal) {
  if (!de(normal)) return;
  empilhar({ d: poligono(grade[indice]), f: `corpo.l${nivelDaLuz(G.dot3(G.unit3(normal), luz))}`, s: "corpo.borda", w: 1.3 });
}

function carroceria() {
  niveis.forEach((lista, i) => {
    if (lista.length) empilhar({ d: lista.join(""), f: `corpo.l${i}`, s: `corpo.l${i}`, w: 0.5 });
  });
  const contorno = [];
  for (const { total, visiveis, extremos } of bordas.values()) {
    if (visiveis === 1 && total <= 2) contorno.push(`M${parFino(iso(extremos[0]))}L${parFino(iso(extremos[1]))}`);
  }
  empilhar({ d: contorno.join(""), s: "corpo.borda", w: 1.3 });
  capa(0, [1, 0, 0]);
  capa(SECOES - 1, [-1, 0, 0]);
}

// ---- pontos sobre a pele ----
const lateral = (x, z, fora = 0.25, lado = 1) => [x, lado * (larguraLateral(x, z) + fora), z];
const linhaLateral = (xa, xb, z, lado, passos = 14) => tracado(Array.from({ length: passos + 1 }, (_, i) => lateral(xa + ((xb - xa) * i) / passos, z, 0.25, lado)));
const sobreOTeto = (x, y, fora = 0.4) => [x, y, alturaDoTeto(x, y) + fora];

function janelaLateral(lista, lado) {
  const pontos = [];
  lista.forEach(([x, z], i) => {
    const [px, pz] = lista[(i + 1) % lista.length];
    for (let t = 0; t < 6; t++) {
      const xx = x + ((px - x) * t) / 6;
      const zz = z + ((pz - z) * t) / 6;
      pontos.push(lateral(xx, Math.min(zz, zTopo(xx) - 8), 0.3, lado));
    }
  });
  decal(pontos, "vidro", 1.1);
  linha(tracado([...pontos, pontos[0]].map(([x, y, z]) => [x, y + 0.2 * lado, z])), "mid", 0.7);
}

function vidrosLaterais(lado) {
  janelaLateral([[84, 98], [4, 98], [0, 134], [40, 134]], lado);
  janelaLateral([[-2, 98], [-84, 98], [-80, 133], [-2, 134]], lado);
  janelaLateral([[-90, 98], [-170, 101], [-148, 121], [-88, 131]], lado);
  const montante = [lateral(4, 98, 0.35, lado), lateral(-2, 98, 0.35, lado), lateral(-2, 136, 0.35, lado), lateral(4, 136, 0.35, lado)];
  decal(montante.map(([x, y, z]) => [x, y, Math.min(z, zTopo(x) - 8)]), "preto", 0.8);
  linha(tracado(Array.from({ length: 16 }, (_, i) => lateral(88 - (i * 266) / 15, 97.6, 0.45, lado))), "hi", 1);
  const na = (x, z) => lateral(x, Math.min(z, zTopo(x) - 8), 0.35, lado);
  reflexo([na(78, 100), na(58, 100), na(18, 130), na(36, 130)], 0.1);
  reflexo([na(-8, 100), na(-26, 100), na(-66, 131), na(-48, 131)], 0.1);
}

function parabrisa() {
  const xa = 93;
  const xb = 42;
  const meio = (x) => bordaDoTeto(x) - 8;
  const contorno = [];
  for (let i = 0; i <= 6; i++) contorno.push([xa, -meio(xa) + (2 * meio(xa) * i) / 6]);
  for (let i = 1; i <= 8; i++) {
    const x = xa + ((xb - xa) * i) / 8;
    contorno.push([x, meio(x)]);
  }
  for (let i = 1; i <= 6; i++) contorno.push([xb, meio(xb) - (2 * meio(xb) * i) / 6]);
  for (let i = 1; i < 8; i++) {
    const x = xb + ((xa - xb) * i) / 8;
    contorno.push([x, -meio(x)]);
  }
  decal(contorno.map(([x, y]) => sobreOTeto(x, y, 0.3)), "vidro", 1.2);
  const faixa = [[xb + 4, -meio(xb + 4)], [xb + 4, meio(xb + 4)], [xb + 14, meio(xb + 14)], [xb + 14, -meio(xb + 14)]];
  decal(faixa.map(([x, y]) => sobreOTeto(x, y, 0.5)), "preto", 0.6);
  reflexo([sobreOTeto(84, 14), sobreOTeto(84, 40), sobreOTeto(54, 24), sobreOTeto(54, -2)]);
  reflexo([sobreOTeto(84, -2), sobreOTeto(84, 6), sobreOTeto(60, -4), sobreOTeto(60, -12)], 0.1);
  linha(tracado([sobreOTeto(90, -52), sobreOTeto(70, -20), sobreOTeto(60, -4)]), "hi", 1.1);
  linha(tracado([sobreOTeto(90, 10), sobreOTeto(72, 36), sobreOTeto(62, 54)]), "hi", 1.1);
}

function vidroTraseiro() {
  const xa = -138;
  const xb = -182;
  const meio = (x) => bordaDoTeto(x) - 9;
  const contorno = [];
  for (let i = 0; i <= 6; i++) contorno.push([xa, -meio(xa) + (2 * meio(xa) * i) / 6]);
  for (let i = 1; i <= 8; i++) {
    const x = xa + ((xb - xa) * i) / 8;
    contorno.push([x, meio(x)]);
  }
  for (let i = 1; i <= 6; i++) contorno.push([xb, meio(xb) - (2 * meio(xb) * i) / 6]);
  for (let i = 1; i < 8; i++) {
    const x = xb + ((xa - xb) * i) / 8;
    contorno.push([x, -meio(x)]);
  }
  decal(contorno.map(([x, y]) => sobreOTeto(x, y, 0.3)), "vidro", 1.2);
  for (const t of [0.25, 0.5, 0.75]) {
    const x = xa + (xb - xa) * t;
    linha(tracado([sobreOTeto(x, -meio(x) + 4, 0.5), sobreOTeto(x, meio(x) - 4, 0.5)]), "lo", 0.7);
  }
  linha(tracado([sobreOTeto(-160, 0, 0.6), sobreOTeto(-178, -34, 0.6)]), "hi", 1.1);
  reflexo([sobreOTeto(-142, -36, 0.4), sobreOTeto(-142, -18, 0.4), sobreOTeto(-176, -24, 0.4), sobreOTeto(-176, -42, 0.4)], 0.1);
  decal([sobreOTeto(-182, -meio(-182), 0.5), sobreOTeto(-182, meio(-182), 0.5), sobreOTeto(-186, meio(-186), 0.5), sobreOTeto(-186, -meio(-186), 0.5)], "preto", 0.6);
}

function detalhesDoTeto() {
  const calha = (lado) =>
    tracado(Array.from({ length: 22 }, (_, i) => {
      const x = 40 - (i * 160) / 21;
      return sobreOTeto(x, lado * (bordaDoTeto(x) - 1.5), 0.3);
    }));
  linha(calha(1), "mid", 0.9);
  linha(calha(-1), "mid", 0.9);
  for (const y of [-30, 30]) linha(tracado(Array.from({ length: 9 }, (_, i) => { const x = 108 + (i * 82) / 8; return sobreOTeto(x, y * (1 - 0.3 * (i / 8)), 0.3); })), "mid", 0.9);
  for (const lado of [1, -1]) linha(tracado(Array.from({ length: 12 }, (_, i) => { const x = 104 + (i * 88) / 11; return sobreOTeto(x, lado * (bordaDoTeto(x) - 2), 0.3); })), "mid", 0.8);
  linha(tracado(Array.from({ length: 13 }, (_, i) => { const y = -64 + (i * 128) / 12; return sobreOTeto(188, y, 0.3); })), "mid", 0.9);
  for (const y of [-14, 14]) bolinha(sobreOTeto(176, y, 0.3), 0.9, "linha.hi");
  linha(tracado(Array.from({ length: 13 }, (_, i) => { const y = -60 + (i * 120) / 12; return sobreOTeto(-188, y, 0.3); })), "mid", 0.8);
  solido(k.slabOf({ x: -112, y: -3, w: 16, d: 6, r: 2 }, alturaDoTeto(-104, 0) - 0.5, 4, P, 3, 0.4), "preto", { crease: false });
}

function detalhesLaterais(lado) {
  for (const x of [98, 0, -88]) linha(tracado([lateral(x, Z_SOLEIRA + 6, 0.25, lado), lateral(x, 66, 0.25, lado), lateral(x, 90, 0.25, lado)]), "mid", 0.9);
  linha(linhaLateral(100, -140, 61, lado), "lo", 1);
  linha(linhaLateral(100, -140, 59.5, lado), "faint", 0.7);
  linha(linhaLateral(80, -100, 34, lado), "lo", 0.9);
  linha(linhaLateral(96, -190, 95.6, lado), "mid", 0.8);
  const ySoleira = lado > 0 ? larguraLateral(0, 20) - 3 : -(larguraLateral(0, 20) - 3) - 5;
  solido(k.slabOf({ x: -98, y: ySoleira, w: 178, d: 5, r: 2 }, Z_SOLEIRA, 8, P, 3, 0.4), "preto", { crease: false });
  for (const [x, z] of [[16, 70], [-76, 70]]) {
    const y = lado > 0 ? larguraLateral(x, z) - 0.5 : -(larguraLateral(x, z) - 0.5) - 3;
    solido(k.slabOf({ x, y, w: 14, d: 3, r: 1.4 }, z, 3, P, 3, 0.3), "liga", { crease: false });
    const yf = lado * (larguraLateral(x, z) + 3.4);
    linha(tracado([[x - 1, yf, z - 1.2], [x + 15, yf, z - 1.2]]), "lo", 0.7);
  }
  bolinha(lateral(96, 66, 0.3, lado), 1.2, "farol.top");
  linha(tracado([lateral(94, 66, 0.4, lado), lateral(98, 66, 0.4, lado)]), "lo", 0.7);
}

function retrovisor(lado) {
  const base = larguraLateral(90, 100);
  const y = lado > 0 ? base - 2 : -(base - 2) - 22;
  solido(k.slabOf({ x: 90, y, w: 16, d: 22, r: 5.5 }, 91, 11, P, 5, 0.5), "corpo");
  const yBraco = lado > 0 ? base - 4 : -(base - 4) - 6;
  solido(k.slabOf({ x: 94, y: yBraco, w: 8, d: 6, r: 1.5 }, 93, 4, P, 3, 0.3), "preto", { crease: false });
  linha(tracado([[91, lado * (base + 21), 96], [105, lado * (base + 21), 96]]), "hi", 0.8);
}

function cavaRoda(xc, lado) {
  const lim = Math.asin((Z_SOLEIRA - Z_RODA) / 37);
  const arco = (raio, fora, a, b, passos = 30) =>
    Array.from({ length: passos + 1 }, (_, i) => {
      const t = a + ((b - a) * i) / passos;
      return lateral(xc + raio * Math.cos(t), Math.max(Z_SOLEIRA, Z_RODA + raio * Math.sin(t)), fora, lado);
    });
  decal(arco(37, 0.2, lim, Math.PI - lim), "preto", 1);
  linha(tracado(arco(39.5, 0.3, lim * 0.9, Math.PI - lim * 0.9)), "hi", 1);
  linha(tracado(arco(41.5, 0.3, lim * 0.7, Math.PI - lim * 0.7)), "faint", 0.8);
}

function roda(xc, lado, detalhada) {
  const F = G.frameOf([xc, 0, Z_RODA], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  const interno = lado * (Y_RODA - L_PNEU / 2);
  const externo = lado * (Y_RODA + L_PNEU / 2);
  const faixa = (a, b) => [Math.min(a, b), Math.max(a, b)];
  const fora = (d) => externo + lado * d;
  solido(G.disc(...faixa(interno, externo), R_PNEU, F, P, { steps: 40 }), "pneu");
  if (!detalhada) return;
  const ribs = G.ribsOf(F, ...faixa(interno + lado * 0.5, externo - lado * 0.5), R_PNEU, 24, P);
  linha(typeof ribs === "string" ? ribs : "", "lo", 0.7);
  for (const r of [29.5, 27, 24.5]) linha(G.circleOf(F, fora(0), r, P), "mid", r === 29.5 ? 0.9 : 0.7);
  solido(G.disc(...faixa(fora(-0.2), fora(0.4)), 19.4, F, P, { steps: 36 }), "preto", { crease: false });
  linha(G.circleOf(F, fora(0.5), 15, P), "lo", 0.7);
  linha(G.circleOf(F, fora(0.5), 12, P), "lo", 0.7);
  solido(G.ringBand(...faixa(fora(-0.2), fora(1.6)), 18, 21.8, F, P, { steps: 36 }), "liga", { crease: false });
  const raios = G.spokesOf(F, fora(1), 6, 18.2, 10, P, { phase: 0.15 });
  empilhar({ d: raios, s: "liga.borda", w: 4.4 });
  empilhar({ d: raios, s: "liga.s2", w: 3.2 });
  empilhar({ d: raios, s: "liga.top", w: 1 });
  solido(G.disc(...faixa(fora(0), fora(2.6)), 6.4, F, P, { steps: 32 }), "liga", { crease: false });
  linha(G.circleOf(F, fora(2.7), 3.4, P), "mid", 0.8);
  for (const p of G.dotsOf(F, fora(2.7), 4.9, 5, P, { all: true })) empilhar({ d: `M${arredondar(p[0]) - 0.9} ${arredondar(p[1])}a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0 -1.8 0Z`, f: "linha.hi" });
}

function plano(x, normalX, folgaX) {
  const largura = grade[normalX > 0 ? 0 : SECOES - 1].reduce((m, [, y]) => Math.max(m, y), 0);
  const f = (y, z) => [x, Math.max(-largura + 1, Math.min(largura - 1, y)), z];
  const circulo = (y, z, r, passos = 22) => tracado(Array.from({ length: passos + 1 }, (_, i) => f(y + r * Math.cos((2 * Math.PI * i) / passos), z + r * Math.sin((2 * Math.PI * i) / passos))));
  return { largura, f, circulo, folgaX };
}

function frente() {
  const { largura, f, circulo } = plano(FRENTE, 1);
  for (const lado of [1, -1]) {
    const s = (y) => y * lado;
    decal([f(s(36), 60), f(s(58), 62), f(s(58), 74), f(s(41), 76)], "vidro", 1.2);
    linha(circulo(s(50), 66.5, 4.2), "hi", 0.9);
    linha(circulo(s(50), 66.5, 2.4), "mid", 0.8);
    bolinha(f(s(50), 66.5), 1, "linha.hi");
    for (const y0 of [42, 47, 52, 57]) linha(segmento(f(s(y0), 70.5), f(s(y0 + 1.5), 74.5)), "mid", 0.7);
    linha(segmento(f(s(37), 62), f(s(57), 64)), "lit", 1.3);
    linha(segmento(f(s(41), 75.2), f(s(57), 73.4)), "lit", 1);
    decal([f(s(44), 26), f(s(57), 26), f(s(57), 44), f(s(47), 44)], "preto", 1);
    for (const y0 of [48, 51.5, 55]) linha(segmento(f(s(y0), 29), f(s(y0 + 1.2), 41)), "mid", 0.9);
    linha(circulo(s(40), 47.5, 1.7, 14), "hi", 0.8);
    bolinha(f(s(40), 47.5), 0.6, "linha.hi");
  }
  decal([f(-34, 54), f(-30, 68), f(30, 68), f(34, 54), f(28, 46), f(-28, 46)], "preto", 1.2);
  linha(tracado([f(-30, 68.6), f(30, 68.6)]), "hi", 0.9);
  for (let z = 49; z <= 65; z += 2.6) linha(segmento(f(-28, z), f(28, z + 1.4)), "mid", 0.8);
  decal([f(-5.5, 66.5), f(5.5, 66.5), f(5.5, 57), f(0, 50), f(-5.5, 57)], "liga", 1);
  linha(tracado([f(-3, 63), f(0, 54), f(3, 63)]), "mid", 0.7);
  decal([f(-38, 28), f(-33, 42), f(33, 42), f(38, 28), f(33, 24), f(-33, 24)], "preto", 1.2);
  for (let z = 26; z <= 40; z += 3) for (let y = -29; y <= 29; y += 3.6) if (Math.abs(y) > 20 || z < 29 || z > 40) bolinha(f(y + ((z / 3) % 2) * 1.8, z), 0.55, "linha.mid");
  decal([f(-19, 30), f(19, 30), f(19, 40), f(-19, 40)], "placa", 1.1);
  linha(segmento(f(-17, 35), f(17, 35)), "lo", 0.7);
  for (const y of [-17, 17]) bolinha(f(y, 32), 0.7, "linha.lo");
  linha(tracado([f(-64, 46), f(-44, 46)]), "lo", 0.7);
  linha(tracado([f(64, 46), f(44, 46)]), "lo", 0.7);
  solido(k.slabOf({ x: 196, y: -largura + 4, w: 12, d: 2 * (largura - 4), r: 6 }, Z_SOLEIRA, 7, P, 4, 0.4), "preto", { crease: false });
}

function traseira() {
  const { largura, f } = plano(TRASEIRA, -1);
  for (const lado of [1, -1]) {
    const s = (y) => y * lado;
    decal([f(s(34), 62), f(s(58), 60), f(s(58), 74), f(s(38), 76)], "vidro", 1.2);
    for (const y0 of [40, 46, 52]) linha(segmento(f(s(y0), 64), f(s(y0 + 3.5), 73)), "lit", 1.4);
    linha(segmento(f(s(36), 63), f(s(57), 62)), "lit", 1.1);
    decal([f(s(40), 24), f(s(58), 24), f(s(58), 30), f(s(42), 30)], "preto", 0.9);
    decal([f(s(52), 25.5), f(s(57), 25.5), f(s(57), 28.5), f(s(52), 28.5)], "farol", 0.7);
  }
  decal([f(-34, 66), f(34, 66), f(34, 71), f(-34, 71)], "preto", 1);
  for (let y = -28; y <= 28; y += 8) linha(segmento(f(y, 67.5), f(y + 4.5, 67.5)), "lit", 0.9);
  linha(tracado([f(-largura + 6, 77), f(largura - 6, 77)]), "mid", 0.9);
  decal([f(-19, 36), f(19, 36), f(19, 46), f(-19, 46)], "placa", 1.1);
  linha(segmento(f(-17, 41), f(17, 41)), "lo", 0.7);
  for (const y of [-17, 17]) bolinha(f(y, 38), 0.7, "linha.lo");
  decal([f(-52, 22), f(52, 22), f(48, 32), f(-48, 32)], "preto", 1);
  for (const y of [-36, -24, 24, 36]) linha(segmento(f(y, 23), f(y, 31)), "mid", 0.8);
  solido(k.slabOf({ x: -208, y: -largura + 4, w: 12, d: 2 * (largura - 4), r: 6 }, Z_SOLEIRA, 7, P, 4, 0.4), "preto", { crease: false });
}

// ---- montagem, de trÃ¡s para a frente em relaÃ§Ã£o a quem olha ----
const LADOS = [1, -1];
for (const lado of LADOS) if (!de([0, lado, 0])) for (const x of [EIXO_TRAS, EIXO_DIANTE]) roda(x, lado, false);
solido(k.slabOf({ x: -190, y: -76, w: 380, d: 152, r: 20 }, 8, 9, P, 8, 0), "preto", { crease: false });
for (const lado of LADOS) if (!de([0, lado, 0])) retrovisor(lado);
carroceria();
detalhesDoTeto();
if (de([0.62, 0, 0.78])) parabrisa();
if (de([-0.44, 0, 0.9])) vidroTraseiro();
for (const lado of LADOS) {
  if (!de([0, lado, 0])) continue;
  vidrosLaterais(lado);
  detalhesLaterais(lado);
}
for (const lado of LADOS) if (de([0, lado, 0])) retrovisor(lado);
if (de([1, 0, 0])) frente();
if (de([-1, 0, 0])) traseira();
for (const lado of LADOS) {
  if (!de([0, lado, 0])) continue;
  cavaRoda(EIXO_DIANTE, lado);
  cavaRoda(EIXO_TRAS, lado);
  for (const x of [EIXO_TRAS, EIXO_DIANTE]) roda(x, lado, true);
}

const chao = [[X_TRAS, -MEIA_LARGURA], [X_FRENTE, -MEIA_LARGURA], [X_FRENTE, MEIA_LARGURA], [X_TRAS, MEIA_LARGURA]].map(([x, y]) => k.iso([x, y, 0], P));
export const SOMBRA = {
  cx: arredondar(chao.reduce((s, [x]) => s + x, 0) / 4),
  cy: arredondar(chao.reduce((s, [, y]) => s + y, 0) / 4),
  rx: arredondar(((Math.max(...chao.map(([x]) => x)) - Math.min(...chao.map(([x]) => x))) / 2) * 0.8),
  ry: arredondar(((Math.max(...chao.map(([, y]) => y)) - Math.min(...chao.map(([, y]) => y))) / 2) * 0.55),
};

// Junta traÃ§os vizinhos de mesmo estilo para o app desenhar menos caminhos.
export const ELEMENTOS = [];
for (const e of elementos) {
  const anterior = ELEMENTOS[ELEMENTOS.length - 1];
  if (anterior && anterior.f === e.f && anterior.s === e.s && anterior.w === e.w && anterior.o === e.o) anterior.d += e.d;
  else ELEMENTOS.push({ ...e });
}

