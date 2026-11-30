import { describe, it, expect } from "vitest";
import { ROTULO_TIPO_CONTA, rotuloConta } from "@/lib/rotulos";

describe("rótulos de conta", () => {
  it("nomeia cada tipo de conta", () => {
    expect(ROTULO_TIPO_CONTA).toEqual({
      corrente: "Corrente",
      poupanca: "Poupança",
      investimento: "Investimento",
      ticket: "Ticket (Mercado)",
    });
  });
  it("monta banco com o tipo entre parênteses", () => {
    expect(rotuloConta({ banco: "Itaú", tipo: "corrente" })).toBe("Itaú (Corrente)");
    expect(rotuloConta({ banco: "VR", tipo: "ticket" })).toBe("VR (Ticket (Mercado))");
  });
});
