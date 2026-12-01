import { describe, it, expect } from "vitest";
import {
  DEPARTAMENTOS_MERCADO,
  departamentoPorTexto,
  departamentoValido,
  rotuloDepartamento,
} from "@/lib/departamentos-mercado";

describe("DEPARTAMENTOS_MERCADO", () => {
  it("tem os 12 departamentos com ids únicos", () => {
    expect(DEPARTAMENTOS_MERCADO).toHaveLength(12);
    expect(new Set(DEPARTAMENTOS_MERCADO.map((d) => d.id)).size).toBe(12);
    expect(DEPARTAMENTOS_MERCADO.map((d) => d.rotulo)).toContain("Doces e Besteiras");
  });
});

describe("departamentoValido", () => {
  it("aceita só ids da lista", () => {
    expect(departamentoValido("limpeza")).toBe(true);
    expect(departamentoValido("xyz")).toBe(false);
    expect(departamentoValido(5)).toBe(false);
    expect(departamentoValido(undefined)).toBe(false);
  });
});

describe("departamentoPorTexto", () => {
  it("reconhece id ou rótulo, sem diferenciar caixa e acento", () => {
    expect(departamentoPorTexto("Limpeza")).toBe("limpeza");
    expect(departamentoPorTexto("doces e besteiras")).toBe("doces-besteiras");
    expect(departamentoPorTexto("HORTIFRUTI")).toBe("hortifruti");
    expect(departamentoPorTexto("frios-laticinios")).toBe("frios-laticinios");
  });
  it("devolve undefined para o que não existe", () => {
    expect(departamentoPorTexto("inexistente")).toBeUndefined();
    expect(departamentoPorTexto("")).toBeUndefined();
    expect(departamentoPorTexto(null)).toBeUndefined();
    expect(departamentoPorTexto(3)).toBeUndefined();
  });
});

describe("rotuloDepartamento", () => {
  it("usa Sem categoria quando não há departamento", () => {
    expect(rotuloDepartamento("limpeza")).toBe("Limpeza");
    expect(rotuloDepartamento(undefined)).toBe("Sem categoria");
    expect(rotuloDepartamento("xyz")).toBe("Sem categoria");
  });
});
