import { describe, it, expect } from "vitest";
import { hojeISO } from "@/lib/datas";

describe("hojeISO", () => {
  it("formata a data local como YYYY-MM-DD com zeros à esquerda", () => {
    expect(hojeISO(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
  it("usa o dia local, não o UTC, perto da meia-noite", () => {
    expect(hojeISO(new Date(2026, 10, 30, 23, 30))).toBe("2026-11-30");
  });
});
