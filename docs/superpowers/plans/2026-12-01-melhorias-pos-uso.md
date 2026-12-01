# Melhorias pós-uso do FinTrack Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Corrigir bugs de uso, evoluir jiu-jitsu, ligar Mercado às Despesas e animar o tanque do carro, mantendo a exportação completa.

**Architecture:** Regras puras novas em `src/lib/*.ts` com teste vitest ao lado, telas finas em `app/` e `src/components/`. Estado continua um JSON em MMKV (`DadosApp`); todo campo novo passa por `parseBackup`.

**Tech Stack:** Expo/React Native, TypeScript, zustand, react-native-mmkv, react-native-svg, vitest (`npx vitest run <arquivo>`).

**Spec:** `docs/superpowers/specs/2026-12-01-melhorias-pos-uso-design.md` (vocabulário em `GLOSSARY.md`, ADRs 0005 e 0006).

## Global Constraints

- Comentários com no máximo 2 linhas, só para o que o código não mostra; JSDoc curto só em funções exportadas.
- Sem teste unitário de repositório (`storage.ts`); testar só funções puras, incluindo `parseBackup`.
- Rodar testes com `npx vitest run <arquivo> --pool=vmThreads`; os pools padrão falham neste ambiente com "Cannot read properties of undefined (reading 'config')".
- Nenhum comando git por conta própria e nenhum commit: ao fim de cada task as alterações ficam na working tree para a usuária revisar e commitar.
- Todo campo novo salvo entra em `DadosApp`/tipos, em `parseBackup` (`src/lib/backup.ts`) e no teste de ida e volta da Task 17.
- Textos de tela em português; "Departamento" só no código e no glossário, a tela diz "Categoria".
- Vocabulário do `GLOSSARY.md` (Confirmada, Próxima Transação, Finalizei, Finalizaram, Ciclo do Tanque, Sobra).

## Review Focus

- Confirmar uma recorrente com data em outro mês: a ocorrência muda de mês e as irmãs da série não mudam (Task 5).
- Dados antigos de jiu-jitsu com `contencao` e listas por posição: migram sem perder contagem (Task 6, 7).
- Despesa ligada editada no Extrato com valor travado, e excluída: a compra acompanha (Task 12).
- Abastecimento só com valor e litros, ou só valor e preço; valor zero ou litros zero não geram divisão por zero (Task 14).
- Produto com uma única compra, ou compras no mesmo dia: sem ciclo, sem divisão por zero e sem aviso (Task 10).

---

## Fase 1: Correções rápidas

### Task 1: Rótulos do radar sem corte

**Files:**
- Modify: `src/components/jiujitsu/radar.tsx` (`MARGEM_ROTULO`, `abreviar`, rótulos)
- Modify: `src/lib/radar.ts`; Test: `src/lib/radar.test.ts`

**Interfaces:**
- Produces: `quebrarRotulo(texto: string, maxPorLinha: number): string[]` em `src/lib/radar.ts` (no máximo 2 linhas, reticências na 2ª se passar).

- [ ] **Step 1: Teste** `quebrarRotulo("Guarda fechada", 10)` retorna `["Guarda", "fechada"]`; `quebrarRotulo("Passagem", 10)` retorna `["Passagem"]`; `quebrarRotulo("Armlock de costas invertido", 10)` retorna 2 linhas e a 2ª termina em `…`.
- [ ] **Step 2:** `npx vitest run src/lib/radar.test.ts` falha.
- [ ] **Step 3:** Implementar `quebrarRotulo` quebrando em espaços.
- [ ] **Step 4:** Em `radar.tsx`, subir `MARGEM_ROTULO` de 44 para 72, desenhar cada rótulo com `quebrarRotulo(rotulo, 10)` em `tspan`s de 12 px de altura, e manter o `textAnchor` atual.
- [ ] **Step 5:** `npx vitest run src/lib/radar.test.ts` passa; conferir no app (aba Geral e uma aba de Tipo) que nenhum rótulo toca a borda.

