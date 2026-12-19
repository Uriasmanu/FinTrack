import { Appearance } from "react-native";
import { createMMKV } from "react-native-mmkv";
import type { DadosApp } from "@/types";
import { lerArmazenado, parseBackup } from "@/lib/backup";

const CHAVE = "dados";
const CHAVE_CORROMPIDO = "dados-corrompidos";
const CHAVE_RASCUNHO_MERCADO = "rascunho-mercado";
const CHAVE_TOKEN_BRAPI = "token-brapi";
const mmkv = createMMKV({ id: "fintrack" });

function criarDadosNovos(): DadosApp {
  return {
    transacoes: [],
    categorias: [],
    contas: [],
    cartoes: [],
    metas: [],
    ativosFii: [],
    produtosMercado: [],
    comprasMercado: [],
    calibragens: [],
    tecnicas: [],
    sessoesJiujitsu: [],
    treinosAcademia: [],
    seriesAcademia: [],
    execucoesTreino: [],
    config: {
      salario: 0,
      tema: Appearance.getColorScheme() === "dark" ? "escuro" : "claro",
      moeda: "BRL",
      multiplicadores: {
        viverDeRenda: 200,
        reservaEmergencia: 6,
        guardarPorMes: 0.1,
        contaFixa: 0.6,
        lazer: 0.3,
      },
      criadoEm: new Date().toISOString(),
    },
  };
}

async function carregarDados(): Promise<DadosApp> {
  const texto = mmkv.getString(CHAVE);
  const { dados, corrompido } = lerArmazenado(texto);
  if (corrompido && texto) mmkv.set(CHAVE_CORROMPIDO, texto);
  return dados ?? criarDadosNovos();
}

function lerDadosCorrompidos(): string | null {
  return mmkv.getString(CHAVE_CORROMPIDO) ?? null;
}

async function salvarDados(dados: DadosApp): Promise<boolean> {
  try {
    mmkv.set(CHAVE, JSON.stringify(dados));
    return true;
  } catch (erro) {
    console.error("Erro ao salvar dados:", erro);
    return false;
  }
}

function lerRascunhoMercado(): string | undefined {
  return mmkv.getString(CHAVE_RASCUNHO_MERCADO);
}

function salvarRascunhoMercado(texto: string): void {
  mmkv.set(CHAVE_RASCUNHO_MERCADO, texto);
}

function limparRascunhoMercado(): void {
  mmkv.remove(CHAVE_RASCUNHO_MERCADO);
}

/** Fora de `dados`, de propósito: é uma credencial, não deve ir junto no backup exportado. */
function lerTokenBrapi(): string | undefined {
  return mmkv.getString(CHAVE_TOKEN_BRAPI);
}

function salvarTokenBrapi(token: string): void {
  if (token.trim()) mmkv.set(CHAVE_TOKEN_BRAPI, token.trim());
  else mmkv.remove(CHAVE_TOKEN_BRAPI);
}

async function excluirDados(): Promise<boolean> {
  return mmkv.remove(CHAVE);
}

async function exportarDados(): Promise<string> {
  return JSON.stringify(await carregarDados(), null, 2);
}

async function importarDados(json: string): Promise<DadosApp | null> {
  const dados = parseBackup(json);
  if (!dados) return null;
  return (await salvarDados(dados)) ? dados : null;
}

export const storage = {
  criarDadosNovos,
  carregarDados,
  lerDadosCorrompidos,
  salvarDados,
  excluirDados,
  exportarDados,
  importarDados,
  lerRascunhoMercado,
  salvarRascunhoMercado,
  limparRascunhoMercado,
  lerTokenBrapi,
  salvarTokenBrapi,
};
