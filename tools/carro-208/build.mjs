import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { NIVEIS, PALETA, nivelDaLuz } from "./paleta.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const KIT = process.env.ANATOMY_KIT ?? "C:/Users/maano/.claude/skills/anatomy/kit";
const k = await import(pathToFileURL(join(KIT, "iso-kit.mjs")).href);
const G = await import(pathToFileURL(join(KIT, "lathe.mjs")).href);

const LARGURA = 600;
const ALTURA = 380;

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
const Z_TETO = 144;
const COROA = 3.5;

function arredondar(n) {
  return Math.round(n * 10) / 10;
}

const P = k.fitProjection(
  [...k.boxCorners({ x: -208, y: -100, w: 416, d: 200 }, 0, 146)],
  LARGURA,
  ALTURA,
  { pad: 8, azimuth: 38, elevation: 22 },
);

const iso = (p) => k.iso(p, P);
const poligono = (pontos) => `M${pontos.map(iso).map(([x, y]) => `${arredondar(x)} ${arredondar(y)}`).join("L")}Z`;
const segmento = (a, b) => k.segment(a, b, P);
const tracado = (pontos) => `M${pontos.map(iso).map(([x, y]) => `${arredondar(x)} ${arredondar(y)}`).join("L")}`;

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
  const inicio = -260;
  const valores = [];
  for (let x = inicio; x <= 260; x++) valores.push(peso.reduce((acc, p, i) => acc + p * f(x + i - raio), 0) / soma);
  return (x) => {
    const t = Math.min(valores.length - 1.001, Math.max(0, x - inicio));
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

// Meia largura da carroceria numa altura z: reta e levemente inclinada até a cintura, depois a cabine afunila.
function larguraLateral(x, z) {
  const zc = cinturaEfetiva(x);
  const f = fatorPlanta(x);
  const base = MEIA_LARGURA * f;
  if (z <= zc) return base * (1 - 0.045 * ((z - Z_SOLEIRA) / (zc - Z_SOLEIRA)) ** 2);
  const naCintura = base * 0.955;
  return naCintura - (naCintura - 60 * f) * Math.min(1, (z - zc) / (Z_TETO - zc));
}

const NS = 9;
function meiaSecao(x) {
  const zt = zTopo(x);
  const rc = Math.min(9, (zt - Z_SOLEIRA) / 4);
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

const alturaDoTeto = (x, y) => {
  const yTopo = larguraLateral(x, zTopo(x)) - Math.min(9, (zTopo(x) - Z_SOLEIRA) / 4) * 0.9;
  return zTopo(x) + COROA * (1 - Math.min(1, (y / yTopo) ** 2));
};

// ---- malha da carroceria ----
const SECOES = 45;
const grade = [];
for (let i = 0; i < SECOES; i++) {
  const x = X_FRENTE + ((X_TRAS - X_FRENTE) * i) / (SECOES - 1);
  const meia = meiaSecao(x);
  const direita = meia.map(([y, z]) => [x, y, z]);
  const esquerda = meia.slice(0, -1).reverse().map(([y, z]) => [x, -y, z]);
  grade.push([...direita, ...esquerda]);
}
const M = grade[0].length;

const visao = G.viewOf(P);
const luz = G.lightOf(P);
const niveis = Array.from({ length: NIVEIS }, () => []);
const bordas = new Map();

function paraFora(normal, ponto) {
  return G.dot3(normal, G.sub3(ponto, [ponto[0], 0, 62])) < 0 ? G.mul3(normal, -1) : normal;
}

// Normal por vértice (diferenças centrais na grade): é o que tira as manchas de facetas.
const normais = grade.map((secao, i) =>
  secao.map((ponto, j) => {
    const dx = G.sub3(grade[Math.min(SECOES - 1, i + 1)][j], grade[Math.max(0, i - 1)][j]);
    const dy = G.sub3(secao[Math.min(M - 1, j + 1)], secao[Math.max(0, j - 1)]);
    return paraFora(G.unit3(G.cross3(dx, dy)), ponto);
  }),
);

// Corta um polígono onde a luz passa de um limite: os contornos entre tons seguem a curva, não a grade.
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

const PASSO_LUZ = 1.15 / (NIVEIS - 1);
const centroDoNivel = (i) => -0.15 + i * PASSO_LUZ;

function repartirPorTom(triangulo) {
  const menor = Math.min(...triangulo.map((v) => v.s));
  const maior = Math.max(...triangulo.map((v) => v.s));
  for (let nivel = nivelDaLuz(menor); nivel <= nivelDaLuz(maior); nivel++) {
    let parte = triangulo;
    if (nivel > 0) parte = cortar(parte, (s, l) => s >= l, centroDoNivel(nivel) - PASSO_LUZ / 2);
    if (nivel < NIVEIS - 1 && parte.length > 2) parte = cortar(parte, (s, l) => s <= l, centroDoNivel(nivel) + PASSO_LUZ / 2);
    if (parte.length < 3) continue;
    niveis[nivel].push(`M${parte.map(({ p }) => `${arredondar(p[0])} ${arredondar(p[1])}`).join("L")}Z`);
  }
}

function quadrilatero(i, j) {
  const j1 = (j + 1) % M;
  const a = grade[i][j];
  const b = grade[i + 1][j];
  const c = grade[i + 1][j1];
  const d = grade[i][j1];
  const centro = G.mul3(G.add3(G.add3(a, b), G.add3(c, d)), 0.25);
  const normal = paraFora(G.unit3(G.cross3(G.sub3(b, a), G.sub3(d, a))), centro);
  const luzMedia = (normais[i][j].reduce((s, v, n) => s + v * luz[n], 0) +
    normais[i + 1][j].reduce((s, v, n) => s + v * luz[n], 0) +
    normais[i + 1][j1].reduce((s, v, n) => s + v * luz[n], 0) +
    normais[i][j1].reduce((s, v, n) => s + v * luz[n], 0)) / 4;
  return { pontos: [a, b, c, d], normal, luz: luzMedia, visivel: G.dot3(normal, visao) > 1e-6 };
}

const chaveAresta = (i0, j0, i1, j1) => {
  const a = i0 * M + (j0 % M);
  const b = i1 * M + (j1 % M);
  return a < b ? `${a}:${b}` : `${b}:${a}`;
};

for (let i = 0; i < SECOES - 1; i++) {
  for (let j = 0; j < M - 1; j++) {
    const q = quadrilatero(i, j);
    const arestas = [
      [chaveAresta(i, j, i + 1, j), [q.pontos[0], q.pontos[1]]],
      [chaveAresta(i + 1, j, i + 1, j + 1), [q.pontos[1], q.pontos[2]]],
      [chaveAresta(i, j + 1, i + 1, j + 1), [q.pontos[3], q.pontos[2]]],
      [chaveAresta(i, j, i, j + 1), [q.pontos[0], q.pontos[3]]],
    ];
    for (const [chave, par] of arestas) {
      const e = bordas.get(chave) ?? { total: 0, visiveis: 0, par };
      e.total++;
      if (q.visivel) e.visiveis++;
      bordas.set(chave, e);
    }
    if (q.visivel) {
      const j1 = (j + 1) % M;
      const vertices = [[grade[i][j], normais[i][j]], [grade[i + 1][j], normais[i + 1][j]], [grade[i + 1][j1], normais[i + 1][j1]], [grade[i][j1], normais[i][j1]]]
        .map(([ponto, normal]) => ({ p: iso(ponto), s: G.dot3(normal, luz) }));
      for (const triangulo of [[0, 1, 2], [0, 2, 3]]) repartirPorTom(triangulo.map((n) => vertices[n]));
    }
  }
}

let elementos = [];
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
  if (crease && caminhos.crease) empilhar({ d: caminhos.crease, s: "linha.faint", w: 0.8 });
  if (crease && caminhos.bevel) empilhar({ d: caminhos.bevel, s: "linha.faint", w: 0.8 });
  empilhar({ d: caminhos.outline, s: `${classe}.borda`, w: 1.1 });
}

const linha = (d, tom = "lo", w = 0.9) => d && empilhar({ d, s: `linha.${tom}`, w });
const decal = (pontos, classe, w = 0.9) => empilhar({ d: poligono(pontos), f: `${classe}.base`, s: `${classe}.borda`, w });
const reflexo = (pontos, o = 0.14) => empilhar({ d: poligono(pontos), f: "linha.lit", o });

function carroceria() {
  niveis.forEach((lista, i) => {
    if (lista.length) empilhar({ d: lista.join(""), f: `corpo.l${i}`, s: `corpo.l${i}`, w: 0.5 });
  });
  const contorno = [];
  for (const { total, visiveis, par } of bordas.values()) {
    if (visiveis === 1 && total <= 2) contorno.push(`M${iso(par[0]).map(arredondar).join(" ")}L${iso(par[1]).map(arredondar).join(" ")}`);
  }
  empilhar({ d: contorno.join(""), s: "corpo.borda", w: 1.1 });

  // Frente reta: o para-choque e a grade ficam nesta face.
  const face = grade[0];
  const n = [1, 0, 0];
  if (G.dot3(n, visao) > 0) {
    empilhar({ d: poligono(face), f: `corpo.l${nivelDaLuz(G.dot3(n, luz))}`, s: "corpo.borda", w: 1.1 });
  }
}

// ---- pontos sobre a pele ----
const lateral = (x, z, fora = 0.25) => [x, larguraLateral(x, z) + fora, z];
function linhaLateral(xa, xb, z, passos = 14) {
  return tracado(Array.from({ length: passos + 1 }, (_, i) => lateral(xa + ((xb - xa) * i) / passos, z)));
}
const janelaLateral = (lista) => {
  const pontos = [];
  lista.forEach(([x, z], i) => {
    const [px, pz] = lista[(i + 1) % lista.length];
    for (let t = 0; t < 6; t++) {
      const xx = x + ((px - x) * t) / 6;
      const zz = z + ((pz - z) * t) / 6;
      pontos.push(lateral(xx, Math.min(zz, zTopo(xx) - 8), 0.3));
    }
  });
  decal(pontos, "vidro", 1);
  return pontos;
};

function vidros() {
  janelaLateral([[84, 98], [4, 98], [0, 134], [40, 134]]);
  janelaLateral([[-2, 98], [-84, 98], [-80, 133], [-2, 134]]);
  janelaLateral([[-90, 98], [-170, 101], [-148, 121], [-88, 131]]);
  decal([lateral(4, 98, 0.35), lateral(-2, 98, 0.35), lateral(-2, 136, 0.35), lateral(4, 136, 0.35)].map(([x, y, z]) => [x, y, Math.min(z, zTopo(x) - 8)]), "preto", 0.8);
  linha(tracado(Array.from({ length: 16 }, (_, i) => lateral(88 - (i * 266) / 15, 97.6, 0.45))), "hi", 1);

  const xa = 93;
  const xb = 42;
  const folga = 8;
  const meio = (x) => larguraLateral(x, zTopo(x)) - Math.min(9, (zTopo(x) - Z_SOLEIRA) / 4) * 0.9 - folga;
  const borda = [];
  for (let i = 0; i <= 6; i++) borda.push([xa, -meio(xa) + (2 * meio(xa) * i) / 6]);
  for (let i = 1; i <= 8; i++) {
    const x = xa + ((xb - xa) * i) / 8;
    borda.push([x, meio(x)]);
  }
  for (let i = 1; i <= 6; i++) borda.push([xb, meio(xb) - (2 * meio(xb) * i) / 6]);
  for (let i = 1; i < 8; i++) {
    const x = xb + ((xa - xb) * i) / 8;
    borda.push([x, -meio(x)]);
  }
  decal(borda.map(([x, y]) => [x, y, alturaDoTeto(x, y) + 0.3]), "vidro", 1);
  const sobre = (x, y) => [x, y, alturaDoTeto(x, y) + 0.4];
  reflexo([sobre(84, 12), sobre(84, 38), sobre(50, 22), sobre(50, -4)]);
  linha(tracado([sobre(90, -50), sobre(70, -20), sobre(58, -6)]), "mid", 1);
  linha(tracado([sobre(90, 8), sobre(72, 34), sobre(60, 52)]), "mid", 1);
  const na = (x, z) => lateral(x, Math.min(z, zTopo(x) - 8), 0.35);
  reflexo([na(78, 100), na(58, 100), na(18, 130), na(36, 130)], 0.1);
  reflexo([na(-8, 100), na(-26, 100), na(-66, 131), na(-48, 131)], 0.1);
}

function acabamentosLaterais() {
  for (const x of [98, 0, -88]) linha(tracado([lateral(x, Z_SOLEIRA + 6), lateral(x, 66), lateral(x, 90)]), "lo", 0.9);
  linha(linhaLateral(100, -140, 61), "faint", 1);
  linha(linhaLateral(80, -100, 34), "faint", 0.9);
  solido(k.slabOf({ x: -98, y: larguraLateral(0, 20) - 3, w: 178, d: 5, r: 2 }, Z_SOLEIRA, 8, P, 3, 0), "preto", { crease: false });
  for (const [x, z] of [[16, 70], [-76, 70]]) {
    solido(k.slabOf({ x, y: larguraLateral(x, z) - 0.5, w: 14, d: 3, r: 1.4 }, z, 3, P, 3, 0), "liga", { crease: false });
  }
}

function retrovisor(lado) {
  const base = larguraLateral(90, 100);
  const y = lado > 0 ? base - 2 : -base - 20;
  solido(k.slabOf({ x: 90, y, w: 16, d: 22, r: 5.5 }, 91, 11, P, 5, 0.4), "corpo");
  if (lado > 0) solido(k.slabOf({ x: 94, y: base - 4, w: 8, d: 6, r: 1.5 }, 93, 4, P, 3, 0), "preto", { crease: false });
}

function cavaRoda(xc) {
  const lim = Math.asin((Z_SOLEIRA - Z_RODA) / 37);
  const pontos = Array.from({ length: 31 }, (_, i) => {
    const t = lim + ((Math.PI - 2 * lim) * i) / 30;
    const x = xc + 37 * Math.cos(t);
    const z = Math.max(Z_SOLEIRA, Z_RODA + 37 * Math.sin(t));
    return lateral(x, z, 0.2);
  });
  decal(pontos, "preto", 0.9);
}

function roda(xc, perto) {
  const F = G.frameOf([xc, 0, Z_RODA], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  const y0 = perto ? Y_RODA - L_PNEU / 2 : -Y_RODA - L_PNEU / 2;
  const y1 = y0 + L_PNEU;
  solido(G.disc(y0, y1, R_PNEU, F, P, { steps: 56 }), "pneu");
  if (!perto) return;
  linha(G.circleOf(F, y1, 27.5, P), "faint");
  linha(G.circleOf(F, y1, 24, P), "faint");
  solido(G.disc(y1 - 0.2, y1 + 0.6, 20.5, F, P, { steps: 48 }), "preto", { crease: false });
  solido(G.ringBand(y1 - 0.2, y1 + 1.2, 18.4, 21.2, F, P, { steps: 48 }), "liga", { crease: false });
  empilhar({ d: G.spokesOf(F, y1 + 0.8, 4, 18.6, 5, P, { phase: 0.3 }), s: "liga.s3", w: 3.6 });
  empilhar({ d: G.spokesOf(F, y1 + 0.9, 4, 18.6, 5, P, { phase: 0.3 }), s: "liga.top", w: 1.2 });
  solido(G.disc(y1, y1 + 2.2, 5.6, F, P, { steps: 28 }), "liga", { crease: false });
  linha(G.circleOf(F, y1 + 2.3, 3.2, P), "lo");
}

function frente() {
  const largura = grade[0].reduce((m, [, y]) => Math.max(m, y), 0);
  const f = (y, z) => [X_FRENTE + 0.2, Math.max(-largura + 1, Math.min(largura - 1, y)), z];
  for (const lado of [1, -1]) {
    const s = (y) => y * lado;
    decal([f(s(36), 60), f(s(58), 62), f(s(58), 74), f(s(41), 76)], "vidro", 1);
    for (const y0 of [42, 47.5, 53]) linha(segmento(f(s(y0), 64), f(s(y0 + 3.5), 73)), "lit", 1.5);
    linha(segmento(f(s(37), 62), f(s(57), 64)), "lit", 1.2);
    decal([f(s(44), 26), f(s(57), 26), f(s(57), 44), f(s(47), 44)], "preto", 0.9);
    for (const y0 of [48, 51.5, 55]) linha(segmento(f(s(y0), 29), f(s(y0 + 1.2), 41)), "mid", 0.9);
  }
  decal([f(-34, 54), f(-30, 68), f(30, 68), f(34, 54), f(28, 46), f(-28, 46)], "preto", 1);
  for (const z of [49.5, 53, 56.5, 60, 63.5]) linha(segmento(f(-28, z), f(28, z + 1)), "mid", 0.8);
  decal([f(-5, 66), f(5, 66), f(5, 57), f(0, 50.5), f(-5, 57)], "liga", 0.9);
  decal([f(-38, 28), f(-33, 42), f(33, 42), f(38, 28), f(33, 24), f(-33, 24)], "preto", 1);
  for (const y of [-27, -20, 20, 27]) linha(segmento(f(y, 25.5), f(y, 40.5)), "mid", 0.8);
  decal([f(-19, 30), f(19, 30), f(19, 40), f(-19, 40)], "placa", 1);
  linha(segmento(f(-17, 35), f(17, 35)), "lo", 0.7);
  solido(k.slabOf({ x: 196, y: -largura + 4, w: 12, d: 2 * (largura - 4), r: 6 }, Z_SOLEIRA, 7, P, 4, 0), "preto", { crease: false });
}

// Atrás para frente: rodas do outro lado, a sombra do chão, a carroceria e o que fica por cima dela.
for (const x of [EIXO_TRAS, EIXO_DIANTE]) roda(x, false);
solido(k.slabOf({ x: -190, y: -76, w: 380, d: 152, r: 20 }, 8, 9, P, 8, 0), "preto", { crease: false });
retrovisor(-1);
carroceria();
for (const y of [-30, 30]) linha(tracado(Array.from({ length: 9 }, (_, i) => { const x = 108 + (i * 82) / 8; return [x, y * (1 - 0.3 * (i / 8)), alturaDoTeto(x, y) + 0.3]; })), "lo", 0.9);
vidros();
solido(k.slabOf({ x: -112, y: -3, w: 16, d: 6, r: 2 }, alturaDoTeto(-104, 0) - 0.5, 4, P, 3, 0), "preto", { crease: false });
retrovisor(1);
acabamentosLaterais();
frente();
cavaRoda(EIXO_DIANTE);
cavaRoda(EIXO_TRAS);
for (const x of [EIXO_TRAS, EIXO_DIANTE]) roda(x, true);

const chao = [[X_TRAS, -MEIA_LARGURA], [X_FRENTE, -MEIA_LARGURA], [X_FRENTE, MEIA_LARGURA], [X_TRAS, MEIA_LARGURA]].map(([x, y]) => k.iso([x, y, 0], P));
const SOMBRA = {
  cx: arredondar(chao.reduce((s, [x]) => s + x, 0) / 4),
  cy: arredondar(chao.reduce((s, [, y]) => s + y, 0) / 4),
  rx: arredondar(((Math.max(...chao.map(([x]) => x)) - Math.min(...chao.map(([x]) => x))) / 2) * 0.86),
  ry: arredondar(((Math.max(...chao.map(([, y]) => y)) - Math.min(...chao.map(([, y]) => y))) / 2) * 0.62),
};

// Junta traços vizinhos de mesmo estilo para o app desenhar menos caminhos.
const unidos = [];
for (const e of elementos) {
  const anterior = unidos[unidos.length - 1];
  if (anterior && anterior.f === e.f && anterior.s === e.s && anterior.w === e.w && anterior.o === e.o) anterior.d += e.d;
  else unidos.push({ ...e });
}

const saida = join(AQUI, "..", "..", "src", "components", "carro", "carro-208-arte.ts");
mkdirSync(dirname(saida), { recursive: true });
const corpo = `// Gerado por tools/carro-208/build.mjs a partir do kit do anatomy. Não edite à mão.
export const ARTE_LARGURA = ${LARGURA};
export const ARTE_ALTURA = ${ALTURA};

export type ElementoArte = { d: string; f?: string; s?: string; w?: number; o?: number };

export const SOMBRA_ARTE = ${JSON.stringify(SOMBRA)};

export const PALETA_ARTE = ${JSON.stringify(PALETA)} as const;

export const ELEMENTOS_ARTE: ElementoArte[] = ${JSON.stringify(unidos)};
`;
writeFileSync(saida, corpo);

const previa = `<!doctype html><meta charset="utf-8"><body style="margin:0;display:flex;flex-wrap:wrap">
${["escuro", "claro"]
  .map((tema) => {
    const cores = PALETA[tema];
    const fundo = tema === "escuro" ? "#16161e" : "#ffffff";
    const caminhos = unidos
      .map((e) => `<path d="${e.d}" fill="${e.f ? cores[e.f] : "none"}" stroke="${e.s ? cores[e.s] : "none"}" stroke-width="${e.w ?? 0}" fill-opacity="${e.o ?? 1}" stroke-linejoin="round" stroke-linecap="round"/>`)
      .join("");
    const largura = Number(process.env.PREVIA_LARGURA ?? 720);
    return `<div style="background:${fundo};padding:24px"><svg viewBox="0 0 ${LARGURA} ${ALTURA}" width="${largura}" height="${(largura * ALTURA) / LARGURA}"><ellipse cx="${SOMBRA.cx}" cy="${SOMBRA.cy}" rx="${SOMBRA.rx}" ry="${SOMBRA.ry}" fill="#000" opacity="${tema === "escuro" ? 0.5 : 0.16}"/>${caminhos}</svg></div>`;
  })
  .join("")}`;
writeFileSync(join(AQUI, "previa.html"), previa);
console.log(`elementos: ${elementos.length} -> ${unidos.length} caminhos, ${(corpo.length / 1024).toFixed(0)} KB`);