### Task 2: Previsto no Fim do Mês

**Files:**
- Modify: `src/lib/saldos.ts:65-70`, `src/components/contas/cartao-conta.tsx:55-60`, `app/contas.tsx:89-90`
- Test: `src/lib/saldos.test.ts:98-108`

**Interfaces:**
- Produces: `saldoPrevistoFimDoMes(conta: Conta, transacoes: Transacao[], p: Periodo): number` substituindo `saldoContaDoMes`.

- [ ] **Step 1: Teste** com conta de saldo inicial 1000: confirmada de outubro −50, pendente de outubro −10 (ignorada), confirmada de novembro +200, pendente de novembro −30; para novembro o resultado é `1000 − 50 + 200 − 30 = 1120`.
- [ ] **Step 2:** `npx vitest run src/lib/saldos.test.ts` falha.
- [ ] **Step 3:** Implementar: saldo inicial + confirmadas com `data.slice(0,7) < mês` + todas com `doMes(t.data, p)`. Remover `saldoContaDoMes` e o teste antigo.
- [ ] **Step 4:** No cartão, trocar o rótulo "Saldo do mês" por "Previsto no fim do mês" e usar a função nova.
- [ ] **Step 5:** `npx vitest run src/lib/saldos.test.ts` passa.

### Task 3: Próximas transações (limite 3)

**Files:**
- Modify: `src/lib/resumo-mensal.ts:59-70`
- Test: `src/lib/resumo-mensal.test.ts:75-96`

**Interfaces:**
- Produces: `proximasTransacoes(transacoes, p, hoje, limite = 3)`; o filtro por mês exibido e por `data >= hoje` no mês atual não muda (a usuária confirmou que a lista aparecia).

- [ ] **Step 1: Teste** com 7 pendentes retorna só as 3 primeiras por data.
- [ ] **Step 2:** `npx vitest run src/lib/resumo-mensal.test.ts --pool=vmThreads` falha.
- [ ] **Step 3:** Trocar o padrão de `limite` de 5 para 3.
- [ ] **Step 4:** O mesmo comando passa.

### Task 4: Calculadora no campo valor

**Files:**
- Create: `src/lib/calculadora.ts`, `src/components/transacoes/calculadora-valor.tsx`
- Modify: `src/components/transacoes/formulario.tsx:171-185`
- Test: `src/lib/calculadora.test.ts`

**Interfaces:**
- Produces: `avaliarExpressao(texto: string): number | null` (aceita `+ - × ÷ * /`, vírgula decimal, sem `eval`; null se inválida ou divisão por zero) e `<CalculadoraValor aberto onFechar onUsar={(valor: number) => void} />`.

- [ ] **Step 1: Testes** `avaliarExpressao("12,5+8×2")` = 28,5; `("100÷4-5")` = 20; `("10÷0")` = null; `("")` = null; `("2+")` = null.
- [ ] **Step 2:** `npx vitest run src/lib/calculadora.test.ts` falha.
- [ ] **Step 3:** Implementar parser com precedência de `× ÷` sobre `+ −`.
- [ ] **Step 4:** Componente de teclado em modal (`ModalFormulario`); botão ao lado do campo valor chama `onUsar` e preenche o campo com `valorDigitado`.
- [ ] **Step 5:** `npx vitest run src/lib/calculadora.test.ts` passa; testar no app preenchendo o valor.

### Task 5: Folha de confirmação (valor e data)

**Files:**
- Create: `src/lib/confirmacao.ts`, `src/components/transacoes/folha-confirmar.tsx`
- Modify: `src/components/carro/use-efetivar.tsx`, `src/components/carro/folha-combustivel.tsx`
- Test: `src/lib/confirmacao.test.ts`

**Interfaces:**
- Produces: `montarConfirmacao(t: Transacao, entrada: { valor: number; data: string; litros?: number; kmRodados?: number }): Partial<Transacao>` (sempre `confirmada: true`, só inclui `litros`/`kmRodados` para combustível); `useEfetivar` abre `FolhaConfirmar` para toda transação, chamando `editarTransacao(id, patch)` só para aquele `id`.

