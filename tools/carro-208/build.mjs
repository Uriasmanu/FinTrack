import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PALETA } from "./paleta.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const QUADROS = Number(process.env.QUADROS ?? 36);
const AZIMUTE_INICIAL = 290;
const PASTA = join(AQUI, "..", "..", "src", "components", "carro");
const PASTA_QUADROS = join(PASTA, "quadros");

const nome = (i) => `q${String(i).padStart(2, "0")}`;

const numero = (n) => String(n).replace(/^(-?)0\./, "$1.");
const juntar = (saida, texto) => (/[\d.]$/.test(saida) && !texto.startsWith("-") ? `${saida} ${texto}` : saida + texto);

// Reescreve M/L/Z/a absolutos como M inicial + deslocamentos curtos: o mesmo desenho em menos da metade dos bytes.
function compactar(d) {
  const tokens = d.match(/[MLZa]|-?\d*\.?\d+/g) ?? [];
  let saida = "";
  let cmd = "";
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let relativo = false;
  for (let i = 0; i < tokens.length; ) {
    const t = tokens[i];
    if (/[MLZa]/.test(t)) {
      i++;
      if (t === "Z") {
        saida += "z";
        cx = sx;
        cy = sy;
        cmd = "";
        relativo = false;
      } else {
        cmd = t;
        if (t === "M") relativo = false;
      }
      continue;
    }
    if (cmd === "a") {
      const a = tokens.slice(i, i + 7);
      saida += "a";
      for (const v of a) saida = juntar(saida, v);
      cx += Number(a[5]);
      cy += Number(a[6]);
      i += 7;
      continue;
    }
    const x = Number(tokens[i]);
    const y = Number(tokens[i + 1]);
    i += 2;
    if (cmd === "M" && !relativo) {
      saida += "M";
      saida = juntar(saida, numero(x));
      saida = juntar(saida, numero(y));
      sx = x;
      sy = y;
      relativo = true;
      saida += "l";
    } else {
      saida = juntar(saida, numero(Math.round((x - cx) * 10) / 10));
      saida = juntar(saida, numero(Math.round((y - cy) * 10) / 10));
    }
    cx = x;
    cy = y;
  }
  return saida.replace(/l(?=[Mz]|$)/g, "");
}

const quadros = [];
for (let i = 0; i < QUADROS; i++) {
  const az = (AZIMUTE_INICIAL + (360 * i) / QUADROS) % 360;
  const m = await import(`./quadro.mjs?az=${az}`);
  quadros.push({ elementos: m.ELEMENTOS.map((e) => ({ ...e, d: compactar(e.d) })), sombra: m.SOMBRA, largura: m.LARGURA, altura: m.ALTURA });
}
const { largura, altura } = quadros[0];

mkdirSync(PASTA_QUADROS, { recursive: true });
for (const arquivo of readdirSync(PASTA_QUADROS)) rmSync(join(PASTA_QUADROS, arquivo));
quadros.forEach((q, i) => {
  const texto = `// Gerado por tools/carro-208/build.mjs. Não edite à mão.
import type { QuadroArte } from "@/components/carro/carro-208-arte";

export const QUADRO: QuadroArte = ${JSON.stringify({ sombra: q.sombra, elementos: q.elementos })};
`;
  writeFileSync(join(PASTA_QUADROS, `${nome(i)}.ts`), texto);
});

const carregadores = quadros.map((_, i) => `  () => require("./quadros/${nome(i)}").QUADRO as QuadroArte,`).join("\n");
writeFileSync(
  join(PASTA, "carro-208-arte.ts"),
  `// Gerado por tools/carro-208/build.mjs a partir do kit do anatomy. Não edite à mão.
export const ARTE_LARGURA = ${largura};
export const ARTE_ALTURA = ${altura};
export const ARTE_QUADROS = ${QUADROS};

export type ElementoArte = { d: string; f?: string; s?: string; w?: number; o?: number };
export type QuadroArte = { sombra: { cx: number; cy: number; rx: number; ry: number }; elementos: ElementoArte[] };

export const PALETA_ARTE = ${JSON.stringify(PALETA)} as const;

// Cada quadro só é lido quando o carro gira até ele.
export const CARREGAR_QUADRO: (() => QuadroArte)[] = [
${carregadores}
];
`,
);

