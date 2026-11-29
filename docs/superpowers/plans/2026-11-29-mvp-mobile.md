# MVP mobile (Dashboard, Transações, Contas, Categorias) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ter no APK as quatro áreas do MVP (Dashboard, Transações com criar/editar/excluir inclusive séries, Contas, Categorias) com os mesmos números do web, sobre regras de domínio puras e testadas.

**Architecture:** Toda regra que hoje mora nas páginas web (resumo do mês, extrato com saldo, edição e exclusão de séries, validação, uso de categoria) vira função pura em `src/lib`, testada com Vitest antes das telas. As telas em `app/` (Expo Router, abas) e os componentes em `src/components/` só ligam a store a essas funções. A geração de parcelas é reescrita com datas em texto para corrigir bugs do web.

**Tech Stack:** Expo Router (tabs), NativeWind v4 com `dark:`, Zustand, Vitest (só `src/lib` e a store com `storage` mockado), `@react-native-community/datetimepicker`, `@expo/vector-icons`.

**Spec:** `docs/adr/0001-mobile-local-only.md`, `GLOSSARY.md`, `docs/superpowers/plans/2026-11-29-fase0-fundacao-mobile.md` (Fase 0, já feita) e o comportamento do web em `web-legacy/src/{pages,components,lib,stores}`.

## Global Constraints