- [ ] **Step 1: Testes** `montarConfirmacao(t, {valor: 120, data: "2026-12-01"})` devolve `{confirmada: true, valor: 120, data: "2026-12-01"}`; combustível com litros 30 e km 400 inclui os dois; valor ≤ 0 é rejeitado (a folha não habilita "Confirmar").
- [ ] **Step 2:** `npx vitest run src/lib/confirmacao.test.ts` falha.
- [ ] **Step 3:** Implementar `montarConfirmacao`.
- [ ] **Step 4:** `FolhaConfirmar` pré-preenche valor previsto e data de hoje; para combustível sem litros/km mostra os campos de `FolhaCombustivel` na mesma folha e essa folha antiga é removida.
- [ ] **Step 5:** Garantir (com teste em `src/lib/edicao-transacao.test.ts` se a função for tocada) que confirmar uma parcela com data de outro mês não altera as outras do `grupoParcelaId`.
- [ ] **Step 6:** `npx vitest run src/lib` passa.

---

## Fase 2: Jiu-jitsu

### Task 6: Tipos Controle, Chamada para guarda e Queda

**Files:**
- Modify: `src/types/index.ts:40` (`TipoTecnica`), `src/lib/jiujitsu.ts:4-12`, `src/lib/backup.ts:92-119`, `src/components/jiujitsu/folha-tecnica.tsx`
- Test: `src/lib/jiujitsu.test.ts`, `src/lib/backup.test.ts`

**Interfaces:**
- Produces: `TipoTecnica = "chamada_guarda" | "guarda" | "passagem" | "controle" | "raspagem" | "queda" | "finalizacao"`; `TIPOS_TECNICA` nessa ordem; `ROTULOS_TIPO_TECNICA` com "Chamada para guarda", "Controle", "Queda".

- [ ] **Step 1: Testes** `eixosGeral` de uma lista com um item de cada Tipo tem 7 eixos; `parseBackup` de uma técnica `{tipo: "contencao"}` devolve `tipo: "controle"`.
- [ ] **Step 2:** `npx vitest run src/lib/jiujitsu.test.ts src/lib/backup.test.ts` falha.
- [ ] **Step 3:** Atualizar tipo, constantes e rótulos; em `normalizarTecnicas` mapear `contencao` para `controle` antes de validar o Tipo.
- [ ] **Step 4:** Seletor de Tipo em `folha-tecnica.tsx` lista os 7.
- [ ] **Step 5:** Testes passam.

### Task 7: Contadores Finalizei e Finalizaram

**Files:**
- Modify: `src/types/index.ts:42-56`, `src/lib/jiujitsu.ts:36-95`, `src/lib/backup.ts:81-119`
- Test: `src/lib/jiujitsu.test.ts`, `src/lib/backup.test.ts`

**Interfaces:**
- Produces: `Tecnica.finalizei?: number`, `Tecnica.finalizaram?: number` (inteiros ≥ 1, ausentes quando 0); `somarContador(t: Tecnica, campo: "finalizei" | "finalizaram", delta: 1 | -1): Tecnica` (nunca abaixo de 0, remove o campo em 0); `trocaApagaContadores(t: Tecnica, novoTipo: TipoTecnica): boolean` (true se `t.tipo === "finalizacao"`, `novoTipo !== "finalizacao"` e algum contador > 0). Removem-se `LinhaFinalizacao`, `somarLinha`, `usosDaFinalizacao`, `totaisDaFinalizacao`, `trocaApagaListas` e o retorno `"em-uso"` de `substituirTecnica`/`removerTecnica`.
- Produces: migração em `parseBackup`: para cada técnica de outro Tipo com `finalizacoesSofridas`/`finalizacoesAplicadas`, soma `vezes` na Finalização citada (`finalizaram` e `finalizei`) e descarta as listas.

