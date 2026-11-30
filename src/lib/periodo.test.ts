import { describe, it, expect } from "vitest";
import {
  navegarMes, mesAnterior, periodoDe, nomeDoMes, diasNoMes, primeiroDia, ultimoDia, doMes,
} from "@/lib/periodo";

describe("periodo", () => {
  it("navegarMes vira o ano nas duas direções", () => {
    expect(navegarMes({ mes: 11, ano: 2026 }, 1)).toEqual({ mes: 0, ano: 2027 });
    expect(navegarMes({ mes: 0, ano: 2026 }, -1)).toEqual({ mes: 11, ano: 2025 });
    expect(navegarMes({ mes: 5, ano: 2026 }, 1)).toEqual({ mes: 6, ano: 2026 });
  });
  it("mesAnterior vira o ano em janeiro", () => {
    expect(mesAnterior({ mes: 0, ano: 2026 })).toEqual({ mes: 11, ano: 2025 });
    expect(mesAnterior({ mes: 4, ano: 2026 })).toEqual({ mes: 3, ano: 2026 });
  });
  it("nomeDoMes usa nomes com acento", () => {
    expect(nomeDoMes(2)).toBe("Março");
    expect(nomeDoMes(0)).toBe("Janeiro");
  });
  it("diasNoMes considera ano bissexto", () => {
    expect(diasNoMes({ mes: 1, ano: 2028 })).toBe(29);
    expect(diasNoMes({ mes: 1, ano: 2026 })).toBe(28);
    expect(diasNoMes({ mes: 10, ano: 2026 })).toBe(30);
  });
  it("primeiroDia e ultimoDia formatam YYYY-MM-DD", () => {
    expect(primeiroDia({ mes: 10, ano: 2026 })).toBe("2026-11-01");
    expect(ultimoDia({ mes: 10, ano: 2026 })).toBe("2026-11-30");
    expect(ultimoDia({ mes: 1, ano: 2028 })).toBe("2028-02-29");
  });
  it("doMes compara por texto, sem fuso", () => {
    expect(doMes("2026-11-01", { mes: 10, ano: 2026 })).toBe(true);
    expect(doMes("2026-10-31", { mes: 10, ano: 2026 })).toBe(false);
  });
  it("periodoDe extrai mês e ano do texto da data", () => {
    expect(periodoDe("2026-11-29")).toEqual({ mes: 10, ano: 2026 });
    expect(periodoDe("2027-01-01")).toEqual({ mes: 0, ano: 2027 });
  });
});
