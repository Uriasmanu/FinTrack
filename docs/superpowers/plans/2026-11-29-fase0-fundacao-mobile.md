# Fase 0 — Fundação do app mobile Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ter um APK Expo/React Native que importa o `fintrack.json` real, guarda tudo em MMKV, mostra o saldo de cada **Conta** e exporta o backup, sobre uma regra de domínio extraída para `lib` e testada.

**Architecture:** O app Expo ocupa a raiz do repo e importa `src/{types,lib,stores,data}` pelo alias `@/`. O web é copiado para `web-legacy/` (dependências próprias) e fica só como referência. A regra de saldo e de metas sai dos `.tsx` para funções puras em `src/lib`, testadas com Vitest antes da extração; `src/lib/storage.ts` troca o `fetch` por MMKV mantendo a mesma API.

**Tech Stack:** Expo + Expo Router, React Native, NativeWind v4 (`tailwindcss ^3.4.17`), `react-native-mmkv` v4 (`createMMKV`, exige `react-native-nitro-modules` e dev build), Zustand, Vitest (só `src/lib`), EAS Build (perfil `preview`, APK).

**Spec:** `docs/adr/0001-mobile-local-only.md` e `GLOSSARY.md`; o restante das decisões está em Global Constraints.

## Global Constraints

- Android 8+ (`minSdkVersion` 26); pacote `br.com.fintrack`; nome "FinTrack"; ícone provisório.
- Moeda fixa em BRL; `config.tema` segue a escolha do usuário, padrão = tema do sistema na primeira abertura.
- Nada de DOM, `localStorage` ou react-router em `src/types`, `src/lib`, `src/stores`, `src/data`.
- Transferência continua sendo `Transacao` com `categoriaId === CATEGORIA_TRANSFERENCIA`; nenhum tipo novo.
- `cartaoId` é preservado nos dados; fora do formulário do MVP (Fase seguinte).
- `operacoesFii` e `dividendosFii` são descartados no import (estão vazios no JSON real).
- Testes unitários só de funções puras em `src/lib`; nunca de repositório/`storage` (regra do usuário).
- Comentários com no máximo 2 linhas, só para armadilhas não óbvias.
- Não rodar comandos git nem commitar: deixar tudo na working tree para o usuário revisar. Onde um fluxo pediria commit, o passo final é "deixar na working tree".
- `data/fintrack.json` real é lido, nunca modificado.

## Review Focus

- Data `YYYY-MM-DD` interpretada com `new Date()` cai no dia anterior em UTC-3, deslocando lançamentos do dia 1º para o mês anterior; as funções novas comparam mês por texto (`data.slice(0, 7)`).
- `valorAlvo` de meta predefinida com `salarioMensal === 0` deve ser `0`, sem `NaN`.
- `saldoConta` de uma `Conta` sem nenhuma transação é o próprio `saldoInicial`.
- Backup antigo sem `metas`, `catalogoMercado` ou `config.multiplicadores` deve importar com defaults, não quebrar o app.
- Importar um backup sobrescreve tudo: a tela pede confirmação e oferece exportar antes.
- Backup que não é JSON, ou JSON sem `transacoes` array, é rejeitado sem tocar nos dados atuais.

---

### Task 1: Preservar o web em `web-legacy/`

**Files:**
- Create: `web-legacy/` (cópia de `index.html`, `public/`, `server.js`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `package.json`, `package-lock.json`, `src/`, `data/`)

**Interfaces:**
- Produces: `web-legacy/` roda sozinho com `npm run dev`, para comparar saldos na Task 7.

- [ ] **Step 1: Copiar os arquivos do web**

Run (na raiz): `mkdir web-legacy && cp -r index.html public server.js vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json eslint.config.js package.json package-lock.json src data web-legacy/`

- [ ] **Step 2: Instalar e subir o web copiado**

Run: `cd web-legacy && npm ci && npm run dev`
Expected: Express em `http://localhost:3001` e Vite sobem; `curl -s localhost:3001/api/data | head -c 80` devolve JSON com `"transacoes"`. Parar o processo.

