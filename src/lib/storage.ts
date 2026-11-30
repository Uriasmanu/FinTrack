import { Appearance } from "react-native";
import { createMMKV } from "react-native-mmkv";
import type { DadosApp } from "@/types";
import { lerArmazenado, parseBackup } from "@/lib/backup";

const CHAVE = "dados";
const CHAVE_CORROMPIDO = "dados-corrompidos";
const mmkv = createMMKV({ id: "fintrack" });

function criarDadosNovos(): DadosApp {
  return {
    transacoes: [],
    categorias: [],
    contas: [],
    cartoes: [],
    metas: [],
    ativosFii: [],
    comprasMercado: [],
    catalogoMercado: [],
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
};
