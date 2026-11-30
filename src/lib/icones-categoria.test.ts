import { describe, expect, it } from "vitest";
import categorias from "@/data/categorias-default.json";
import { iconeCategoria } from "@/lib/icones-categoria";

describe("iconeCategoria", () => {
  it("mapeia todo ícone das categorias padrão para um glifo próprio", () => {
    for (const c of categorias) {
      expect(iconeCategoria(c.icone), c.nome).not.toBe(iconeCategoria("inexistente"));
    }
  });

  it("usa o ícone padrão para nome desconhecido ou ausente", () => {
    expect(iconeCategoria("inexistente")).toBe("pricetag-outline");
    expect(iconeCategoria(undefined)).toBe("pricetag-outline");
  });
});
