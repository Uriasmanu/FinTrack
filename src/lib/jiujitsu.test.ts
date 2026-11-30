import { describe, it, expect } from "vitest";
import {
  confiancaValida,
  eixosDoTipo,
  eixosGeral,
  incluirTecnica,
  mediaPorTipo,
  nomeDuplicado,
  removerTecnica,
  ROTULOS_TIPO_TECNICA,
  somarLinha,
  substituirTecnica,
  TIPOS_TECNICA,
  tecnicasDoTipo,
  totaisDaFinalizacao,
  trocaApagaListas,
  usosDaFinalizacao,
} from "@/lib/jiujitsu";
import type { Tecnica, TipoTecnica } from "@/types";

function tec(id: string, nome: string, tipo: TipoTecnica, confianca = 5, extras: Partial<Tecnica> = {}): Tecnica {
  return { id, nome, tipo, confianca, ...extras };
}

const tri = tec("tri", "Triângulo", "finalizacao");
const kim = tec("kim", "Kimura", "finalizacao");
const gf = tec("gf", "Guarda fechada", "guarda", 7, {
  finalizacoesSofridas: [{ finalizacaoId: "tri", vezes: 2 }],
  finalizacoesAplicadas: [
    { finalizacaoId: "tri", vezes: 1 },
    { finalizacaoId: "kim", vezes: 4 },
  ],
});
const pa = tec("pa", "Passagem de joelho", "passagem", 5, { finalizacoesAplicadas: [{ finalizacaoId: "tri", vezes: 1 }] });
const a1 = tec("a1", "Armlock", "guarda");
const a2 = tec("a2", "Armlock", "finalizacao");
const T = [tri, kim, gf, pa, a1, a2];

describe("constantes", () => {
  it("tipos na ordem dos chips e rótulos com acento", () => {
    expect(TIPOS_TECNICA).toEqual(["guarda", "passagem", "contencao", "raspagem", "finalizacao"]);
    expect(ROTULOS_TIPO_TECNICA.contencao).toBe("Contenção");
  });
});

describe("confiancaValida", () => {
  it("aceita inteiros de 0 a 10", () => {
    for (const v of [0, 5, 10]) expect(confiancaValida(v)).toBe(true);
  });
  it("recusa o resto", () => {
    for (const v of [-1, 11, 7.5, "7", NaN, null]) expect(confiancaValida(v)).toBe(false);
  });
});

describe("nomeDuplicado", () => {
  it("ignora caixa e acento dentro do Tipo", () => {
    expect(nomeDuplicado(T, "finalizacao", "triangulo")).toBe(true);
    expect(nomeDuplicado(T, "guarda", "  TRIÂNGULO ")).toBe(false);
    expect(nomeDuplicado(T, "finalizacao", "Triângulo", "tri")).toBe(false);
    expect(nomeDuplicado(T, "guarda", "armlock")).toBe(true);
  });
});

describe("tecnicasDoTipo", () => {
  it("ordena alfabeticamente ignorando acento", () => {
    const l = [tec("1", "Zebra", "guarda"), tec("2", "Árvore", "guarda"), tec("3", "berimbolo", "guarda")];
    expect(tecnicasDoTipo(l, "guarda").map((t) => t.nome)).toEqual(["Árvore", "berimbolo", "Zebra"]);
  });
});

describe("somarLinha", () => {
  it("cria, soma e remove ao chegar a zero", () => {
    expect(somarLinha(undefined, "tri", 1)).toEqual([{ finalizacaoId: "tri", vezes: 1 }]);
    expect(somarLinha([{ finalizacaoId: "tri", vezes: 2 }], "tri", 1)).toEqual([{ finalizacaoId: "tri", vezes: 3 }]);
    expect(somarLinha([{ finalizacaoId: "tri", vezes: 1 }], "tri", -1)).toEqual([]);
    expect(
      somarLinha(
        [
          { finalizacaoId: "tri", vezes: 1 },
          { finalizacaoId: "kim", vezes: 2 },
        ],
        "tri",
        -1
      )
    ).toEqual([{ finalizacaoId: "kim", vezes: 2 }]);
    expect(somarLinha([], "tri", -1)).toEqual([]);
  });
});

describe("usos e totais", () => {
  it("conta linhas e soma vezes", () => {
    expect(usosDaFinalizacao(T, "tri")).toBe(3);
    expect(usosDaFinalizacao(T, "kim")).toBe(1);
    expect(usosDaFinalizacao(T, "nao")).toBe(0);
    expect(totaisDaFinalizacao(T, "tri")).toEqual({ aplicada: 2, sofrida: 2 });
    expect(totaisDaFinalizacao(T, "kim")).toEqual({ aplicada: 4, sofrida: 0 });
  });
});

describe("trocaApagaListas", () => {
  it("só quando vira Finalização e havia linhas", () => {
    expect(trocaApagaListas(gf, "finalizacao")).toBe(true);
    expect(trocaApagaListas(gf, "passagem")).toBe(false);
    expect(trocaApagaListas(a1, "finalizacao")).toBe(false);
  });
});