- Datas são texto `YYYY-MM-DD`; **nunca** `new Date(t.data)` para decidir mês, dia ou ordenar em código novo (comparar texto; mês por `data.slice(0, 7)`). Hoje vem de `hojeISO()`.
- Moeda sempre BRL via `formatarMoeda`; valores digitados via `parseValorMoeda` (vírgula decimal, ponto de milhar).
- Transferência continua sendo `Transacao` com `categoriaId === CATEGORIA_TRANSFERENCIA`; excluída de receitas, despesas e top categorias.
- `cartaoId` é preservado em toda edição, mas não há campo de cartão no formulário.
- Formulários usam `useState` e validadores puros de `src/lib/validacao.ts` (sem react-hook-form nem zod).
- Componentes novos em `src/components/`, rotas em `app/`; toda superfície usa classes `dark:` (fundo `bg-white dark:bg-neutral-900`, texto `text-neutral-900 dark:text-neutral-100`).
- Testes unitários só de funções puras em `src/lib` e de ações da store com `@/lib/storage` mockado; nunca de repositório/`storage`; sem teste de componente RN.
- Comentários com no máximo 2 linhas, só para armadilhas não óbvias.
- Não rodar comandos git nem commitar: deixar tudo na working tree. Onde um fluxo pediria commit, o passo final é "deixar na working tree".
- Rodar o Vitest pelo PowerShell com `C:\` maiúsculo (`npm test`); no Git Bash ele falha por caixa do drive.
- `data/fintrack.json` real é lido, nunca modificado.

## Escopo e rulings de partida

- **Dentro:** os 6 cards do Dashboard (Saldo Conta Corrente, Receitas vs Despesas, Resumo Mensal, Próximas Transações, Top Categorias + seletor de mês), lista de Transações com filtros e saldo por dia, formulário nova/editar com séries, exclusão simples e de série, Contas (CRUD), Categorias (CRUD), tema claro/escuro.
- **Fora (fases seguintes):** Transferência (criar), Cartões, Metas e `ObjetivosPersonalizados`, `DespesasPorFinalidade`, calculadora do campo valor, aviso de duplicata e de saldo insuficiente, edição em lote, Gráficos, Exportar. Transferências **importadas** aparecem na lista e podem ser excluídas.
- **Ruling:** nova série (recorrente, personalizada, parcelada) nasce com `confirmada: false` em todas as ocorrências, como no web; por isso o campo "Efetivada" só aparece para tipo Única.
- **Ruling:** `valor` de parcelado é o valor de cada parcela (não é dividido), como no web; o rótulo mostra "Valor da parcela".
- **Ruling:** excluir **Conta** remove também as transações dela (é o que o diálogo do web promete, mas a store do web só removia a conta, deixando órfãs).
- **Ruling:** categorias padrão (ids de `categorias-default.json`) podem ser editadas mas não excluídas, porque `inicializar` as recria; excluir categoria também é bloqueado se alguma transação a usa como `subtipoId`.

## Review Focus

- Série mensal iniciada nos dias 29–31 e no dia 1º, ano bissexto: não pode pular mês, repetir mês nem escorregar o dia.
- Mês sem nenhuma transação (ou com receitas 0): Dashboard sem `NaN`, sem divisão por zero, com "R$ 0,00" e percentuais 0.
- "Todas as seguintes" nunca toca ocorrências anteriores do grupo; numa transferência importada (duas pernas com o mesmo `grupoParcelaId`) apaga as duas.
- Valor digitado `1.234,56` → 1234.56; `0`, `0,00`, vazio e `abc` são rejeitados com mensagem.
- Excluir a única conta: a tela de Transações desabilita "Nova" e mostra o aviso; nenhuma transação órfã permanece.
- Lista de Transações com os 950 lançamentos reais: abre só o mês corrente e rola sem travar (extrato memoizado, `FlatList`).

---

### Task 1: Período e saldos por conta

**Files:**
- Create: `src/lib/periodo.ts`, `src/lib/periodo.test.ts`
- Modify: `src/lib/saldos.ts`, `src/lib/saldos.test.ts`

**Interfaces:**
- Produces:
  - `type Periodo = { mes: number; ano: number }` (mes 0-11)
  - `navegarMes(p: Periodo, direcao: -1 | 1): Periodo`, `mesAnterior(p: Periodo): Periodo`
  - `nomeDoMes(mes: number): string` (Janeiro…Dezembro, com acento)
  - `diasNoMes(p: Periodo): number`, `primeiroDia(p: Periodo): string`, `ultimoDia(p: Periodo): string`, `doMes(data: string, p: Periodo): boolean`
  - em `saldos.ts`: `saldoContaAte(conta: Conta, transacoes: Transacao[], hoje: string): number`, `saldoContaDoMes(conta: Conta, transacoes: Transacao[], p: Periodo): number`

- [ ] **Step 1: Escrever os testes que falham**

`periodo.test.ts`: `navegarMes({mes:11,ano:2026}, 1)` → `{mes:0,ano:2027}`; `navegarMes({mes:0,ano:2026}, -1)` → `{mes:11,ano:2025}`; `mesAnterior({mes:0,ano:2026})` → `{mes:11,ano:2025}`; `nomeDoMes(2)` → `"Março"`; `diasNoMes({mes:1,ano:2028})` → `29`, `({mes:1,ano:2026})` → `28`; `primeiroDia({mes:10,ano:2026})` → `"2026-11-01"`, `ultimoDia` → `"2026-11-30"`; `doMes("2026-11-01", {mes:10,ano:2026})` → `true`, `doMes("2026-10-31", ...)` → `false`.
`saldos.test.ts` (conta corrente `saldoInicial 1000`): `saldoContaAte` ignora não confirmadas e `data > hoje` (receita 100 em `2026-11-29` conta, despesa 50 em `2026-11-30` não) → `1100`; `saldoContaDoMes` soma `saldoInicial` + todas as transações do mês da conta, confirmadas ou não (receita 200 confirmada + despesa 50 pendente em novembro, 999 em outubro) → `1150`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL (`@/lib/periodo` não existe; `saldoContaAte` não é função).

- [ ] **Step 3: Implementar**

`periodo.ts` com aritmética sobre números e texto (zero à esquerda com `padStart`); `saldoContaAte` e `saldoContaDoMes` reaproveitam o sinal (receita +, despesa −) já usado em `saldoConta`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS (suíte inteira).

---

### Task 2: Datas de séries corrigidas

**Files:**
- Create: `src/lib/datas-serie.ts`
- Modify: `src/lib/transacoes.ts` (`criarTransacoesRecorrentes`)
- Test: `src/lib/datas-serie.test.ts`, `src/lib/transacoes.test.ts`

**Interfaces:**
- Produces: em `datas-serie.ts`: `adicionarMeses(data: string, meses: number): string` (dia limitado ao último dia do mês-alvo, sempre calculado a partir da data-base), `adicionarDias(data: string, dias: number): string`, `diasEntre(de: string, ate: string): number`. `criarTransacoesRecorrentes(params)` mantém a assinatura atual e passa a usá-los.

- [ ] **Step 1: Escrever os testes que falham**

`datas-serie.test.ts`: `adicionarMeses("2026-01-31", 1)` → `"2026-02-28"`; `("2028-01-31", 1)` → `"2028-02-29"`; `("2026-01-31", 2)` → `"2026-03-31"`; `("2026-11-01", 1)` → `"2026-12-01"`; `("2026-12-15", 1)` → `"2027-01-15"`; `adicionarDias("2026-01-10", 30)` → `"2026-02-09"`; `diasEntre("2026-11-01", "2026-11-06")` → `5`, e negativo quando `ate < de`.
`transacoes.test.ts` (`criarTransacoesRecorrentes`): parcelado a partir de `2026-01-31`, `parcelaAtual 1`, `totalParcelas 4` → datas `2026-01-31, 2026-02-28, 2026-03-31, 2026-04-30`, descrições `"X 1/4"…"X 4/4"`, mesmo `grupoParcelaId`, `valor` integral, todas `confirmada false`; `parcelaAtual 3, totalParcelas 5` gera 3 itens numerados 3/5, 4/5, 5/5; `parcelaAtual 6, totalParcelas 5` → `[]`; recorrente a partir de `2026-11-01` gera 12 itens, 1ª `2026-11-01`, 2ª `2026-12-01`, 12ª `2027-10-01`; personalizado com `intervaloDias 30` a partir de `2026-01-10` gera 147 itens (`floor(4380/30)+1`), 2ª `2026-02-09`; `intervaloDias null` e `0` usam 30; `unica` gera 1 item com a data informada e `grupoParcelaId null`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL (módulo novo ausente; com o código antigo o parcelado de 31/01 devolve `2026-03-03` na 2ª parcela).

- [ ] **Step 3: Implementar**

Criar `datas-serie.ts` (cálculo por `Date.UTC` + `getUTC*`, sem fuso local) e trocar os `new Date(...)/setMonth/setDate/toISOString` de `criarTransacoesRecorrentes` pelas funções novas.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS.

---

### Task 3: Números do Dashboard

**Files:**
- Create: `src/lib/resumo-mensal.ts`
- Test: `src/lib/resumo-mensal.test.ts`

**Interfaces:**
- Consumes: `Periodo`, `doMes`, `mesAnterior`, `diasNoMes` (Task 1); `CATEGORIA_TRANSFERENCIA`, `CATEGORIA_GUARDAR`.
- Produces:
  - `totaisDoMes(transacoes: Transacao[], p: Periodo): { receitas: number; despesas: number; guardado: number }` (qualquer `confirmada`; receitas/despesas sem transferência; `guardado` = soma da categoria Guardar de qualquer tipo)
  - `variacaoPercentual(atual: number, anterior: number): number` (`anterior === 0` → 0; divisor sem módulo)
  - `resumoMensal(transacoes: Transacao[], p: Periodo, hoje: string): { receitas: number; despesas: number; quantidade: number; mediaGastoDiario: number; maiorTransacao: number; percentualEconomia: number }` (só `confirmada`; `quantidade` e `maiorTransacao` incluem transferências; média = despesas ÷ dia de `hoje` se `p` é o mês de hoje, senão ÷ `diasNoMes(p)`)
  - `proximasTransacoes(transacoes: Transacao[], p: Periodo, hoje: string, limite?: number): Transacao[]` (pendentes do mês; no mês de hoje só `data >= hoje`; data crescente; limite padrão 5)
  - `topCategoriasDespesa(transacoes: Transacao[], categorias: Categoria[], p: Periodo, limite?: number): { categoriaId: string; nome: string; cor: string; valor: number; percentual: number }[]` (despesas do mês sem transferência, qualquer `confirmada`; ordem decrescente; limite 3; nome "Sem categoria" e cor `#6B7280` de fallback; percentual = valor ÷ total × 100)