- [ ] **Step 3: Podar o web da raiz**

Remover da raiz (já copiados): `index.html`, `public/`, `server.js`, `vite.config.ts`, `tsconfig.app.json`, `tsconfig.node.json`, `eslint.config.js`, `dist/`, `node_modules/`, `package-lock.json`, `src/App.tsx`, `src/main.tsx`, `src/index.css`, `src/vite-env.d.ts`, `src/assets/`, `src/components/`, `src/pages/`, `src/lib/cn.ts`. Manter na raiz: `src/{types,lib,stores,data}`, `data/`, `docs/`, `feature/`, `implementado/`, `GLOSSARY.md`.

- [ ] **Step 4: Verificar**

Run: `ls src src/lib` — `src` só com `types lib stores data`; `src/lib` sem `cn.ts`/`storage.ts` ainda presente (será reescrito na Task 5).
Expected: `web-legacy/` íntegro e `npm run dev` ainda funcionando lá.

---

### Task 2: Raiz com Vitest e alias `@/`

**Files:**
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`
- Test: `src/lib/calculos.test.ts` (smoke)

**Interfaces:**
- Produces: `npm test` roda Vitest sobre `src/**/*.test.ts` com `@/` → `src/`.

- [ ] **Step 1: Criar `package.json` mínimo**

`name: "fintrack"`, `private: true`, scripts `{ "test": "vitest run" }`; instalar `npm i zustand zod` e `npm i -D vitest typescript tsx @types/node`.

- [ ] **Step 2: Criar `vitest.config.ts` e `tsconfig.json`**

Alias `@` → `./src` (`resolve.alias` e `compilerOptions.paths`), `strict: true`, `moduleResolution: "bundler"`, `target: "ES2022"`, `jsx: "react-jsx"`.

- [ ] **Step 3: Escrever o teste de fumaça**

```ts
import { describe, it, expect } from "vitest";
import { calcularParcelaMensal } from "@/lib/calculos";

describe("calcularParcelaMensal", () => {
  it("divide o valor alvo pelos meses", () => {
    expect(calcularParcelaMensal(1200, 12)).toBe(100);
  });
  it("devolve 0 para meses <= 0", () => {
    expect(calcularParcelaMensal(1200, 0)).toBe(0);
  });
});
```

- [ ] **Step 4: Rodar**

Run: `npm test`
Expected: 2 testes passam.

---

### Task 3: `lib/saldos.ts` — regra de saldo fora do componente

**Files:**
- Create: `src/lib/saldos.ts`
- Test: `src/lib/saldos.test.ts`

**Interfaces:**
- Consumes: `Conta`, `Transacao`, `DadosApp`, `TipoConta` de `@/types`.
- Produces (usado por Task 4, 6 e 7):
  - `saldoConta(conta: Conta, transacoes: Transacao[]): number`
  - `saldoPorTipo(dados: Pick<DadosApp, "contas" | "transacoes">, tipo: TipoConta): number`
  - `saldoCorrenteAte(dados: Pick<DadosApp, "contas" | "transacoes">, dataLimite: string): number`
  - `saldoCorrenteAntesDoMes(dados: Pick<DadosApp, "contas" | "transacoes">, mes: number, ano: number, hoje: string): number`
  - `variacaoSaldo(atual: number, anterior: number): { diferenca: number; percentual: number }`

- [ ] **Step 1: Escrever os testes que falham**

Fixture: conta corrente `c1` (`saldoInicial: 1000`), poupança `p1` (`saldoInicial: 500`). Casos e valores:
- `saldoConta(c1, [receita 200 confirmada, despesa 50 confirmada, despesa 999 não confirmada])` → `1150`.
- `saldoConta(c1, [])` → `1000`.
- `saldoPorTipo(dados, "poupanca")` com uma receita confirmada de 100 em `p1` → `600`.
- `saldoCorrenteAte(dados, "2026-11-15")` ignora transação de `2026-11-16`, ignora não confirmadas e ignora a poupança.
- `saldoCorrenteAntesDoMes(dados, 10, 2026, "2026-11-29")` (mês 10 = novembro) inclui `2026-10-31` e exclui `2026-11-01`.
- `variacaoSaldo(1100, 1000)` → `{ diferenca: 100, percentual: 10 }`; `variacaoSaldo(100, 0)` → `{ diferenca: 100, percentual: 0 }` (base ~0, `Math.abs(anterior) < 0.01`).

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/saldos.test.ts`
Expected: FAIL (módulo não existe).

