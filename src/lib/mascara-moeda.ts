/** Os dígitos entram pelos centavos, como em app de banco: "1" vira "0,01". */
export function mascararMoeda(texto: string): string {
  const centavos = Number(texto.replace(/\D/g, "").slice(0, 13));
  if (!centavos) return "";
  const [inteiros, decimais] = (centavos / 100).toFixed(2).split(".");
  return `${inteiros.replace(/\B(?=(\d{3})+$)/g, ".")},${decimais}`;
}
