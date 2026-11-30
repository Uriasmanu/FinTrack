// Mesmos tons neutros do kit (tema escuro e claro), com um pouco mais de contraste entre as faces.
export const NIVEIS = 5;
export const LIMITES_LUZ = [0, 0.2, 0.42, 0.62];

const material = (s0, s1, s2, s3, top, borda) => ({ base: s2, s0, s1, s2, s3, top, borda });

const ESCURO = {
  corpo: material("#151515", "#1e1e1e", "#292929", "#373737", "#4a4a4a", "#e2e2e2"),
  vidro: material("#070707", "#0b0b0b", "#101010", "#171717", "#222222", "#e2e2e2"),
  preto: material("#050505", "#080808", "#0b0b0b", "#101010", "#191919", "#8a8a8a"),
  pneu: material("#0b0b0b", "#101010", "#151515", "#1b1b1b", "#242424", "#c4c4c4"),
  liga: material("#4a4a4a", "#5e5e5e", "#747474", "#8c8c8c", "#b0b0b0", "#e2e2e2"),
  farol: material("#bdbdbd", "#cfcfcf", "#e0e0e0", "#f0f0f0", "#ffffff", "#e2e2e2"),
  placa: material("#a8a8a8", "#bbbbbb", "#cccccc", "#dddddd", "#eeeeee", "#e2e2e2"),
  linha: { hi: "#e2e2e2", mid: "#8a8a8a", lo: "#5a5a5a", faint: "#3c3c3c", lit: "#ffffff" },
};

const CLARO = {
  corpo: material("#c4c4c1", "#d3d3d0", "#e1e1de", "#eeeeeb", "#ffffff", "#1e1e22"),
  vidro: material("#a4a4a6", "#b0b0b2", "#bdbdbf", "#cbcbcd", "#dcdcde", "#1e1e22"),
  preto: material("#2a2a2d", "#313134", "#38383c", "#424246", "#54545a", "#3c3c40"),
  pneu: material("#38383c", "#404044", "#48484d", "#525257", "#68686e", "#1e1e22"),
  liga: material("#b8b8b8", "#c8c8c8", "#d8d8d8", "#e8e8e8", "#ffffff", "#1e1e22"),
  farol: material("#e8e8e8", "#f0f0f0", "#f6f6f6", "#fbfbfb", "#ffffff", "#1e1e22"),
  placa: material("#f0f0f0", "#f5f5f5", "#fafafa", "#fdfdfd", "#ffffff", "#1e1e22"),
  linha: { hi: "#1e1e22", mid: "#6a6a70", lo: "#9a9aa0", faint: "#c4c4c8", lit: "#000000" },
};

// Cada tom do corpo é um nível; a luz do kit (produto escalar com a normal) escolhe o nível.
const comNiveis = (tema) => ({
  ...tema,
  corpo: { ...tema.corpo, l0: tema.corpo.s0, l1: tema.corpo.s1, l2: tema.corpo.s2, l3: tema.corpo.s3, l4: tema.corpo.top },
});

function achatar(tema) {
  const saida = {};
  for (const [nome, valores] of Object.entries(comNiveis(tema))) {
    for (const [chave, cor] of Object.entries(valores)) saida[`${nome}.${chave}`] = cor;
  }
  return saida;
}

export const nivelDaLuz = (s) => LIMITES_LUZ.filter((limite) => s >= limite).length;

export const PALETA = { escuro: achatar(ESCURO), claro: achatar(CLARO) };