- [ ] **Step 1: Escrever os testes que falham**

Fixture em novembro/2026: receita 5000 (salário), receita 300 pendente, despesa 1000 (cat A), despesa 500 (cat B), despesa 200 (cat A, pendente), despesa 900 na transferência, receita 900 na transferência, Guardar 250 (despesa), tudo em outubro igual a metade. Casos: `totaisDoMes` → `receitas 5300`, `despesas 1950` (inclui a Guardar 250), `guardado 250`; `variacaoPercentual(150, 100)` → `50`; `(100, 0)` → `0`; `(50, -100)` → `150` (sem módulo); `resumoMensal` com `hoje "2026-11-10"` usa só confirmadas, `mediaGastoDiario = despesas/10`, e com `hoje "2026-12-05"` usa `despesas/30`; mês sem transações → todos `0` e `maiorTransacao 0`, sem `NaN`; `percentualEconomia` com `receitas 0` → `0`; `proximasTransacoes` em mês atual exclui pendente com `data < hoje`, inclui `data == hoje`, em outro mês inclui todas as pendentes, devolve no máximo 5; `topCategoriasDespesa` → A (1200) antes de B (500), percentuais somando 100, categoria inexistente vira "Sem categoria".

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL (módulo ausente).

- [ ] **Step 3: Implementar**

Portar as regras de `receitas-despesas-card.tsx`, `resumo-mensal.tsx`, `proximas-transacoes.tsx` e `resumo-categorias.tsx` do `web-legacy`, trocando `new Date(t.data)` por `doMes`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS.

---

### Task 4: Extrato com saldo por dia

**Files:**
- Create: `src/lib/extrato.ts`
- Test: `src/lib/extrato.test.ts`

**Interfaces:**
- Consumes: `DadosApp`, `Transacao`.
- Produces:
  - `type FiltrosTransacao = { busca: string; tipo: "todos" | "receita" | "despesa"; categoriaId: string; contaId: string; dataInicio: string; dataFim: string }` (`categoriaId`/`contaId` valem `"todas"` para sem filtro)
  - `type DiaExtrato = { data: string; saldoInicio: number; saldoFim: number; saldoConfirmadoFim: number; temPendente: boolean; itens: { transacao: Transacao; saldoAcumulado: number }[] }`
  - `montarExtrato(dados: Pick<DadosApp, "contas" | "transacoes">, filtros: FiltrosTransacao): { dias: DiaExtrato[]; saldoFinal: number; saldoConfirmadoFinal: number; total: number }`

