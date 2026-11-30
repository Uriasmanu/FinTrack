import { describe, it, expect } from "vitest";
import { criarFilaSerial } from "@/lib/fila";

describe("criarFilaSerial", () => {
  it("a segunda tarefa só começa depois que a primeira termina", async () => {
    const fila = criarFilaSerial();
    const eventos: string[] = [];
    let liberar!: () => void;
    const trava = new Promise<void>((r) => (liberar = r));

    const a = fila(async () => {
      eventos.push("a-inicio");
      await trava;
      eventos.push("a-fim");
    });
    const b = fila(async () => {
      eventos.push("b-inicio");
      eventos.push("b-fim");
    });

    await Promise.resolve();
    await Promise.resolve();
    expect(eventos).toEqual(["a-inicio"]);
    liberar();
    await Promise.all([a, b]);
    expect(eventos).toEqual(["a-inicio", "a-fim", "b-inicio", "b-fim"]);
  });
  it("uma tarefa que falha não trava a seguinte", async () => {
    const fila = criarFilaSerial();
    const falha = fila(async () => {
      throw new Error("falhou");
    });
    const seguinte = fila(async () => "ok");
    await expect(falha).rejects.toThrow("falhou");
    await expect(seguinte).resolves.toBe("ok");
  });
});
