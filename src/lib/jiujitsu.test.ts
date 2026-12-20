import { describe, it, expect } from "vitest";
import {
  confiancaValida,
  eixosDoTipo,
  eixosFinalizacoes,
  eixosGeral,
  cargasJiujitsuPorGrupo,
  fadigaJiujitsuPorGrupo,
  semanaJiujitsu,
  incluirTecnica,
  mediaPorTipo,
  nomeDuplicado,
  registrarSessao,
  removerTecnica,
  resumoJiujitsu,
  rotuloDiasAtras,
  ROTULOS_TIPO_TECNICA,
  somarContador,
  substituirTecnica,
  TIPOS_TECNICA,
  tecnicasDoTipo,
  trocaApagaContadores,
  ultimaSessaoAnterior,
} from "@/lib/jiujitsu";
import { cargasVazias, fadigaAcumulada } from "@/lib/corpo";
import type { SessaoJiujitsu, Tecnica, TipoTecnica } from "@/types";

function tec(id: string, nome: string, tipo: TipoTecnica, confianca = 5, extras: Partial<Tecnica> = {}): Tecnica {
  return { id, nome, tipo, confianca, ...extras };
}

const tri = tec("tri", "Triângulo", "finalizacao", 5, { finalizei: 2, finalizaram: 1 });
const kim = tec("kim", "Kimura", "finalizacao", 5, { finalizei: 4 });
const gf = tec("gf", "Guarda fechada", "guarda", 7);
const pa = tec("pa", "Passagem de joelho", "passagem", 5);
const a1 = tec("a1", "Armlock", "guarda");
const a2 = tec("a2", "Armlock", "finalizacao");
const T = [tri, kim, gf, pa, a1, a2];