- [ ] **Step 1: Escrever os testes que falham**

Fixture: corrente `c1` (`saldoInicial 1000`), poupança `p1`, ticket `t1`. Casos:
- filtros todos "todos/todas" com período `2026-11-01..2026-11-30`: itens ordenados por data crescente e agrupados por dia; `total` = nº de itens.
- `saldoInicio` do 1º dia = `1000` + transações de `c1` anteriores a `dataInicio` (confirmadas ou não); `saldoConfirmadoFinal` conta só as confirmadas.
- transação de `p1` aparece na lista mas não altera `saldoAcumulado`.
- `busca "alug"` casa `"Aluguel"` sem diferenciar maiúsculas; `tipo "receita"`; `categoriaId`; `contaId "c1"` (e `contaId "p1"` não soma o saldo inicial de ninguém).
- busca/tipo/categoria **não** mudam o saldo inicial do período (só a lista).
- conta com `dataCriacao` posterior a `dataInicio` não entra no `saldoInicial`.
- `temPendente` verdadeiro se algum item do dia tem `confirmada false`.
- lista vazia → `dias []`, `saldoFinal` = saldo inicial.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL.

- [ ] **Step 3: Implementar**

Portar `pages/Transacoes.tsx` do `web-legacy`: `contasFiltradas` exclui poupança e ticket; só contas correntes alteram o saldo; ordenação estável por texto de data; `dataCriacao` comparada por `slice(0, 10)`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS.

---

### Task 5: Validação dos formulários

**Files:**
- Create: `src/lib/validacao.ts`
- Test: `src/lib/validacao.test.ts`

**Interfaces:**
- Produces: `type Erros<T extends string> = Partial<Record<T, string>>`
  - `validarTransacao(f: { descricao: string; valor: string; data: string; categoriaId: string; contaId: string; tipoRecorrencia: TipoRecorrencia; parcelaAtual: number; totalParcelas: number; intervaloDias: number | null }): Erros<"descricao" | "valor" | "data" | "categoriaId" | "contaId" | "parcelaAtual" | "totalParcelas" | "intervaloDias">`
  - `validarConta(f: { banco: string; saldoInicial: string }): Erros<"banco" | "saldoInicial">`
  - `validarCategoria(f: { nome: string; cor: string }): Erros<"nome" | "cor">`
  - `valorDigitado(texto: string): number` (usa `parseValorMoeda`; `NaN` se inválido)

- [ ] **Step 1: Escrever os testes que falham**

`validarTransacao`: tudo válido → `{}`; `descricao "  "` → `"Descrição é obrigatória"`; `valor ""`, `"abc"` → `"Informe um valor válido"`; `valor "0"` e `"0,00"` → `"Valor deve ser maior que zero"`; `"-5"` → `"Valor deve ser maior que zero"`; `data ""` → `"Data é obrigatória"`; `categoriaId ""` → `"Categoria é obrigatória"`; `contaId ""` → `"Conta é obrigatória"`; parcelado com `parcelaAtual 6, totalParcelas 5` → `parcelaAtual: "Parcela atual não pode ser maior que o total"`; parcelado com `totalParcelas 0` → `totalParcelas: "Informe ao menos 1 parcela"`; personalizado com `intervaloDias 0` ou `null` → `intervaloDias: "Informe o intervalo em dias"`; as regras de parcela e intervalo só valem para o tipo correspondente. `valorDigitado("1.234,56")` → `1234.56`, `("12,5")` → `12.5`, `("")` → `NaN`. `validarConta`: `banco ""` → `"Banco é obrigatório"`; `saldoInicial "-10,5"` válido; `saldoInicial "x"` → `"Informe um valor válido"`. `validarCategoria`: `nome ""` → `"Nome é obrigatório"`; `cor ""` → `"Cor é obrigatória"`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL.

- [ ] **Step 3: Implementar**

Mensagens exatamente as dos testes; `parcelaAtual`/`totalParcelas` inteiros ≥ 1.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS.

---

### Task 6: Edição e exclusão de séries

**Files:**
- Create: `src/lib/edicao-transacao.ts`
- Test: `src/lib/edicao-transacao.test.ts`

