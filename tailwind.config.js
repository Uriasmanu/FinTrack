/** @type {import('tailwindcss').Config} */
const cor = (nome) => `rgb(var(--${nome}) / <alpha-value>)`;

module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontSize: {
        "stat-num": "1.1875rem",
        "stat-rotulo": "0.59375rem",
        "stat-rotulo-sm": "0.5625rem",
        "treino-nome": "1.0625rem",
        "treino-seta": "0.9375rem",
        "novo-treino": "0.90625rem",
      },
      borderRadius: {
        "card-treino": "1.25rem",
        "icone-treino": "0.875rem",
        "barra-freq": "0.1875rem",
      },
      borderWidth: { tracejado: "0.09375rem" },
      spacing: { 1.25: "0.3125rem", 1.75: "0.4375rem", 3.25: "0.8125rem" },
      colors: {
        fundo: cor("fundo"),
        superficie: cor("superficie"),
        elevada: cor("elevada"),
        borda: cor("borda"),
        texto: cor("texto"),
        suave: cor("suave"),
        marca: cor("marca"),
        "marca-sobre": cor("marca-sobre"),
        "marca-clara": cor("marca-clara"),
        receita: cor("receita"),
        despesa: cor("despesa"),
        alerta: cor("alerta"),
        azul: cor("azul"),
        naval: cor("naval"),
        "naval-fundo": cor("naval-fundo"),
      },
    },
  },
  plugins: [],
};
