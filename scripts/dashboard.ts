import { readFileSync } from "node:fs";
import { parseBackup } from "@/lib/backup";
import { CATEGORIA_GUARDAR, CATEGORIA_TRANSFERENCIA } from "@/lib/categorias-ids";
import { hojeISO } from "@/lib/datas";
import { doMes, periodoDe, type Periodo } from "@/lib/periodo";
import { resumoMensal, totaisDoMes } from "@/lib/resumo-mensal";
import { saldoContaAte, saldoPrevistoFimDoMes, saldoCorrenteAte } from "@/lib/saldos";
import type { Transacao } from "@/types";

const [caminho, mesArg, anoArg] = process.argv.slice(2);
if (!caminho) {
  console.error("Uso: npx tsx scripts/dashboard.ts <arquivo.json> [mes 1-12] [ano]");
  process.exit(1);
}

const dados = parseBackup(readFileSync(caminho, "utf8"));
if (!dados) {
  console.error("Arquivo não é um backup válido do FinTrack.");
  process.exit(1);
}

const hoje = hojeISO();
const atual = periodoDe(hoje);
const periodo: Periodo = {
  mes: mesArg ? Number(mesArg) - 1 : atual.mes,
  ano: anoArg ? Number(anoArg) : atual.ano,
};

function doMesRegraAntigaWeb(t: Transacao): boolean {
  const d = new Date(t.data);
  return d.getMonth() === periodo.mes && d.getFullYear() === periodo.ano;
}

function somaAntiga(filtro: (t: Transacao) => boolean): number {
  return dados!.transacoes.filter((t) => doMesRegraAntigaWeb(t) && filtro(t)).reduce((s, t) => s + t.valor, 0);
}

const fmt = (n: number) => n.toFixed(2);
const novo = totaisDoMes(dados.transacoes, periodo);
const resumo = resumoMensal(dados.transacoes, periodo, hoje);

console.log(`== Dashboard ${String(periodo.mes + 1).padStart(2, "0")}/${periodo.ano} (hoje ${hoje}) ==`);
console.log(`Saldo corrente hoje      | ${fmt(saldoCorrenteAte(dados, hoje))}`);
console.log(`Receitas   nova/web       | ${fmt(novo.receitas)} / ${fmt(somaAntiga((t) => t.tipo === "receita" && t.categoriaId !== CATEGORIA_TRANSFERENCIA))}`);
console.log(`Despesas   nova/web       | ${fmt(novo.despesas)} / ${fmt(somaAntiga((t) => t.tipo === "despesa" && t.categoriaId !== CATEGORIA_TRANSFERENCIA))}`);
console.log(`Guardado   nova/web       | ${fmt(novo.guardado)} / ${fmt(somaAntiga((t) => t.categoriaId === CATEGORIA_GUARDAR))}`);
console.log(`Resumo (confirmadas)      | transações ${resumo.quantidade}, média/dia ${fmt(resumo.mediaGastoDiario)}, maior ${fmt(resumo.maiorTransacao)}, economia ${resumo.percentualEconomia.toFixed(1)}%`);

console.log("\n== Contas ==");
for (const conta of dados.contas) {
  console.log(
    `${conta.banco} | ${conta.tipo} | hoje ${fmt(saldoContaAte(conta, dados.transacoes, hoje))} | previsto fim do mês ${fmt(saldoPrevistoFimDoMes(conta, dados.transacoes, periodo))}`
  );
}

const divergentes = dados.transacoes.filter((t) => doMes(t.data, periodo) !== doMesRegraAntigaWeb(t) && (doMes(t.data, periodo) || doMesRegraAntigaWeb(t)));
console.log(`\n== Transações em que a regra nova e a antiga do web discordam (${divergentes.length}) ==`);
for (const t of divergentes) {
  console.log(`${t.data} | ${t.tipo} | ${fmt(t.valor)} | ${t.descricao} | nova: ${doMes(t.data, periodo) ? "dentro" : "fora"}, web: ${doMesRegraAntigaWeb(t) ? "dentro" : "fora"}`);
}