describe("constantes", () => {
  it("tipos na ordem dos chips e rótulos com acento", () => {
    expect(TIPOS_TECNICA).toEqual(["chamada_guarda", "guarda", "passagem", "controle", "raspagem", "queda", "finalizacao"]);
    expect(ROTULOS_TIPO_TECNICA.chamada_guarda).toBe("Chamada para guarda");
    expect(ROTULOS_TIPO_TECNICA.controle).toBe("Controle");
    expect(ROTULOS_TIPO_TECNICA.queda).toBe("Queda");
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

describe("somarContador", () => {
  it("cria o contador, soma e remove o campo ao chegar a zero", () => {
    expect(somarContador(a2, "finalizei", 1)).toEqual({ ...a2, finalizei: 1 });
    expect(somarContador(tri, "finalizei", 1).finalizei).toBe(3);
    const zerado = somarContador(kim, "finalizaram", -1);
    expect("finalizaram" in zerado).toBe(false);
    expect(somarContador({ ...a2, finalizei: 1 }, "finalizei", -1)).toEqual(a2);
  });
  it("os dois contadores são independentes", () => {
    const r = somarContador(tri, "finalizaram", 1);
    expect(r.finalizaram).toBe(2);
    expect(r.finalizei).toBe(2);
  });
  it("nunca fica abaixo de zero e ignora técnica que não é Finalização", () => {
    expect(somarContador(a2, "finalizei", -1)).toEqual(a2);
    expect(somarContador(gf, "finalizei", 1)).toEqual(gf);
  });
});

describe("trocaApagaContadores", () => {
  it("só quando uma Finalização com contagem muda de Tipo", () => {
    expect(trocaApagaContadores(tri, "guarda")).toBe(true);
    expect(trocaApagaContadores(tri, "finalizacao")).toBe(false);
    expect(trocaApagaContadores(a2, "guarda")).toBe(false);
    expect(trocaApagaContadores(gf, "finalizacao")).toBe(false);
  });
});

describe("incluirTecnica", () => {
  it("apara o nome e recusa duplicado", () => {
    expect(incluirTecnica([], { nome: "  Triângulo ", tipo: "finalizacao", confianca: 6 }, "id1")).toEqual([
      { id: "id1", nome: "Triângulo", tipo: "finalizacao", confianca: 6 },
    ]);
    expect(incluirTecnica([tri], { nome: "triangulo", tipo: "finalizacao", confianca: 1 }, "x")).toBe("duplicado");
  });
  it("mantém contadores válidos só em Finalização", () => {
    const f = incluirTecnica([], { nome: "F", tipo: "finalizacao", confianca: 1, finalizei: 3, finalizaram: 0 }, "i") as Tecnica[];
    expect(f[0].finalizei).toBe(3);
    expect("finalizaram" in f[0]).toBe(false);
    const g = incluirTecnica([], { nome: "G", tipo: "guarda", confianca: 1, finalizei: 3 }, "i") as Tecnica[];
    expect("finalizei" in g[0]).toBe(false);
  });
});

describe("substituirTecnica", () => {
  it("edita só a Técnica alvo, mantendo a posição", () => {
    const r = substituirTecnica(T, "gf", { nome: "Guarda fechada 2", tipo: "guarda", confianca: 9 }) as Tecnica[];
    expect(r[2]).toEqual({ ...gf, nome: "Guarda fechada 2", confianca: 9 });
    expect(r.filter((_, i) => i !== 2)).toEqual(T.filter((_, i) => i !== 2));
  });
  it("trocar Finalização com contagem para outro Tipo apaga os contadores", () => {
    const r = substituirTecnica(T, "tri", { ...tri, tipo: "guarda" }) as Tecnica[];
    expect(r[0].tipo).toBe("guarda");
    expect("finalizei" in r[0]).toBe(false);
    expect("finalizaram" in r[0]).toBe(false);
  });
  it("renomear Finalização mantém os contadores", () => {
    const r = substituirTecnica(T, "tri", { ...tri, nome: "Triângulo fechado" }) as Tecnica[];
    expect(r[0]).toEqual({ ...tri, nome: "Triângulo fechado" });
  });
  it("duplicado no Tipo de destino, próprio nome e id desconhecido", () => {
    expect(substituirTecnica(T, "gf", { nome: "triangulo", tipo: "finalizacao", confianca: 5 })).toBe("duplicado");
    expect(substituirTecnica(T, "gf", { ...gf })).not.toBe("duplicado");
    expect(substituirTecnica(T, "zzz", { nome: "X", tipo: "guarda", confianca: 1 })).toEqual(T);
  });
});

describe("removerTecnica", () => {
  it("remove qualquer técnica, inclusive Finalização com contagem", () => {
    expect(removerTecnica(T, "tri")).toEqual(T.filter((t) => t.id !== "tri"));
    expect(removerTecnica(T, "gf")).toEqual(T.filter((t) => t.id !== "gf"));
  });
});

describe("eixosFinalizacoes", () => {
  const fin = (n: string, finalizei = 0, finalizaram = 0) =>
    tec(`f-${n}`, n, "finalizacao", 5, { ...(finalizei ? { finalizei } : {}), ...(finalizaram ? { finalizaram } : {}) });

  it("devolve null com menos de 3 Finalizações com contagem", () => {
    expect(eixosFinalizacoes([])).toBeNull();
    expect(eixosFinalizacoes([fin("A", 1), fin("B", 0, 2), fin("C")])).toBeNull();
  });
  it("usa as 8 de maior soma, em ordem alfabética, com as duas séries", () => {
    const lista = ["A", "B", "C", "D", "E", "F", "G", "H", "I"].map((n, i) => fin(n, i + 1, 9 - i));
    const r = eixosFinalizacoes([...lista, gf])!;
    expect(r.eixos.map((e) => e.rotulo)).toEqual(["A", "B", "C", "D", "E", "F", "G", "H"]);
    expect(r.finalizei).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(r.finalizaram).toEqual([9, 8, 7, 6, 5, 4, 3, 2]);
  });
  it("desempata por nome e fica com a de maior soma quando passa de 8", () => {
    const lista = ["A", "B", "C", "D", "E", "F", "G", "H"].map((n) => fin(n, 5));
    const r = eixosFinalizacoes([...lista, fin("Z", 6)])!;
    expect(r.eixos.map((e) => e.rotulo)).toEqual(["A", "B", "C", "D", "E", "F", "G", "Z"]);
  });
  it("calcula o máximo entre as duas séries e ignora Finalização sem contagem", () => {
    const r = eixosFinalizacoes([fin("A", 3, 1), fin("B", 0, 7), fin("C", 2), fin("D")])!;
    expect(r.eixos.map((e) => e.rotulo)).toEqual(["A", "B", "C"]);
    expect(r.finalizei).toEqual([3, 0, 2]);
    expect(r.finalizaram).toEqual([1, 7, 0]);
    expect(r.maximo).toBe(7);
  });
});

describe("eixos do radar", () => {
  it("mediaPorTipo", () => {
    const m = mediaPorTipo([tec("1", "A", "guarda", 7), tec("2", "B", "guarda", 8)]);
    expect(m.guarda).toEqual({ media: 7.5, quantidade: 2 });
    expect(m.passagem).toEqual({ media: 0, quantidade: 0 });
    expect(Object.keys(m)).toHaveLength(7);
  });
  it("eixosGeral", () => {
    expect(eixosGeral([])).toBeNull();
    const e = eixosGeral([tec("1", "A", "guarda", 7), tec("2", "B", "guarda", 8), tec("3", "C", "finalizacao", 6)])!;
    expect(e.map((x) => x.rotulo)).toEqual([
      "Chamada para guarda", "Guarda", "Passagem", "Controle", "Raspagem", "Queda", "Finalização",
    ]);
    expect(e.map((x) => x.valor)).toEqual([0, 7.5, 0, 0, 0, 0, 6]);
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

describe("registrarSessao", () => {
  it("cria a sessão do dia", () => {
    const r = registrarSessao([], ["t1"], ["abdomen"], "2026-12-19", "sj1");
    expect(r).toEqual([{ id: "sj1", data: "2026-12-19", tecnicaIds: ["t1"], gruposMusculares: ["abdomen"] }]);
  });

  it("substitui a sessão existente do mesmo dia (upsert por data)", () => {
    const sessoes: SessaoJiujitsu[] = [{ id: "sj1", data: "2026-12-19", tecnicaIds: ["t1"], gruposMusculares: ["abdomen"] }];
    const r = registrarSessao(sessoes, ["t1", "t2"], ["abdomen", "quadriceps"], "2026-12-19", "sj2");
    expect(r).toEqual([{ id: "sj2", data: "2026-12-19", tecnicaIds: ["t1", "t2"], gruposMusculares: ["abdomen", "quadriceps"] }]);
  });

  it("remove a sessão do dia quando nenhuma técnica é marcada", () => {
    const sessoes: SessaoJiujitsu[] = [{ id: "sj1", data: "2026-12-19", tecnicaIds: ["t1"], gruposMusculares: ["abdomen"] }];
    expect(registrarSessao(sessoes, [], [], "2026-12-19", "sj2")).toEqual([]);
  });
});

describe("fadigaJiujitsuPorGrupo", () => {
  it("marca fadiga média nos grupos de sessões dentro da janela de dias", () => {
    const sessoes: SessaoJiujitsu[] = [
      { id: "sj1", data: "2026-12-19", tecnicaIds: ["t1"], gruposMusculares: ["abdomen"] },
      { id: "sj2", data: "2026-12-16", tecnicaIds: ["t2"], gruposMusculares: ["quadriceps"] },
    ];
    const r = fadigaJiujitsuPorGrupo(sessoes, "2026-12-19");
    expect(r.abdomen).toBe(2);
    expect(r.quadriceps).toBe(0);
    expect(r.costas).toBe(0);
  });
});

describe("luta no treino de Jiu-jitsu", () => {
  it("registrarSessao guarda lutei só quando verdadeiro", () => {
    expect(registrarSessao([], ["t1"], [], "2026-12-19", "s1", true)[0].lutei).toBe(true);
    expect(registrarSessao([], ["t1"], [], "2026-12-19", "s1")[0]).not.toHaveProperty("lutei");
  });

  it("sessão com luta pesa mais na fadiga que só posição quando soma com a Academia", () => {
    const so: SessaoJiujitsu[] = [{ id: "a", data: "2026-12-19", tecnicaIds: ["t"], gruposMusculares: ["abdomen"] }];
    const com: SessaoJiujitsu[] = [{ ...so[0], lutei: true }];
    const academia = cargasVazias();
    academia.abdomen.push({ data: "2026-12-19", pontos: 4 });
    expect(fadigaAcumulada("2026-12-19", academia, cargasJiujitsuPorGrupo(so)).abdomen).toBe(2);
    expect(fadigaAcumulada("2026-12-19", academia, cargasJiujitsuPorGrupo(com)).abdomen).toBe(3);
  });
});

describe("semanaJiujitsu", () => {
  const sessoes: SessaoJiujitsu[] = [
    { id: "a", data: "2026-12-15", tecnicaIds: ["t"], gruposMusculares: [], lutei: true },
    { id: "b", data: "2026-12-17", tecnicaIds: ["t"], gruposMusculares: [] },
    { id: "c", data: "2026-12-08", tecnicaIds: ["t"], gruposMusculares: [] },
  ];

  it("monta segunda a domingo da semana de hoje e marca posição, luta e hoje", () => {
    const r = semanaJiujitsu(sessoes, "2026-12-19");
    expect(r.dias.map((d) => d.data)[0]).toBe("2026-12-14");
    expect(r.dias[6].data).toBe("2026-12-20");
    expect(r.dias[1].estado).toBe("luta");
    expect(r.dias[3].estado).toBe("posicao");
    expect(r.dias[5].ehHoje).toBe(true);
    expect(r.treinos).toBe(2);
    expect(r.comLuta).toBe(1);
  });

  it("domingo ainda pertence à semana que começou na segunda anterior", () => {
    expect(semanaJiujitsu([], "2026-12-20").dias[0].data).toBe("2026-12-14");
  });
});

describe("resumoJiujitsu", () => {
  const sessao = (id: string, data: string, tecnicaIds: string[]): SessaoJiujitsu => ({ id, data, tecnicaIds, gruposMusculares: [] });
  const defesa = tec("def", "Defesa de costas", "controle", 0, { soDefesa: true });

  it("conta técnicas, tira só-defesa da média e acha a mais treinada nos últimos 7 dias", () => {
    const r = resumoJiujitsu(
      [gf, pa, defesa],
      [sessao("s1", "2026-12-17", ["gf", "pa"]), sessao("s2", "2026-12-15", ["pa"]), sessao("s3", "2026-12-01", ["gf", "gf"])],
      "2026-12-19"
    );
    expect(r.totalTecnicas).toBe(3);
    expect(r.confiancaMedia).toBe(6);
    expect(r.diasDesdeUltimoTreino).toBe(2);
    expect(r.maisTreinadaSemana?.tecnica.id).toBe("pa");
    expect(r.maisTreinadaSemana?.vezes).toBe(2);
  });
  it("sem técnicas nem sessões devolve vazios", () => {
    expect(resumoJiujitsu([], [], "2026-12-19")).toEqual({
      totalTecnicas: 0,
      confiancaMedia: null,
      diasDesdeUltimoTreino: null,
      maisTreinadaSemana: null,
    });
  });
  it("ultimaSessaoAnterior ignora a sessão de hoje", () => {
    const s = ultimaSessaoAnterior([sessao("h", "2026-12-19", ["gf"]), sessao("a", "2026-12-16", ["pa"])], "2026-12-19");
    expect(s?.id).toBe("a");
  });
  it("rotuloDiasAtras", () => {
    expect([0, 1, 4].map(rotuloDiasAtras)).toEqual(["Hoje", "Ontem", "há 4 dias"]);
  });
});