const tamanho = quadros.reduce((soma, q) => soma + JSON.stringify(q.elementos).length, 0);
const dados = quadros.map((q) => ({ s: q.sombra, e: q.elementos }));
const previa = `<!doctype html><meta charset="utf-8"><title>Carro 208</title>
<body style="margin:0;font-family:system-ui;background:#16161e;color:#ccc">
<div style="display:flex;flex-wrap:wrap">
<div id="e" style="background:#16161e;padding:12px"></div><div id="c" style="background:#fff;padding:12px"></div></div>
<p style="padding:12px"><input id="r" type="range" min="0" max="${QUADROS - 1}" value="0" style="width:560px"> <span id="n"></span>
<label><input id="a" type="checkbox"> girar sozinho</label> — arraste sobre o carro ou use o controle</p>
<script>
const L=${largura},A=${altura},Q=${QUADROS},DADOS=${JSON.stringify(dados)},PAL=${JSON.stringify(PALETA)};
function desenhar(alvo,tema,i){const q=DADOS[i],c=PAL[tema];
alvo.innerHTML='<svg viewBox="0 0 '+L+' '+A+'" width="620" height="'+(620*A/L)+'"><ellipse cx="'+q.s.cx+'" cy="'+q.s.cy+'" rx="'+q.s.rx+'" ry="'+q.s.ry+'" fill="#000" opacity="'+(tema==="escuro"?.5:.16)+'"/>'+q.e.map(e=>'<path d="'+e.d+'" fill="'+(e.f?c[e.f]:'none')+'" stroke="'+(e.s?c[e.s]:'none')+'" stroke-width="'+(e.w||0)+'" fill-opacity="'+(e.o??1)+'" stroke-linejoin="round" stroke-linecap="round"/>').join('')+'</svg>';}
let i=0;const r=document.getElementById('r'),n=document.getElementById('n');
function ir(v){i=((v%Q)+Q)%Q;r.value=i;n.textContent=((${AZIMUTE_INICIAL}+i*360/Q)%360).toFixed(0)+'°';desenhar(document.getElementById('e'),'escuro',i);desenhar(document.getElementById('c'),'claro',i);}
r.oninput=()=>ir(+r.value);ir(0);
setInterval(()=>{if(document.getElementById('a').checked)ir(i+1)},120);
let x0=null;document.body.onpointerdown=e=>{x0=e.clientX};document.body.onpointerup=()=>{x0=null};
document.body.onpointermove=e=>{if(x0!==null&&Math.abs(e.clientX-x0)>14){ir(i+(e.clientX>x0?1:-1));x0=e.clientX}};
</script>`;
writeFileSync(join(AQUI, "previa.html"), previa);

const folha = `<!doctype html><meta charset="utf-8"><body style="margin:0;display:flex;flex-wrap:wrap;background:#fff">${quadros
  .map((q, i) => {
    const c = PALETA.claro;
    const caminhos = q.elementos.map((e) => `<path d="${e.d}" fill="${e.f ? c[e.f] : "none"}" stroke="${e.s ? c[e.s] : "none"}" stroke-width="${e.w ?? 0}" fill-opacity="${e.o ?? 1}" stroke-linejoin="round" stroke-linecap="round"/>`).join("");
    return `<div style="width:${Number(process.env.FOLHA_LARGURA ?? 400)}px"><svg viewBox="0 0 ${largura} ${altura}" width="100%"><ellipse cx="${q.sombra.cx}" cy="${q.sombra.cy}" rx="${q.sombra.rx}" ry="${q.sombra.ry}" fill="#000" opacity=".12"/>${caminhos}<text x="8" y="22" font-size="18" fill="#999">${((AZIMUTE_INICIAL + (360 * i) / QUADROS) % 360).toFixed(0)}°</text></svg></div>`;
  })
  .join("")}`;
writeFileSync(join(AQUI, "folha.html"), folha);
console.log(`${QUADROS} quadros, ${(tamanho / QUADROS / 1024).toFixed(0)} KB por quadro, ${(tamanho / 1024 / 1024).toFixed(1)} MB no total`);