- [ ] **Step 1: Testes** `somarContador` com `+1` em técnica sem contador dá `finalizei: 1`; `-1` em 0 mantém sem campo; `trocaApagaContadores` true/false nos casos acima; migração: Finalização "armlock" citada em duas técnicas com 2 e 3 `finalizacoesSofridas` vira `finalizaram: 5` e nenhuma técnica mantém as listas.
- [ ] **Step 2:** `npx vitest run src/lib/jiujitsu.test.ts src/lib/backup.test.ts` falha.
- [ ] **Step 3:** Implementar as funções, remover as antigas, simplificar `montar`, e preservar `finalizei`/`finalizaram` apenas em técnicas do Tipo Finalização em `normalizarTecnicas`.
- [ ] **Step 4:** Testes passam.

### Task 8: Tela da Finalização com os dois contadores

**Files:**
- Modify: `src/components/jiujitsu/folha-tecnica.tsx` (remover `Secao` das listas e `somarLinha`), `app/jiujitsu.tsx`, `src/stores/useFinanceStore.ts` (ação de técnica)

**Interfaces:**
- Consumes: `somarContador`, `trocaApagaContadores` (Task 7).

- [ ] **Step 1:** Para técnica do Tipo Finalização, mostrar "Finalizei" e "Finalizaram" com o número, botão "+1" e botão "desfazer" pequeno em cada um; as listas por posição somem das outras técnicas.
- [ ] **Step 2:** Ao trocar o Tipo de uma Finalização com contadores, `Alert` de confirmação ("Os contadores serão apagados") antes de salvar.
- [ ] **Step 3:** `npx vitest run src/lib` e conferir no app que o contador persiste ao reabrir.

### Task 9: Radar das Finalizações

**Files:**
- Modify: `src/lib/jiujitsu.ts`, `src/components/jiujitsu/radar.tsx`, `app/jiujitsu.tsx`
- Test: `src/lib/jiujitsu.test.ts`

**Interfaces:**
- Produces: `eixosFinalizacoes(tecnicas: Tecnica[]): { eixos: { id: string; rotulo: string }[]; finalizei: number[]; finalizaram: number[]; maximo: number } | null` (até 8 Finalizações pela maior soma de contadores, ordem alfabética; null se menos de 3 com contador > 0).
- Produces: `<Radar series={{ valores: number[]; cor: string }[]} eixos maximo />`; chamadas atuais passam uma série com `maximo = CONFIANCA_MAXIMA`.

- [ ] **Step 1: Testes** com 9 Finalizações com contadores: retorna 8, as de menor soma ficam fora; com 2 retorna null; `maximo` é o maior contador entre as duas séries.
- [ ] **Step 2:** `npx vitest run src/lib/jiujitsu.test.ts` falha.
- [ ] **Step 3:** Implementar `eixosFinalizacoes`; generalizar `Radar` para N séries (verde para Finalizei, vermelho para Finalizaram, cores do tema).
- [ ] **Step 4:** Aba "Placar" em `app/jiujitsu.tsx` (não "Finalizações", para não confundir com o chip do Tipo), com lista quando `eixosFinalizacoes` devolve null.
- [ ] **Step 5:** Testes passam; conferir no app.

---

## Fase 3: Mercado

### Task 10: Departamento do Produto, import e instruções da IA

**Files:**
- Create: `src/lib/departamentos-mercado.ts`
- Modify: `src/types/index.ts:144` (`ProdutoMercado.departamentoId?: string`), `src/lib/backup.ts:58-61`, `src/lib/mercado-importacao.ts:132-251`, `src/lib/mercado-produtos.ts:193`, `app/mercado/compra.tsx`, `app/mercado/produtos.tsx`
- Test: `src/lib/departamentos-mercado.test.ts`, `src/lib/mercado-importacao.test.ts`, `src/lib/backup.test.ts`

