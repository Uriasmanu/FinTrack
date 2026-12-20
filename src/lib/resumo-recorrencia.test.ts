import { describe, expect, it } from "vitest";
import { resumoRecorrencia } from "@/lib/resumo-recorrencia";

const base = { data: "2026-12-20", parcelaAtual: 1, totalParcelas: 1, intervaloDias: null };

describe("resumoRecorrencia", () => {
  it("única não tem resumo", () => {
    expect(resumoRecorrencia({ ...base, tipoRecorrencia: "unica" })).toBeNull();
  });
  it("mensal cita o dia do mês", () => {
    expect(resumoRecorrencia({ ...base, tipoRecorrencia: "recorrente" })).toBe("Repete todo mês, sempre no dia 20");
  });
  it("parcelada conta as parcelas restantes e a data final", () => {
    expect(resumoRecorrencia({ ...base, tipoRecorrencia: "parcelado", totalParcelas: 12 })).toBe(
      "Repete 12 vez(es), uma por mês, sempre no dia 20. Termina em 20/11/2027"
    );
    expect(resumoRecorrencia({ ...base, tipoRecorrencia: "parcelado", parcelaAtual: 3, totalParcelas: 5 })).toContain("3 vez(es)");
  });
  it("parcelada com números inválidos não tem resumo", () => {
    expect(resumoRecorrencia({ ...base, tipoRecorrencia: "parcelado", parcelaAtual: 4, totalParcelas: 2 })).toBeNull();
  });
  it("personalizada exige intervalo válido", () => {
    expect(resumoRecorrencia({ ...base, tipoRecorrencia: "recorrente_personalizado", intervaloDias: 25 })).toBe("Repete a cada 25 dia(s)");
    expect(resumoRecorrencia({ ...base, tipoRecorrencia: "recorrente_personalizado" })).toBeNull();
  });
});
