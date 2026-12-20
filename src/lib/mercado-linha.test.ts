import { describe, it, expect } from "vitest";
import { resumirLinha } from "@/lib/mercado-linha";
import { linhaRascunhoVazia, type LinhaRascunho } from "@/lib/mercado-rascunho";

function linha(parcial: Partial<LinhaRascunho>): LinhaRascunho {
  return { ...linhaRascunhoVazia(), nome: "Tapioca", ...parcial };
}

describe("mercado-linha", () => {
  it("por embalagem: subtotal é quantidade x preço e preço por kg usa o tamanho", () => {
    const r = resumirLinha(
      linha({
        embalagemValor: "500",
        unidade: "g",
        quantidade: "5",
        preco: "5,99",
      }),
      [],
      [],
      "presencial",
    );
    expect(r.subtotal).toBeCloseTo(29.95, 2);
    expect(r.precoBase).toBeCloseTo(11.98, 2);
    expect(r.unidadeBase).toBe("kg");
  });
  it("por peso: deduz o total a partir de peso e preço por kg", () => {
    const r = resumirLinha(
      linha({
        porPeso: true,
        unidade: "kg",
        embalagemValor: "1,15",
        precoPorBase: "9,95",
        preco: "",
      }),
      [],
      [],
      "presencial",
    );
    expect(r.porPeso).toBe(true);
    expect(r.subtotal).toBeCloseTo(11.44, 2);
  });
  it("sem preço não há subtotal nem preço por kg", () => {
    const r = resumirLinha(
      linha({ embalagemValor: "1", unidade: "kg" }),
      [],
      [],
      "presencial",
    );
    expect(r.subtotal).toBeNull();
    expect(r.precoBase).toBeNull();
  });
});