**Interfaces:**
- Consumes: `criarTransacoesRecorrentes`, `adicionarMeses`, `diasEntre`, `adicionarDias` (Task 2).
- Produces:
  - `type DadosFormTransacao = Omit<Transacao, "id" | "criadoEm" | "grupoParcelaId">`
  - `type EscopoEdicao = "so_esta" | "seguintes"`
  - `exigeEscopo(original: Transacao, novo: DadosFormTransacao): boolean` (verdadeiro se `original.tipoRecorrencia` ≠ `unica`, `novo.tipoRecorrencia` ≠ `unica` e mudou algum entre `valor`, `data`, `categoriaId`, `subtipoId`, `parcelaAtual`, `totalParcelas`)
  - `aplicarEdicao(transacoes: Transacao[], original: Transacao, novo: DadosFormTransacao, escopo?: EscopoEdicao): Transacao[]`
  - `excluirSomenteEsta(transacoes: Transacao[], id: string): Transacao[]` e `excluirEstaEAsSeguintes(transacoes: Transacao[], original: Transacao): Transacao[]` (remove do grupo `data >= original.data`, por texto)

- [ ] **Step 1: Escrever os testes que falham**

Séries montadas com `criarTransacoesRecorrentes` (parcelado 4 parcelas desde `2026-01-15`, `valor 100`). Casos de `aplicarEdicao`:
1. original `unica` → novo `parcelado`: a original some e entram as parcelas novas (todas `confirmada false`).
2. original de série → novo `unica`: sobra só a original (com os dados novos e `grupoParcelaId null`); os outros membros do grupo somem.
3. `so_esta` com `valor 150`: só a editada muda; as outras mantêm `100`.
4. `so_esta` parcelado trocando `parcelaAtual` de 2 para 3: a descrição troca o sufixo `" 2/4"` por `" 3/4"`.
5. `seguintes` com `valor 150` e `categoriaId` novo, editando a parcela 2: parcelas 2–4 mudam; a 1 não muda.
6. `seguintes` com `data` deslocada em +5 dias: parcelas `>=` a original deslocam +5 dias; a 1ª fica igual.
7. `seguintes` parcelado trocando `parcelaAtual` 2 → 3: ficam as parcelas do grupo com `parcelaAtual < 3`, e são geradas 3/4 e 4/4 com novo `grupoParcelaId`, `confirmada false`, descrição sem sufixo duplicado, `tipo`, `contaId` e `cartaoId` da original.
8. sem mudança em campos de escopo (só `descricao`/`confirmada`): afeta só a editada, sem exigir escopo (`exigeEscopo` falso).
9. `cartaoId` da original é preservado quando `novo.cartaoId` for igual.
`exigeEscopo` verdadeiro/falso conforme a regra. `excluirEstaEAsSeguintes` na parcela 2 deixa só a 1; numa transferência (duas pernas `unica`, mesmo `grupoParcelaId` e `data`) remove as duas; `excluirSomenteEsta` remove só uma.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL.

- [ ] **Step 3: Implementar**

Portar a ordem de ramos de `EditarTransacao.tsx` (1 → 2 → escopo → simples), sempre sobre cópias.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS.

---

### Task 7: Uso de categorias

**Files:**
- Create: `src/lib/categorias-uso.ts`
- Test: `src/lib/categorias-uso.test.ts`

**Interfaces:**
- Produces: `contarTransacoesDaCategoria(transacoes: Transacao[], categoriaId: string): number` (conta `categoriaId`, não `subtipoId`), `categoriaEmUso(transacoes: Transacao[], categoriaId: string): boolean` (usada como `categoriaId` **ou** `subtipoId`), `ehCategoriaPadrao(id: string): boolean`

- [ ] **Step 1: Escrever os testes que falham**

`contar…` ignora `subtipoId`; `categoriaEmUso` é verdadeiro quando só aparece em `subtipoId`; `ehCategoriaPadrao(CATEGORIA_LAZER)` → `true`, `("id-criado-pelo-usuario")` → `false`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL.

- [ ] **Step 3: Implementar**

Os ids padrão vêm de `obterCategoriasDefault()`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS.

---

### Task 8: Store — ações do MVP

**Files:**
- Modify: `src/stores/useFinanceStore.ts`, `src/stores/useFinanceStore.test.ts`

**Interfaces:**
- Produces: `substituirTransacoes(transacoes: Transacao[]): Promise<void>`; `excluirConta(id)` passa a remover também as transações da conta; `adicionarTransacao`, `adicionarConta`, `editarConta`, `excluirConta`, `adicionarCategoria`, `editarCategoria` e `excluirCategoria` passam a **relançar** o erro de gravação depois de reverter o estado (hoje engolem).

- [ ] **Step 1: Escrever os testes que falham**

Com `@/lib/storage` mockado (como no teste existente), store inicializada com 2 contas e 3 transações: `excluirConta("c1")` remove a conta e só as transações de `c1`; `substituirTransacoes(novas)` troca a lista e chama `salvarDados` uma vez; com `salvarDados` devolvendo `false`: `adicionarConta(...)` rejeita **e** `dados.contas` volta ao que era; idem `adicionarCategoria` e `adicionarTransacao`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL (`excluirConta` mantém transações; `adicionarConta` não rejeita; `substituirTransacoes` não existe).