**Interfaces:**
- Produces: `DEPARTAMENTOS_MERCADO: { id: string; rotulo: string }[]` (as 12 do spec, ids em kebab-case) e `departamentoValido(id: unknown): id is string`.
- Consumes/Changes: `LinhaEntradaMercado.categoria?: string` (id ou rótulo vindo do JSON); `resolverProdutos` grava `departamentoId` só em produto novo ou sem departamento (catálogo prevalece).

- [ ] **Step 1: Testes** `departamentoValido("limpeza")` true e `("xyz")` false; `lerImportacaoJson` aceita `categoria: "Limpeza"` e JSON sem `categoria`; produto existente com departamento não é sobrescrito pela IA; `gerarInstrucoesIA([])` contém os 12 rótulos; `parseBackup` preserva `departamentoId` do produto.
- [ ] **Step 2:** `npx vitest run src/lib/departamentos-mercado.test.ts src/lib/mercado-importacao.test.ts src/lib/backup.test.ts` falha.
- [ ] **Step 3:** Implementar lista, tipo, normalização (`normalizarProduto` passa a carregar `departamentoId` válido), campo no import e texto das instruções.
- [ ] **Step 4:** Seletor "Categoria" opcional por item no formulário de compra e na tela de produtos.
- [ ] **Step 5:** Testes passam.

### Task 11: Gráficos do Mercado

**Files:**
- Create: `src/lib/mercado-graficos.ts`, `src/components/mercado/grafico-gasto-dia.tsx`, `src/components/mercado/grafico-departamentos.tsx`
- Modify: `app/(tabs)/mercado.tsx`
- Test: `src/lib/mercado-graficos.test.ts`

**Interfaces:**
- Produces: `gastoPorDia(compras: CompraMercado[], p: Periodo): { dia: number; valor: number }[]` (todos os dias do mês, 0 sem compra; total da compra distribuído no dia da compra); `gastoPorDepartamento(compras: CompraMercado[], produtos: ProdutoMercado[], p: Periodo): { departamentoId: string | null; rotulo: string; valor: number; percentual: number }[]` (ordenado por valor; sem departamento vira "Sem categoria").

- [ ] **Step 1: Testes** duas compras no dia 5 somam no dia 5; compra de outro mês é ignorada; item sem departamento cai em "Sem categoria"; percentuais somam 100 com tolerância 0,01.
- [ ] **Step 2:** `npx vitest run src/lib/mercado-graficos.test.ts` falha.
- [ ] **Step 3:** Implementar as duas funções; valor do item = `quantidade * precoPorEmbalagem`, taxas e descontos fora do departamento.
- [ ] **Step 4:** Componentes de barras em `react-native-svg` com `useCores()`, ligados à aba Mercado com seletor de mês.
- [ ] **Step 5:** Testes passam.

### Task 12: Compra de Mercado gera Despesa ligada

**Files:**
- Modify: `src/types/index.ts` (`Transacao.compraMercadoId?: string`), `src/lib/backup.ts`, `src/lib/mercado-compras.ts:266`, `src/stores/useFinanceStore.ts:853-885`, `app/mercado/compra.tsx`, `app/mercado/importar.tsx`, `src/components/transacoes/formulario.tsx`, `app/transacoes/[id].tsx`
- Create: `src/lib/mercado-despesa.ts`; Test: `src/lib/mercado-despesa.test.ts`

**Interfaces:**
- Produces: `montarDespesaDaCompra(compra: CompraMercado, opcoes: { contaId: string; cartaoId: string | null; categoriaId: string; confirmada: boolean }): Omit<Transacao, "id" | "criadoEm">` (valor = `calcularTotalCompra`, descrição `Compra de mercado (iFood|Presencial|Outra)`, `compraMercadoId = compra.id`); `sincronizarDespesa(t: Transacao, compra: CompraMercado): Transacao` (atualiza valor e data); ações do store `salvarCompraComDespesa`, `atualizarCompraComDespesa`, `excluirCompraComDespesa`; `excluirDespesaDeCompra(id, { excluirCompra: boolean })`.

