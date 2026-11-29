import { readFileSync } from "node:fs";
import { parseBackup } from "@/lib/backup";
import { saldoConta, saldoCorrenteAte } from "@/lib/saldos";
import { hojeISO } from "@/lib/datas";

const caminho = process.argv[2];
if (!caminho) {
  console.error("Uso: npx tsx scripts/saldos.ts <arquivo.json>");
  process.exit(1);
}

const dados = parseBackup(readFileSync(caminho, "utf8"));
if (!dados) {
  console.error("Arquivo não é um backup válido do FinTrack.");
  process.exit(1);
}

for (const conta of dados.contas) {
  console.log(`${conta.banco} | ${conta.tipo} | ${saldoConta(conta, dados.transacoes).toFixed(2)}`);
}
console.log(`Total corrente até hoje | ${saldoCorrenteAte(dados, hojeISO()).toFixed(2)}`);