- [ ] **Step 3: Implementar `saldos.ts`**

Reproduzir a regra de `saldo-card.tsx` e `useFinanceStore.obterSaldoConta`: só `confirmada`; receita soma, despesa subtrai; correntes = `tipo === "corrente"` com `saldoInicial`; o corte do mês usa `data.slice(0, 7) < \`${ano}-${String(mes + 1).padStart(2, "0")}\`` e também `data <= hoje`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS.

---

### Task 4: `lib/metas-predefinidas.ts` — `valorAlvo` fora dos componentes

**Files:**
- Create: `src/lib/metas-predefinidas.ts`
- Test: `src/lib/metas-predefinidas.test.ts`

**Interfaces:**
- Consumes: `saldoConta` (Task 3); `CATEGORIA_GUARDAR`, `CATEGORIA_LAZER` de `@/lib/categorias-ids`; `DadosApp`, `Meta`.
- Produces:
  - `calcularSalarioMensal(dados: Pick<DadosApp, "transacoes" | "categorias">, receitasBase?: string[]): number`
  - `calcularValorMetaPredefinida(meta: Meta, dados: DadosApp, hoje: string): { valorAlvo: number; valorAtualCalculado: number | null }`

- [ ] **Step 1: Escrever os testes que falham**

- Salário mensal: receitas na categoria salário de 3000 (jan) e 5000 (fev) → `calcularSalarioMensal` = `4000` (média por mês); sem receitas → `0`.
- Padrão de categorias quando `receitasBase` vazio: todas de receita/ambos exceto `CATEGORIA_GUARDAR`.
- "Reserva de Emergencia" com salário 4000 e `multiplicadores.reservaEmergencia = 6` → `valorAlvo 24000`; poupança `saldoInicial 1000` + receita confirmada 500 → `valorAtualCalculado 1500`.
- `multiplicadores` ausente usa defaults: Viver de Renda 200, Reserva 6, Guardar por Mes 0.1, Conta Fixa 0.6, Lazer 0.3.
- Salário 0 → `{ valorAlvo: 0, valorAtualCalculado: null }`.
- "Lazer": soma despesas recorrentes/parceladas da categoria lazer no mês de `hoje` (comparação por `slice(0, 7)`); transação de `2026-11-01` conta em novembro.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/metas-predefinidas.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar**

Portar a lógica duplicada de `objetivos-personalizados.tsx` e `metas-predefinidas.tsx` (nomes de meta sem acento: `"Viver de Renda"`, `"Reserva de Emergencia"`, `"Guardar por Mes"`, `"Conta Fixa"`, `"Lazer"`; arredondar a 2 casas com `Math.round(v * 100) / 100`). `hoje` é `"YYYY-MM-DD"`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS.

---

### Task 5: `lib/backup.ts` — validar e normalizar o JSON importado

**Files:**
- Create: `src/lib/backup.ts`
- Test: `src/lib/backup.test.ts`

**Interfaces:**
- Consumes: `DadosApp`; `obterConfigDefault` de `@/data/defaults`.
- Produces: `parseBackup(json: string): DadosApp | null`

- [ ] **Step 1: Escrever os testes que falham**

