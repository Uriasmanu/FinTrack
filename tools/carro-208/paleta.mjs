export const NIVEIS = 20;
const S_MIN = -0.15;
const S_MAX = 1;

const material = (base, s0, s1, s2, s3, top, borda) => ({ base, s0, s1, s2, s3, top, borda });

const ESCURO = {
  corpo: material("#2c3347", "#1b2132", "#262d40", "#333c56", "#44507a", "#6674a3", "#0b0f1c"),
  vidro: material("#0f1624", "#0b111c", "#0f1624", "#141c2d", "#1a2438", "#2a3858", "#070b14"),
  preto: material("#07090e", "#05070b", "#080b11", "#0b0e16", "#10141e", "#1a1f2c", "#000000"),
  pneu: material("#11131a", "#0b0d12", "#0f1118", "#14171f", "#1a1d27", "#232733", "#04050a"),
  liga: material("#8d97b3", "#636c86", "#737d98", "#8d97b3", "#a8b1c9", "#c9d0e2", "#2a3042"),
  farol: material("#e8e4d3", "#b9b5a4", "#cdc9b8", "#e0dccb", "#efebda", "#fffdf2", "#4a4838"),
  placa: material("#dfe3ee", "#b8bdcc", "#c8cdda", "#d6dae6", "#e4e7f0", "#f2f4fa", "#4a5170"),
  linha: { hi: "#c9d0e2", mid: "#6e7a9c", lo: "#43506f", faint: "#2f3855", lit: "#ffffff" },
};

const CLARO = {
  corpo: material("#a9b3d4", "#7480ab", "#8a96bf", "#a4aed1", "#bcc5e0", "#e3e8f5", "#323b63"),
  vidro: material("#6b7a9c", "#4f5d7c", "#5c6a8a", "#6e7da0", "#8595b8", "#a5b4d2", "#252d49"),
  preto: material("#2a2f3d", "#1b1f2a", "#222733", "#2c3240", "#373e50", "#4a5268", "#10131b"),
  pneu: material("#353a47", "#262a35", "#2e333f", "#3a404e", "#464c5c", "#5a6173", "#12141c"),
  liga: material("#aeb6cc", "#7d87a4", "#8f99b4", "#aeb6cc", "#c6cde0", "#e6eaf5", "#394160"),
  farol: material("#f4f1e6", "#cfcbbb", "#e0dccd", "#f0ecdf", "#f9f6ec", "#ffffff", "#5b5944"),
  placa: material("#eceff7", "#c4c9d8", "#d3d8e5", "#e1e5f0", "#eef0f7", "#ffffff", "#4a5170"),
  linha: { hi: "#232a44", mid: "#5f6b92", lo: "#8792b2", faint: "#aab3cf", lit: "#ffffff" },
};

const emRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const emHex = (rgb) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
const misturar = (a, b, t) => emHex(emRgb(a).map((c, i) => c + (emRgb(b)[i] - c) * t));

// Posição de cada tom da escala do kit na iluminação (produto escalar da normal com a luz).
const PARADAS = [-0.1, 0.1, 0.31, 0.52, 0.75];

function degrade(material) {
  const cores = [material.s0, material.s1, material.s2, material.s3, material.top];
  const niveis = {};
  for (let i = 0; i < NIVEIS; i++) {
    const s = S_MIN + ((S_MAX - S_MIN) * i) / (NIVEIS - 1);
    let cor = cores[0];
    if (s >= PARADAS[PARADAS.length - 1]) cor = cores[cores.length - 1];
    else if (s > PARADAS[0]) {
      const j = PARADAS.findIndex((p, n) => s >= p && s < PARADAS[n + 1]);
      cor = misturar(cores[j], cores[j + 1], (s - PARADAS[j]) / (PARADAS[j + 1] - PARADAS[j]));
    }
    niveis[`l${i}`] = cor;
  }
  return niveis;
}

function achatar(tema) {
  const saida = {};
  const todos = { ...tema, corpo: { ...tema.corpo, ...degrade(tema.corpo) } };
  for (const [nome, valores] of Object.entries(todos)) {
    for (const [chave, cor] of Object.entries(valores)) saida[`${nome}.${chave}`] = cor;
  }
  return saida;
}

export const nivelDaLuz = (s) => Math.max(0, Math.min(NIVEIS - 1, Math.round(((s - S_MIN) / (S_MAX - S_MIN)) * (NIVEIS - 1))));

export const PALETA = { escuro: achatar(ESCURO), claro: achatar(CLARO) };
