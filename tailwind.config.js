/** @type {import('tailwindcss').Config} */
const cor = (nome) => `rgb(var(--${nome}) / <alpha-value>)`;

module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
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
      },
    },
  },
  plugins: [],
};