- `parseBackup("não é json")` → `null`.
- `parseBackup('{"contas": []}')` (sem `transacoes` array) → `null`.
- JSON mínimo `{"transacoes": []}` → `DadosApp` com `categorias`, `contas`, `cartoes`, `metas`, `ativosFii`, `comprasMercado`, `catalogoMercado` como `[]` e `config` com defaults.
- JSON com `operacoesFii` e `dividendosFii` → o resultado não tem essas chaves.
- `config` sem `multiplicadores` recebe os do default.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/backup.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `parseBackup`**

Sem `any` solto; copiar só as chaves de `DadosApp`; arrays ausentes viram `[]`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS (todas as suítes).

---

### Task 6: App Expo na raiz (Expo Router + NativeWind v4)

**Files:**
- Create: `app.json`, `eas.json`, `babel.config.js`, `metro.config.js`, `tailwind.config.js`, `global.css`, `nativewind-env.d.ts`, `app/_layout.tsx`, `app/index.tsx`
- Modify: `package.json`, `tsconfig.json` (estender `expo/tsconfig.base`, manter `paths`)

**Interfaces:**
- Produces: app que abre uma tela "FinTrack" estilizada com classes Tailwind; `@/` resolve em runtime.

- [ ] **Step 1: Instalar dependências com versões do SDK**

Run: `npx expo install expo expo-router react react-native react-native-screens react-native-safe-area-context react-native-reanimated expo-build-properties expo-status-bar expo-constants expo-linking` e `npm i nativewind@4.2.7` e `npm i -D tailwindcss@^3.4.17`; depois `npx expo install --fix`.
Expected: sem erros de peer dependency.

- [ ] **Step 2: Configurar**

`app.json`: `name "FinTrack"`, `slug "fintrack"`, `scheme "fintrack"`, `android.package "br.com.fintrack"`, plugins `["expo-router", ["expo-build-properties", { "android": { "minSdkVersion": 26 } }]]`, `userInterfaceStyle "automatic"`. `eas.json`: perfil `preview` com `android.buildType "apk"`, `distribution "internal"`. `babel.config.js`, `metro.config.js` (`withNativeWind(config, { input: "./global.css" })`) e `tailwind.config.js` (`presets: [require("nativewind/preset")]`, `content: ["./app/**/*.{ts,tsx}"]`) conforme a documentação do NativeWind v4; `global.css` com as três diretivas `@tailwind`.

- [ ] **Step 3: Tela inicial mínima**

`app/_layout.tsx` importa `../global.css` e renderiza `<Stack />`; `app/index.tsx` exporta `default function Inicio()` com `<View className="flex-1 items-center justify-center bg-white"><Text className="text-2xl font-bold">FinTrack</Text></View>`.

- [ ] **Step 4: Verificar o bundle**

Run: `npx expo export --platform android`
Expected: bundle gerado sem erro; `npm test` continua passando.

---

### Task 7: `storage.ts` em MMKV e `gerarId` portável

**Files:**
- Modify: `src/lib/storage.ts` (reescrever), `src/lib/uuid.ts`, `src/stores/useFinanceStore.ts` (mensagem de erro e remoção de `listarAnosDisponiveis` se não usada)
- Modify: `package.json`

**Interfaces:**
- Consumes: `parseBackup` (Task 5).
- Produces: `storage` com a mesma forma de hoje: `criarDadosNovos(): DadosApp`, `carregarDados(): Promise<DadosApp>`, `salvarDados(dados: DadosApp): Promise<boolean>`, `excluirDados(): Promise<boolean>`, `exportarDados(): Promise<string | null>`, `importarDados(json: string): Promise<DadosApp | null>`.

- [ ] **Step 1: Instalar**

Run: `npx expo install react-native-mmkv react-native-nitro-modules expo-crypto`

- [ ] **Step 2: Reescrever `storage.ts`**

`const mmkv = createMMKV({ id: "fintrack" })`; um único valor sob a chave `"dados"` (JSON do `DadosApp`); `carregarDados` devolve `criarDadosNovos()` se a chave não existe ou o JSON está corrompido; `importarDados` usa `parseBackup` e só grava se não for `null`. `criarDadosNovos` sem `operacoesFii`/`dividendosFii`. Sem `fetch`.