- [ ] **Step 3: Implementar**

Adicionar `substituirTransacoes` à interface e ao objeto; trocar `catch { set({ dados: state }); }` por `catch (erro) { set({ dados: state }); throw erro; }` nas ações listadas; `excluirConta` filtra `transacoes` por `contaId`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test && npx tsc --noEmit -p .`
Expected: PASS e tipos limpos.

---

### Task 9: Base de UI, tema e abas

**Files:**
- Create: `src/components/{botao,campo,seletor,chips,cartao,folha-acoes,seletor-mes,seletor-data,confirmacao}.tsx`, `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx` (placeholder), `app/(tabs)/transacoes.tsx` (placeholder), `app/(tabs)/contas.tsx` (placeholder), `app/(tabs)/mais.tsx`
- Modify: `app/_layout.tsx`, `app/index.tsx` (remover: a tela de saldos provisória é substituída), `tailwind.config.js` (`darkMode: "class"`), `src/lib/storage.ts` (`criarDadosNovos` usa o tema do sistema), `package.json`

**Interfaces:**
- Produces (props exatas, usadas nas Tasks 10–14):
  - `Botao({ titulo, onPress, variante?: "primario" | "secundario" | "perigo", desabilitado? })`
  - `Campo({ rotulo, valor, onChangeText, erro?, teclado?: "default" | "decimal-pad", placeholder? })`
  - `Seletor<T extends string>({ rotulo, valor, opcoes: { valor: T; texto: string }[], onChange, erro? })` (abre `Modal` com lista)
  - `Chips<T extends string>({ opcoes, valor, onChange })`
  - `Cartao({ children })`
  - `FolhaAcoes({ visivel, acoes: { texto: string; onPress: () => void; perigo?: boolean }[], onFechar })`
  - `SeletorMes({ periodo: Periodo, onChange })` (setas ±1, nome do mês e ano, "Hoje" fora do mês atual)
  - `SeletorData({ rotulo, valor, onChange, erro? })` (`valor` texto `YYYY-MM-DD`)
  - `confirmar(titulo: string, mensagem: string, rotuloConfirmar: string): Promise<boolean>` (`Alert.alert`)

- [ ] **Step 1: Instalar**

Run: `npx expo install @react-native-community/datetimepicker @expo/vector-icons`

- [ ] **Step 2: Tema**

`app/_layout.tsx` aplica `setColorScheme(dados.config.tema === "escuro" ? "dark" : "light")` (de `nativewind`) quando `dados` carrega ou o tema muda; `criarDadosNovos` usa `Appearance.getColorScheme() === "dark" ? "escuro" : "claro"`; `app/(tabs)/mais.tsx` tem os links Categorias e Configurações e um seletor Claro/Escuro que chama `atualizarConfig({ tema })`.

- [ ] **Step 3: Abas e componentes**

`app/(tabs)/_layout.tsx` com 4 abas (Início, Transações, Contas, Mais) e ícones Ionicons; componentes conforme as props acima, todos com classes `dark:`. As telas de Início, Transações e Contas começam como placeholders.

- [ ] **Step 4: Verificar**

Run: `npx tsc --noEmit -p . && npx expo export --platform android`
Expected: sem erros. Remover `dist/` depois.

---

### Task 10: Tela Início (Dashboard)

**Files:**
- Create: `src/components/dashboard/{saldo-corrente,receitas-despesas,resumo-do-mes,proximas,top-categorias}.tsx`
- Modify: `app/(tabs)/index.tsx`

**Interfaces:**
- Consumes: `totaisDoMes`, `variacaoPercentual`, `resumoMensal`, `proximasTransacoes`, `topCategoriasDespesa` (Task 3); `saldoCorrenteAte`, `saldoCorrenteAntesDoMes`, `variacaoSaldo` (Fase 0); `SeletorMes`, `Cartao` (Task 9); `editarTransacao` da store.

- [ ] **Step 1: Montar a tela**

`ScrollView` com `SeletorMes` (estado `Periodo`, inicia no mês de `hojeISO()`) e os 5 cards na ordem do web. Regras de exibição (do web): Saldo mostra `+` e verde se `>= 0`; variação vs mês anterior só aparece se não for 0; com base ~0 mostra `|diferença|` em moeda em vez de percentual; Receitas vs Despesas mostra "% da receita" guardado com 1 casa, variação de receitas verde quando sobe e de despesas verde quando desce; Resumo Mensal mostra transações, média/dia, maior transação e % de economia (ícone/cor por sinal); Próximas lista até 5 com botão "Efetivar" que chama `editarTransacao(id, { confirmada: true })` e link para a aba Transações; Top Categorias com 3 barras (`View` com largura em %) e "Nenhuma despesa no mês" quando vazio.

- [ ] **Step 2: Verificar**

Run: `npx tsc --noEmit -p . && npx expo export --platform android`
Expected: sem erros; `npm test` verde.

---

### Task 11: Tela Transações (lista e filtros)

**Files:**
- Create: `src/components/transacoes/{filtros,item-transacao}.tsx`
- Modify: `app/(tabs)/transacoes.tsx`

**Interfaces:**
- Consumes: `montarExtrato`, `FiltrosTransacao` (Task 4); `excluirSomenteEsta`, `excluirEstaEAsSeguintes` (Task 6); `substituirTransacoes` (Task 8); `SeletorMes`, `Seletor`, `Chips`, `Campo`, `SeletorData`, `FolhaAcoes`, `confirmar` (Task 9); `primeiroDia`, `ultimoDia` (Task 1).

- [ ] **Step 1: Montar a tela**

`SectionList` (uma seção por `DiaExtrato`) sobre `useMemo(() => montarExtrato(...))`; cabeçalho da seção com data `dd/mm/aaaa`, "Início" e, se `temPendente`, "Efetivado"; rodapé "Saldo do dia"; rodapé geral "Saldo final — projetado" (e "Efetivado" quando diferente). Filtros em painel recolhível (busca, tipo em `Chips`, categoria, conta, período); ao trocar o mês só `dataInicio`/`dataFim` são reescritas; "Limpar filtros" volta ao mês de hoje (via `hojeISO()`). Sem contas: botão "Nova" desabilitado e aviso com ação para a aba Contas. Contador "n transação(ões)" e vazio "Nenhuma transação encontrada".

- [ ] **Step 2: Itens e ações**

`ItemTransacao`: ícone (recorrente/personalizado vs R/D), descrição, selo `a/b` se parcelado, selo "Efetivada", categoria, "banco (Tipo)", valor com sinal. Toque abre `FolhaAcoes`: "Efetivar" (só pendente), "Editar" (vai para `/transacoes/{id}`), "Excluir". Exclusão: sem `grupoParcelaId` → `confirmar`; com grupo → `Alert` com "Cancelar", "Só esta", "Todas as seguintes" (texto neutro "grupo", não "recorrente"), aplicando as funções da Task 6 por `substituirTransacoes`.

- [ ] **Step 3: Verificar**

Run: `npx tsc --noEmit -p . && npx expo export --platform android`
Expected: sem erros; `npm test` verde.

---

### Task 12: Formulário de transação (nova e editar)

**Files:**
- Create: `src/components/transacoes/formulario.tsx`, `app/transacoes/nova.tsx`, `app/transacoes/[id].tsx`
- Modify: `app/_layout.tsx` (registrar as duas telas no `Stack`)

**Interfaces:**
- Consumes: `validarTransacao`, `valorDigitado` (Task 5); `aplicarEdicao`, `exigeEscopo`, `DadosFormTransacao` (Task 6); `adicionarTransacao`, `adicionarTransacoesRecorrentes`, `substituirTransacoes` (Task 8); componentes da Task 9; `hojeISO`.
- Produces: `Formulario({ inicial?: Transacao; onSalvar: (dados: DadosFormTransacao) => Promise<void> })`.

- [ ] **Step 1: Formulário**

Campos: tipo (`Chips` Receita/Despesa; trocar tipo reseta `categoriaId` se a atual não serve), descrição, valor (`Campo` decimal; rótulo "Valor da parcela" se parcelado), data (`SeletorData`, padrão hoje), categoria (só `tipo === tipo || "ambos"`, sem as 4 de `SUBTIPO_IDS`), subtipo (só se categoria Alimentação, opções Nenhum + as 4 de `SUBTIPO_IDS`), conta (todas, "banco (Tipo)"), recorrência (Única, Recorrente (mensal), Recorrente (personalizado), Parcelado), parcela atual/total (parcelado), intervalo em dias (personalizado), "Efetivada" (`Switch`, só tipo Única). Erros de `validarTransacao` abaixo de cada campo; botão "Cadastrar transação" / "Salvar alterações" desabilitado enquanto salva. `cartaoId` do `inicial` é mantido.

- [ ] **Step 2: Nova**

`Única` → `adicionarTransacao({ ...dados, grupoParcelaId: null })`; demais → `adicionarTransacoesRecorrentes`. Em erro de gravação mostra `Alert` "Não foi possível salvar" e fica na tela; em sucesso volta para a lista.

- [ ] **Step 3: Editar**

Id inexistente → "Transação não encontrada". Ao salvar: se `exigeEscopo` pergunta com `Alert` ("Cancelar", "Só esta", "Todas as seguintes"); em seguida `substituirTransacoes(aplicarEdicao(...))`. Erros viram `Alert` "Suas alterações não foram persistidas.".

- [ ] **Step 4: Verificar**

Run: `npx tsc --noEmit -p . && npx expo export --platform android`
Expected: sem erros; `npm test` verde.

---

### Task 13: Tela Contas

**Files:**
- Create: `src/components/contas/{cartao-conta,formulario-conta}.tsx`
- Modify: `app/(tabs)/contas.tsx`

**Interfaces:**
- Consumes: `saldoContaAte`, `saldoContaDoMes` (Task 1); `validarConta`, `valorDigitado` (Task 5); `adicionarConta`, `editarConta`, `excluirConta` (Task 8); componentes da Task 9.

- [ ] **Step 1: Montar a tela**

Lista de contas com banco, tipo (Corrente, Poupança, Investimento, "Ticket (Mercado)"), "Saldo hoje" e "Saldo do mês" (verde se `>= 0`, vermelho se negativo). Botão "Nova conta" abre `Modal` com `formulario-conta` (banco, saldo inicial, tipo em `Chips`; erros da `validarConta`). Menu `FolhaAcoes`: Editar, Excluir.

- [ ] **Step 2: Exclusão**

`confirmar("Excluir conta", ...)` com a contagem: "Esta conta tem N transações; todas serão removidas." (N = 0 usa o texto genérico). Confirmando chama `excluirConta` (que remove as transações) e trata erro com `Alert`.

- [ ] **Step 3: Verificar**

Run: `npx tsc --noEmit -p . && npx expo export --platform android`
Expected: sem erros; `npm test` verde.

---

### Task 14: Tela Categorias

**Files:**
- Create: `app/categorias.tsx`, `src/components/categorias/{cartao-categoria,formulario-categoria}.tsx`
- Modify: `app/_layout.tsx` (registrar a rota), `app/(tabs)/mais.tsx` (link)

**Interfaces:**
- Consumes: `contarTransacoesDaCategoria`, `categoriaEmUso`, `ehCategoriaPadrao` (Task 7); `validarCategoria` (Task 5); `adicionarCategoria`, `editarCategoria`, `excluirCategoria` (Task 8); componentes da Task 9.

- [ ] **Step 1: Montar a tela**

Lista com bolinha na cor da categoria, nome e "{Receita|Despesa|Ambos} · {n} transação(ões)". Formulário: nome, cor (10 swatches: `#EF4444 #F97316 #EAB308 #22C55E #06B6D4 #3B82F6 #6366F1 #8B5CF6 #EC4899 #6B7280`, padrão `#3B82F6`), tipo (Receita/Despesa/Ambos, padrão Ambos); nova categoria recebe `icone: "Circle"`; editar preserva o `icone`.