- [ ] **Step 1: Testes** compra de 2 itens (2 × 10, 1 × 5) com taxa 8 e desconto 3 gera despesa `valor: 30`, `tipo: "despesa"`, `compraMercadoId` igual ao id; `sincronizarDespesa` com a compra alterada muda valor e data e preserva conta e categoria.
- [ ] **Step 2:** `npx vitest run src/lib/mercado-despesa.test.ts` falha.
- [ ] **Step 3:** Implementar as funções puras.
- [ ] **Step 4:** Formulário de compra ganha conta (última usada), cartão opcional, categoria (Alimentação padrão), switch Confirmada (ligado); a data da compra é a da despesa. Import (`importar.tsx`) ganha seletor de conta e switch Confirmada.
- [ ] **Step 5:** Em `formulario.tsx`, transação com `compraMercadoId` mostra o valor travado e o atalho "Editar itens da compra"; excluir pergunta se exclui a compra também; excluir a compra pela aba Mercado exclui a despesa.
- [ ] **Step 6:** `parseBackup` preserva `compraMercadoId` (já passa por spread; cobrir com teste na Task 17); `npx vitest run src/lib` passa.

### Task 13: Sobra, duração e aviso de reposição

**Files:**
- Create: `src/lib/mercado-estoque.ts`, `src/components/mercado/resumo-estoque.tsx`
- Modify: `src/types/index.ts:155` (`ItemMercado.sobra?: number`), `src/lib/backup.ts:36-49`, `app/mercado/compra.tsx`, `app/mercado/[chave].tsx`, `src/lib/lembretes.ts`
- Test: `src/lib/mercado-estoque.test.ts`

**Interfaces:**
- Produces: `ciclosDoProduto(compras: CompraMercado[], produtoId: string): CicloProduto[]` com `CicloProduto = { inicio: string; fim: string; comprado: number; sobraInicial: number; sobraFinal: number; dias: number; consumido: number; consumoPorDia: number; duracaoDias: number }`, em que `consumido = sobraInicial + comprado − sobraFinal`, `consumoPorDia = consumido / dias` e `duracaoDias = (sobraInicial + comprado) / consumoPorDia`; `sugerirQuantidade(ciclo: CicloProduto, sobraAtual: number): number` (`max(0, ceil(consumido − sobraAtual))`); `diasRestantes(ciclo: CicloProduto, hoje: string): number` e `devePedirReposicao(ciclo: CicloProduto, hoje: string): boolean` (true quando restar ≤ 10% de `duracaoDias`, só com ≥ 1 ciclo completo).

- [ ] **Step 1: Testes** tapioca: compra de 8 em 01/11 sem sobra e compra em 27/11 com sobra 2 e quantidade 7 gera `consumido: 6`, `dias: 26`, `consumoPorDia ≈ 0,2308`; `sugerirQuantidade` com sobra atual 2 e `consumido` 6 devolve 4; produto com uma compra só devolve `[]`; duas compras no mesmo dia (`dias: 0`) não geram ciclo; consumo ≤ 0 não gera aviso.
- [ ] **Step 2:** `npx vitest run src/lib/mercado-estoque.test.ts` falha.
- [ ] **Step 3:** Implementar as funções acima, ignorando ciclos com `dias <= 0` ou `consumido <= 0`.
- [ ] **Step 4:** No formulário de compra, para produto já comprado, campo "Quanto ainda tinha em casa?" com 0 por padrão, salvo em `sobra`; no detalhe do produto, mostrar "Comprou N, durou D dias, sobraram S" e a sugestão. Validar a fórmula de sugestão com a usuária antes de fechar a task: o exemplo dela (8 comprados, sobram 2, compra 7) não é igual à fórmula acima.
- [ ] **Step 5:** Aviso no cartão do produto e notificação local em `lembretes.ts` quando `devePedirReposicao`.
- [ ] **Step 6:** `parseBackup` preserva `sobra` em item válido (teste na Task 17); testes passam.

---

## Fase 4: Carro

### Task 14: Valor, litros e preço por litro