- [ ] **Step 3: `gerarId` com `expo-crypto`**

`gerarId(): string` devolve `randomUUID()` de `expo-crypto`.

- [ ] **Step 4: Ajustar a store**

Trocar "no servidor" por "no aparelho" na mensagem de `salvar`. Remover `listarAnosDisponiveis` se nada o usa (`grep -rn listarAnosDisponiveis src`).

- [ ] **Step 5: Verificar**

Run: `npm test && npx tsc --noEmit`
Expected: testes passam e a tipagem de `src/` não tem erros.

---

### Task 8: Tela de saldos provisória e Configurações (importar/exportar)

**Files:**
- Create: `app/configuracoes.tsx`
- Modify: `app/_layout.tsx` (chamar `inicializar`), `app/index.tsx` (lista de saldos), `package.json`

**Interfaces:**
- Consumes: `useFinanceStore`, `saldoConta`, `formatarMoeda`, `storage.importarDados`, `storage.exportarDados`.
- Produces: fluxo completo de backup no aparelho.

- [ ] **Step 1: Instalar**

Run: `npx expo install expo-document-picker expo-file-system expo-sharing`

- [ ] **Step 2: Inicializar a store**

`app/_layout.tsx` chama `useFinanceStore.getState().inicializar()` num `useEffect` e mostra um indicador até `dados !== null`.

- [ ] **Step 3: Tela de saldos**

`app/index.tsx` lista cada **Conta** (banco, tipo) com `formatarMoeda(saldoConta(conta, dados.transacoes))` e o total de contas correntes via `saldoCorrenteAte(dados, hoje)`; link para `/configuracoes`.

- [ ] **Step 4: Configurações**

`app/configuracoes.tsx`: botão "Exportar backup" (grava `fintrack-AAAA-MM-DD.json` em cache e abre `Sharing.shareAsync`); botão "Importar backup" (`DocumentPicker.getDocumentAsync({ type: "application/json" })` → lê o arquivo → `Alert` de confirmação "Isto substitui todos os dados do aparelho" com a opção de exportar antes → `storage.importarDados` → recarrega a store com `inicializar`). JSON inválido mostra `Alert` e não altera nada.

- [ ] **Step 5: Verificar o bundle**

Run: `npx expo export --platform android`
Expected: sem erros.

---

### Task 9: Paridade com o web e APK de teste

**Files:**
- Create: `scripts/saldos.ts`

**Interfaces:**
- Consumes: `parseBackup`, `saldoConta`, `saldoCorrenteAte`.

- [ ] **Step 1: Script de referência**

`scripts/saldos.ts` recebe o caminho de um JSON, imprime uma linha `banco | tipo | saldo` por **Conta** e o total corrente de hoje.
Run: `npx tsx scripts/saldos.ts data/fintrack.json`
Expected: 3 contas listadas.

- [ ] **Step 2: Comparar com o web**

Subir `web-legacy` (`cd web-legacy && npm run dev`) e conferir que o saldo de cada conta (Contas) e o "Saldo Conta Corrente" (Dashboard) batem com o script. Diferença só é aceitável por lançamento no dia 1º/último do mês (Review Focus, 1ª linha); qualquer outra diferença bloqueia a fase.

- [ ] **Step 3: Gerar o APK (ação do usuário)**

Run: `npx eas-cli build -p android --profile preview` (exige login na conta Expo, feito pelo usuário).
Expected: link do APK ao final do build.

- [ ] **Step 4: Verificação no aparelho (manual, usuário)**

Instalar o APK, importar `data/fintrack.json` pelo Android, e conferir: os saldos da tela batem com o script do Step 1; `formatarMoeda` mostra `R$ 1.234,56` (Hermes + pt-BR); fechar e reabrir o app mantém os dados; exportar e compartilhar gera um JSON que o script do Step 1 lê.
Expected: a Fase 0 está pronta quando os quatro itens passam.

- [ ] **Step 5: Deixar na working tree**

Sem commit: o usuário revisa e commita.