- [ ] **Step 2: Exclusão**

Padrão: sem opção "Excluir". Em uso (`categoriaEmUso`): `Alert` "Não é possível excluir uma categoria com transações vinculadas." Livre: `confirmar` e `excluirCategoria`.

- [ ] **Step 3: Verificar**

Run: `npx tsc --noEmit -p . && npx expo export --platform android`
Expected: sem erros; `npm test` verde.

---

### Task 15: Paridade do Dashboard e fechamento do MVP

**Files:**
- Create: `scripts/dashboard.ts`

**Interfaces:**
- Consumes: `parseBackup`, `totaisDoMes`, `resumoMensal`, `saldoCorrenteAte`, `saldoContaAte`, `Periodo`.

- [ ] **Step 1: Script**

`scripts/dashboard.ts <arquivo.json> [mes 1-12] [ano]` imprime, para o mês pedido (padrão: o de hoje), os números que as telas mostram (saldo corrente hoje, receitas, despesas, guardado, resumo mensal, saldo de cada conta) e, ao lado, os mesmos totais pela regra antiga do web (`new Date(t.data)` mês local) listando cada transação em que as duas regras discordam.
Run: `npx tsx scripts/dashboard.ts data/fintrack.json`
Expected: saldos iguais aos da Fase 0 (`1461.76`, `0.00`, `99.23`); qualquer discordância listada é de lançamento no dia 1º ou no último dia do mês.

- [ ] **Step 2: Suíte e build**

Run: `npm test && npx tsc --noEmit -p . && npx expo export --platform android`
Expected: tudo verde; remover `dist/`.

- [ ] **Step 3: Verificação no aparelho (manual, usuário)**

Gerar o APK (`npx eas-cli build -p android --profile preview`), importar o `fintrack.json` e conferir: os saldos das contas e o do Dashboard batem com o script; criar uma despesa **parcelada** em 31/01 e ver 31/01, 28/02, 31/03; editar "Todas as seguintes" mudando o valor; excluir "Todas as seguintes" de uma parcela do meio; criar/editar/excluir conta e categoria; tema claro/escuro; fechar e reabrir o app sem perder nada.
Expected: o MVP está pronto quando todos os itens passam (critério Q21).

- [ ] **Step 4: Deixar na working tree**

Sem commit: o usuário revisa e commita. O `web-legacy/` só é removido depois da validação do MVP.