**Files:**
- Create: `src/lib/abastecimento.ts`
- Modify: `src/types/index.ts:30` (`Transacao.precoPorLitro?: number`), `src/lib/backup.ts:121-128`, `src/lib/carro.ts:45-66`, `src/components/transacoes/formulario.tsx:208-217`, `src/components/transacoes/folha-confirmar.tsx`
- Test: `src/lib/abastecimento.test.ts`

**Interfaces:**
- Produces: `deduzirAbastecimento(e: { valor?: number; litros?: number; precoPorLitro?: number }): { valor: number; litros: number; precoPorLitro: number } | null` (null com menos de 2 valores positivos; com os 3, valor prevalece e o preço é recalculado).

- [ ] **Step 1: Testes** valor 200 e litros 40 dão preço 5; valor 200 e preço 5 dão litros 40; litros 40 e preço 5 dão valor 200; os 3 com preço inconsistente mantêm o valor e recalculam o preço; só um valor devolve null; litros 0 devolve null.
- [ ] **Step 2:** `npx vitest run src/lib/abastecimento.test.ts` falha.
- [ ] **Step 3:** Implementar; `normalizarTransacao` preserva `precoPorLitro` positivo; `listarAbastecimentos` usa `precoPorLitro` guardado quando existir.
- [ ] **Step 4:** Formulário e `FolhaConfirmar` (que substituiu a `FolhaCombustivel` na Task 5) com os 3 campos, atualizando o terceiro ao preencher dois.
- [ ] **Step 5:** Testes passam.

### Task 15: Ciclos do tanque e leitura de km

**Files:**
- Modify: `src/lib/carro.ts`, `src/types/index.ts` (`Transacao.foraDaReserva?: boolean`, `Config.leituraKm?: { data: string; km: number }`), `src/lib/backup.ts:130-138`, `src/components/carro/folha-combustivel.tsx`, `app/carro.tsx`
- Test: `src/lib/carro.test.ts`

**Interfaces:**
- Produces: `ciclosDoTanque(transacoes: Transacao[]): { data: string; dias: number; km: number; ignorado: boolean }[]` (um ciclo por abastecimento confirmado a partir do segundo; `dias` pela diferença de datas; `ignorado = foraDaReserva === true`); `referenciaDoTanque(ciclos: ReturnType<typeof ciclosDoTanque>): { dias: number; km: number } | null` (média dos últimos 3 não ignorados; null sem nenhum); `nivelDoTanque(ref: { dias: number; km: number }, atual: { dias: number; km: number }): { fracao: number; estado: "normal" | "atencao" | "reserva" }` (`fracao = max(atual.dias/ref.dias, atual.km/ref.km)`; atenção ≥ 0,8; reserva ≥ 1).

- [ ] **Step 1: Testes** ciclos 14 d/120 km, 14 d/120 km, 12 d/100 km: referência 13,33 d e 113,33 km; ciclo com `foraDaReserva` fica fora da média; `nivelDoTanque` com 12 d e 70 km sobre 14 d/120 km dá `fracao ≈ 0,857` e `estado: "atencao"`; com 15 d dá `reserva`; sem ciclos `referenciaDoTanque` é null; `ref.dias` 0 não divide por zero.
- [ ] **Step 2:** `npx vitest run src/lib/carro.test.ts` falha.
- [ ] **Step 3:** Implementar as três funções.
- [ ] **Step 4:** Switch "Não foi perto da reserva" (desligado) na folha/formulário de combustível, gravando `foraDaReserva`; botão "Atualizar km" em `app/carro.tsx` gravando `config.leituraKm` (`km` = hodômetro parcial lido hoje).
- [ ] **Step 5:** `parseBackup` aceita `leituraKm` válido em `config` e `foraDaReserva` booleano; testes passam.

### Task 16: Animação interativa do tanque

**Files:**
- Create: `src/components/carro/tanque-animado.tsx`
- Modify: `app/carro.tsx`

