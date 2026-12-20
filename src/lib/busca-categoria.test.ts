import { describe, expect, it } from "vitest";
import { filtrarCategoriasPorNome } from "@/lib/busca-categoria";
import type { Categoria } from "@/types";

const cat = (id: string, nome: string): Categoria => ({ id, nome, tipo: "ambos", cor: "#000", icone: "Circle" });
const lista = [cat("1", "Alimentação"), cat("2", "Saúde"), cat("3", "Investimentos")];

describe("filtrarCategoriasPorNome", () => {
  it("sem busca devolve todas", () => {
    expect(filtrarCategoriasPorNome(lista, "  ")).toEqual(lista);
  });
  it("ignora acento e maiúscula", () => {
    expect(filtrarCategoriasPorNome(lista, "alimentacao").map((c) => c.id)).toEqual(["1"]);
    expect(filtrarCategoriasPorNome(lista, "SAUDE").map((c) => c.id)).toEqual(["2"]);
  });
  it("casa por trecho do nome", () => {
    expect(filtrarCategoriasPorNome(lista, "vest").map((c) => c.id)).toEqual(["3"]);
  });
});
