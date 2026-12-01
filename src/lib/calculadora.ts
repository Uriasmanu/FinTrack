type Token = number | "+" | "-" | "×" | "÷";

function tokenizar(texto: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  while (i < texto.length) {
    const c = texto[i];
    if (/[0-9.,]/.test(c)) {
      let j = i;
      while (j < texto.length && /[0-9.,]/.test(texto[j])) j++;
      const numero = Number(texto.slice(i, j).replace(",", "."));
      if (!Number.isFinite(numero)) return null;
      tokens.push(numero);
      i = j;
    } else if (c === "+" || c === "-" || c === "×" || c === "÷") {
      tokens.push(c);
      i++;
    } else if (c === "*" || c === "/") {
      tokens.push(c === "*" ? "×" : "÷");
      i++;
    } else {
      return null;
    }
  }
  return tokens;
}

/** Avalia + − × ÷ com precedência, vírgula ou ponto decimal; arredonda em centavos. Null se inválida. */
export function avaliarExpressao(texto: string): number | null {
  const tokens = tokenizar(texto.replace(/\s+/g, ""));
  if (!tokens || tokens.length === 0) return null;
  let pos = 0;

  function fator(): number | null {
    let sinal = 1;
    if (tokens![pos] === "-") {
      sinal = -1;
      pos++;
    }
    const t = tokens![pos];
    if (typeof t !== "number") return null;
    pos++;
    return sinal * t;
  }

  function termo(): number | null {
    let acc = fator();
    while (acc !== null && (tokens![pos] === "×" || tokens![pos] === "÷")) {
      const op = tokens![pos++];
      const direito = fator();
      if (direito === null || (op === "÷" && direito === 0)) return null;
      acc = op === "×" ? acc * direito : acc / direito;
    }
    return acc;
  }

  let total = termo();
  while (total !== null && (tokens[pos] === "+" || tokens[pos] === "-")) {
    const op = tokens[pos++];
    const direito = termo();
    if (direito === null) return null;
    total = op === "+" ? total + direito : total - direito;
  }
  if (total === null || pos !== tokens.length) return null;
  const arredondado = Math.round(total * 100) / 100;
  return arredondado === 0 ? 0 : arredondado;
}