describe("incluirTecnica", () => {
  it("apara o nome, recusa duplicado e omite listas", () => {
    expect(incluirTecnica([], { nome: "  Triângulo ", tipo: "finalizacao", confianca: 6 }, "id1")).toEqual([
      { id: "id1", nome: "Triângulo", tipo: "finalizacao", confianca: 6 },
    ]);
    expect(incluirTecnica([tri], { nome: "triangulo", tipo: "finalizacao", confianca: 1 }, "x")).toBe("duplicado");
    const f = incluirTecnica([], { nome: "F", tipo: "finalizacao", confianca: 1, finalizacoesSofridas: [{ finalizacaoId: "x", vezes: 1 }] }, "i");
    expect("finalizacoesSofridas" in (f as Tecnica[])[0]).toBe(false);
    const g = incluirTecnica([], { nome: "G", tipo: "guarda", confianca: 1, finalizacoesSofridas: [] }, "i");
    expect("finalizacoesSofridas" in (g as Tecnica[])[0]).toBe(false);
  });
});

describe("substituirTecnica", () => {
  it("edita só a Técnica alvo, mantendo posição e listas", () => {
    const r = substituirTecnica(T, "gf", { nome: "Guarda fechada 2", tipo: "guarda", confianca: 9, finalizacoesSofridas: gf.finalizacoesSofridas, finalizacoesAplicadas: gf.finalizacoesAplicadas }) as Tecnica[];
    expect(r[2]).toEqual({ ...gf, nome: "Guarda fechada 2", confianca: 9 });
    expect(r.filter((_, i) => i !== 2)).toEqual(T.filter((_, i) => i !== 2));
  });
  it("virar Finalização apaga listas; trocar entre outros mantém", () => {
    const f = substituirTecnica(T, "gf", { ...gf, nome: "GF", tipo: "finalizacao" }) as Tecnica[];
    expect("finalizacoesSofridas" in f[2]).toBe(false);
    const p = substituirTecnica(T, "gf", { ...gf, tipo: "passagem" }) as Tecnica[];
    expect(p[2].finalizacoesSofridas).toEqual(gf.finalizacoesSofridas);
  });
  it("Finalização em uso não troca de Tipo mas pode ser renomeada", () => {
    expect(substituirTecnica(T, "tri", { nome: "Triângulo", tipo: "guarda", confianca: 5 })).toBe("em-uso");
    const r = substituirTecnica(T, "tri", { nome: "Triângulo fechado", tipo: "finalizacao", confianca: 5 }) as Tecnica[];
    expect(r[0].nome).toBe("Triângulo fechado");
  });
  it("duplicado no Tipo de destino, próprio nome e id desconhecido", () => {
    expect(substituirTecnica(T, "gf", { nome: "triangulo", tipo: "finalizacao", confianca: 5 })).toBe("duplicado");
    expect(substituirTecnica(T, "gf", { ...gf })).not.toBe("duplicado");
    expect(substituirTecnica(T, "zzz", { nome: "X", tipo: "guarda", confianca: 1 })).toEqual(T);
  });
});

describe("removerTecnica", () => {
  it("bloqueia Finalização em uso", () => {
    expect(removerTecnica(T, "tri")).toBe("em-uso");
    expect(removerTecnica(T, "kim")).toBe("em-uso");
    expect(removerTecnica(T, "gf")).toEqual(T.filter((t) => t.id !== "gf"));
    expect(removerTecnica(T, "a2")).toEqual(T.filter((t) => t.id !== "a2"));
  });
});

describe("eixos do radar", () => {
  it("mediaPorTipo", () => {
    const m = mediaPorTipo([tec("1", "A", "guarda", 7), tec("2", "B", "guarda", 8)]);
    expect(m.guarda).toEqual({ media: 7.5, quantidade: 2 });
    expect(m.passagem).toEqual({ media: 0, quantidade: 0 });
    expect(Object.keys(m)).toHaveLength(5);
  });
  it("eixosGeral", () => {
    expect(eixosGeral([])).toBeNull();
    const e = eixosGeral([tec("1", "A", "guarda", 7), tec("2", "B", "guarda", 8), tec("3", "C", "finalizacao", 6)])!;
    expect(e.map((x) => x.rotulo)).toEqual(["Guarda", "Passagem", "Contenção", "Raspagem", "Finalização"]);
    expect(e.map((x) => x.valor)).toEqual([7.5, 0, 0, 0, 6]);
  });
  it("eixosDoTipo: mínimo, zeros, corte e desempate", () => {
    const g = (n: number, c: (i: number) => number, ini = 0) =>
      Array.from({ length: n }, (_, i) => tec(`t${i + ini}`, `T${String(i + ini).padStart(2, "0")}`, "guarda", c(i + ini)));
    expect(eixosDoTipo(g(2, () => 5), "guarda")).toBeNull();
    const tres = eixosDoTipo([tec("3", "C", "guarda"), tec("1", "A", "guarda"), tec("2", "B", "guarda")], "guarda")!;
    expect(tres.eixos.map((x) => x.rotulo)).toEqual(["A", "B", "C"]);
    expect(tres.truncado).toBe(false);
    expect(eixosDoTipo(g(3, () => 0), "guarda")!.eixos.map((x) => x.valor)).toEqual([0, 0, 0]);
    const onze = eixosDoTipo(g(11, (i) => i), "guarda")!;
    expect(onze.truncado).toBe(true);
    expect(onze.eixos.map((x) => x.rotulo)).toEqual(Array.from({ length: 10 }, (_, i) => `T${String(i + 1).padStart(2, "0")}`));
    const empate = eixosDoTipo(g(11, () => 5, 1), "guarda")!;
    expect(empate.eixos.map((x) => x.rotulo)).toEqual(Array.from({ length: 10 }, (_, i) => `T${String(i + 1).padStart(2, "0")}`));
  });
});

