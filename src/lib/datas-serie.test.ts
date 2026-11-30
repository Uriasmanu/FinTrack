import { describe, it, expect } from "vitest";
import { adicionarMeses, adicionarDias, diasEntre } from "@/lib/datas-serie";

describe("adicionarMeses", () => {
  it("limita o dia ao último dia do mês de destino", () => {
    expect(adicionarMeses("2026-01-31", 1)).toBe("2026-02-28");
    expect(adicionarMeses("2028-01-31", 1)).toBe("2028-02-29");
    expect(adicionarMeses("2026-01-31", 2)).toBe("2026-03-31");
    expect(adicionarMeses("2026-01-31", 3)).toBe("2026-04-30");
  });
  it("mantém o dia 1º e vira o ano", () => {
    expect(adicionarMeses("2026-11-01", 1)).toBe("2026-12-01");
    expect(adicionarMeses("2026-12-15", 1)).toBe("2027-01-15");
    expect(adicionarMeses("2026-11-01", 14)).toBe("2028-01-01");
  });
  it("aceita meses negativos", () => {
    expect(adicionarMeses("2026-03-31", -1)).toBe("2026-02-28");
  });
});

describe("adicionarDias e diasEntre", () => {
  it("soma dias atravessando meses", () => {
    expect(adicionarDias("2026-01-10", 30)).toBe("2026-02-09");
    expect(adicionarDias("2026-12-30", 3)).toBe("2027-01-02");
  });
  it("diasEntre é negativo quando a data final é anterior", () => {
    expect(diasEntre("2026-11-01", "2026-11-06")).toBe(5);
    expect(diasEntre("2026-11-06", "2026-11-01")).toBe(-5);
  });
});