**Interfaces:**
- Consumes: `referenciaDoTanque`, `nivelDoTanque`, `ciclosDoTanque`, `Config.leituraKm`.
- Produces: `<TanqueAnimado referencia atual />` com nível animado (`Animated` + `react-native-svg`), cor por estado (normal, atenção laranja, reserva vermelha), toque que mostra "X dias e Y km gastos, faltam A dias ou B km", e a mensagem "Registre mais um abastecimento com km" sem referência.

- [ ] **Step 1:** Construir o componente a partir das funções da Task 15, sem lógica de cálculo dentro dele.
- [ ] **Step 2:** Encaixar em `app/carro.tsx` acima do gráfico de consumo, passando `atual = { dias: diasEntre(ultimoAbastecimento.data, hoje), km: leituraKm.km }` (km 0 se não houver leitura posterior ao abastecimento).
- [ ] **Step 3:** Conferir no app os três estados com dados de teste e o toque.

---

## Fase 5: Exportação

### Task 17: Ida e volta completa do backup

**Files:**
- Modify: `src/lib/backup.test.ts`

- [ ] **Step 1: Teste** `parseBackup(JSON.stringify(dadosCompletos))` igual a `dadosCompletos`, com um `DadosApp` que preenche todos os campos novos: `departamentoId` em produto, `sobra` em item, `compraMercadoId` e `precoPorLitro` e `foraDaReserva` em transação, `finalizei`/`finalizaram` em técnica, `config.leituraKm`.
- [ ] **Step 2:** `npx vitest run src/lib/backup.test.ts`; corrigir `parseBackup` onde algum campo for perdido.
- [ ] **Step 3:** Conferir manualmente no app: "Exportar backup" em Configurações traz os campos novos e "Importar" devolve o mesmo estado.
- [ ] **Step 4:** Atualizar `GLOSSARY.md` e os ADRs só se alguma decisão mudou durante a implementação.

---

## Notas de execução da Fase 3

- Task 10: a linha de entrada usa `LinhaEntradaMercado.departamentoId` (o import converte `categoria` com `departamentoPorTexto`). `aplicarCatalogoNasLinhas` faz o catálogo prevalecer só no import; no formulário, escolher um departamento diferente atualiza o produto.
- Task 12: o vínculo é só `Transacao.compraMercadoId`. `alinharDatasDasCompras` roda no store em toda edição de transação, então a compra acompanha a data. A exclusão em lote não pergunta; só o Extrato individual pergunta (despesa ligada).
- Task 13: a interface final é `ciclosDoProduto`, `sugerirQuantidade`, `estoqueEstimado`, `devePedirReposicao` e `dataDoAvisoReposicao`. A sugestão ainda usa "consumido menos o que há em casa" (aguarda a usuária confirmar a fórmula). O lembrete (`repor-AAAA-MM-DD`) ignora aviso que passou há mais de 14 dias.
- Task 17 deve cobrir também `compraMercadoId`, `sobra` e `departamentoId` no teste de ida e volta.

## Notas de execução da Fase 4

- Task 14: `deduzirAbastecimento` arredonda litros e valor em 2 casas e o preço em 3. `montarConfirmacao` também deduz, então o preço por litro é guardado na confirmação.
- Task 15: o ciclo é calculado sobre `listarAbastecimentos` (exige Litros e Km); o primeiro abastecimento não gera ciclo. `foraDaReserva` fica no abastecimento que fecha o ciclo curto. O switch aparece no formulário e na folha de confirmar.
- Task 16: o tanque é desenhado com `Animated.View` (sem SVG); a lógica fica toda em `carro.ts`. O "Atualizar km" grava `config.leituraKm` com a data de hoje.
- Task 17 deve cobrir também `precoPorLitro`, `foraDaReserva` e `config.leituraKm` no teste de ida e volta.

## Notas de execução da Fase 5

- Task 17: `src/lib/backup-completo.test.ts` exporta e reimporta um `DadosApp` completo tipado, então coleção nova em `DadosApp` quebra a compilação até entrar na fixture. Campos opcionais aninhados novos precisam ser acrescentados à fixture à mão.
