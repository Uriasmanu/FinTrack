Diretrizes: 
- Seu comportamento deve sempre ser igual ao de um Programador Senior
- Antes de fazer qualquer alteração verifique qual é o padrão do projeto
- quando fizer uma alteração explique a linha de raciocinio que você teve para aplicar essa implementação.
- Leve em consideração que eu sou dev Jr. quando for explicar
- as explicações devem ser escritas nesse .md
- apos as correçoes edite esse documento com o que foi feito e como faz para validar
- sempre faça uma marcação nos itens que ja foram corrigidos nesse .md
- antes de sair implmentando logicas novas veja se ja existe uma logica que possa ser reaproveitada, mas tem que me pergunta antes de sair implementando
- mockups devem ser salvos em uma pasta chamada mockup e na liguagem html

Quero implementar um menu para meus investimentos. bem simples, masrcar dia que comprou, quanto pagou (é uma conta tambem) quanto recebi de dividendo e que dia caiu, avisar o dia que cai

hoje comprei cotas, tinha um valor na conta pq acumulou os dividendos, então so precisei tranferir 3 reias da minha conta corrente, masrque como outros, mas isso esta incorreto

tenho umas cotas antigas que eu nem lembro mais quanto paguei, mas é importante registrar elas para registrar certinho o dividendo que caiu. o dividendo varia o valor mes a mes, importante lembrar disso quando for implementar. mostrar a variação de valor da cota e valor do dividendo de forma simples no card

precisa da ação de tranferencia, pq vou fazer transferencia da conta corrente para a conta de investimentos e vice versa

A conta de investimentos nasce como a conta normal que ja existe no sistema, porem com a opção de ser investimento, e em outra tela fica o resto da implementação relacionada a investimentos

---

## O que foi feito (rodada 1 — menu de Investimentos)

> ⚠️ As duas últimas linhas acima (transferência entre conta corrente e conta de investimento, e a conta de investimento "nascer" como conta normal) apareceram neste arquivo depois que esta rodada de implementação já tinha começado, então **não entraram nesta rodada**. Ficam para a próxima, depois de alinhar com você (dá pra reaproveitar bastante: `editarConta`/tipo `"investimento"` que já existe em `Conta`, e um fluxo de transferência é basicamente uma Despesa numa conta + Receita na outra, linkadas — mas isso é conversa pra depois).

### ✅ Corrigido: "quero implementar um menu para meus investimentos"

Criei a aba **Investimentos** na barra inferior (ao lado de Mercado), com:
- Cadastro de ativo (ticker, nome, dia do dividendo, observações).
- Registrar compra de cotas (data, quantidade, preço — ou "não sei o preço", ver abaixo).
- Registrar dividendo (competência, data que caiu, valor por cota).
- Card por ativo com cotas, preço médio, último dividendo e a variação simples pedida.
- Aviso programado no dia em que o dividendo costuma cair (explico mais abaixo).

**Por que reaproveitei em vez de criar do zero:** antes de mexer em qualquer coisa, dei uma volta pelo projeto (diretriz 2 e 9 deste arquivo) e achei que você (ou uma versão anterior da IA) já tinha deixado uma base pronta: o tipo `AtivoFii`, funções de cálculo em `calculos-fii.ts` e até ações na store (`comprarCotasFii`, `registrarDividendoFii`) — só que **nenhuma tela usava isso**. Por isso você acabou lançando a compra manualmente e errado. Em vez de descartar essa base, reaproveitei o modelo e os cálculos, só trocando a forma como eles guardam o histórico (explico no próximo ponto).

Também reaproveitei um padrão que já existe no Mercado (ver `docs/adr/0005-compra-de-mercado-gera-despesa-ligada.md`): toda vez que você registra uma Compra de Mercado, o app gera automaticamente uma Despesa "ligada" a ela — edita uma, a outra acompanha; exclui uma, a outra some junto. Fiz exatamente a mesma coisa para investimento: `src/lib/fii-transacoes.ts` é o irmão gêmeo de `src/lib/mercado-despesa.ts`. Não inventei um jeito novo de ligar transação a outro registro — copiei o que já funcionava.

### ✅ Corrigido: "comprei cotas e marquei como Outros, isso está incorreto"

Agora, ao registrar uma compra de cotas pela tela de Investimentos com o preço preenchido, o app cria sozinho uma **Despesa** na categoria **Investimentos** (que já existia no sistema, só não estava sendo usada — `CAT_INVESTIMENTOS` em `src/lib/categorias-ids.ts`), debitando a conta que você escolher. Não precisa mais lançar na mão em "Outros".

O mesmo vale para o dividendo: registrar um dividendo recebido cria uma **Receita** automática na categoria Investimentos, com o valor = valor por cota × quantidade de cotas que você tem hoje daquele ativo.

### ✅ Corrigido: "cotas antigas sem preço lembrado" + "variação simples no card"

Isso exigiu mudar como o ativo guarda o histórico. Antes, `AtivoFii` guardava só um "preço atual" e uma "quantidade atual" (dois números que iam sendo recalculados por cima um do outro — tipo um saldo, sem guardar o que aconteceu em cada compra). Troquei para guardar **cada compra e cada dividendo como um registro separado**, com data — é o mesmo espírito do que o Mercado já faz com `CompraMercado` (uma lista de compras, não só "o total de item X"). Com isso:

- `precoCota` de cada compra agora pode ser `null`. É assim que uma cota antiga entra: você registra "comprei 5 cotas em 2020, não sei o preço" e o app aceita, sem te obrigar a inventar um número. Uma compra com preço `null` **não gera Despesa** (não dá pra lançar um gasto de valor desconhecido) — ela só fica registrada para a quantidade de cotas e os dividendos baterem certo.
- O **preço médio da cota** (`precoMedioCota` em `calculos-fii.ts`) agora é calculado só com as compras que têm preço conhecido; se nenhuma tiver, o card mostra "preço não informado" em vez de inventar um valor.
- Com cada dividendo guardado por competência (mês) e cada compra guardada com sua própria data, dá pra comparar "o dividendo deste mês contra o do mês passado" e "o preço desta compra contra o da compra anterior" — é a variação simples que aparece no card (seta pra cima/baixo + percentual), igual ao selo que o Mercado já usa para comparar preço de produto (`classeVariacao`/`textoVariacao` em `mercado-formato.ts`), só que adaptei as cores: no Mercado "subiu" é ruim (você gastou mais), aqui "subiu" é bom (cota valorizou ou dividendo aumentou) — por isso fiz um `fii-formato.ts` próprio em vez de reaproveitar o do Mercado direto.

### Aviso do dia que o dividendo cai

Reaproveitei o sistema de lembretes que já existia (`src/lib/lembretes.ts`), usado hoje para avisar de calibragem de pneu e reposição de mercado. Adicionei um terceiro tipo: no dia cadastrado como "dia do dividendo" do ativo, dispara um lembrete "Dividendo pode cair hoje" levando para a aba Investimentos. Calculei sempre a próxima ocorrência (mês atual, se o dia ainda não passou; senão mês seguinte), e se o dia escolhido for maior do que o mês tem (ex: dia 31 em fevereiro), ele cai automaticamente no último dia do mês.

## Arquivos que mudaram

- `src/types/index.ts` — `AtivoFii` virou orientado a eventos (`compras`/`dividendos`), `CompraFii` e `DividendoFii` novos, `Transacao` ganhou `compraFiiId`/`dividendoFiiId`.
- `src/lib/fii.ts` (novo) — operações puras sobre a lista de ativos.
- `src/lib/calculos-fii.ts` (reescrito) — cálculos derivados das listas, incluindo as variações.
- `src/lib/fii-formato.ts` (novo) — texto/cor da variação no card.
- `src/lib/fii-transacoes.ts` (novo) — liga compra→Despesa e dividendo→Receita, espelhando `mercado-despesa.ts`.
- `src/lib/lembretes.ts` — aviso de dividendo.
- `src/lib/backup.ts` — validação/migração do novo formato de `AtivoFii` na importação/exportação.
- `src/lib/validacao.ts` — validação dos formulários novos.
- `src/stores/useFinanceStore.ts` — ações novas (`registrarCompraFii`, `excluirCompraFii`, `registrarDividendoFii`, `excluirDividendoFii`, etc.), removi um estado `ativosFii` solto no topo da store que não era usado por ninguém (os dados de verdade sempre viveram em `dados.ativosFii`).
- `app/(tabs)/_layout.tsx` e `app/(tabs)/investimentos.tsx` (novo) — a aba.
- `src/components/investimentos/*` (novo) — formulários e card do ativo.
- Testes novos/atualizados: `calculos-fii.test.ts`, `fii-transacoes.test.ts`, `validacao.test.ts`, `lembretes.test.ts`, `backup.test.ts`, `backup-completo.test.ts`, `useFinanceStore.test.ts`.

## Como validar

**Automático** (sempre rode os dois antes de considerar pronto):
```
npm test
npx tsc --noEmit
```
Rodei os dois agora: **529 testes passando, typecheck sem erro.**

**Manual, na tela Investimentos:**
1. Abra a aba Investimentos (ícone de gráfico, ao lado de Mercado) → "Novo ativo" → cadastre um ticker (ex: XPTO11), dia do dividendo (ex: 15).
2. Toque no card → "Comprar cotas" → preencha quantidade e preço por cota, escolha a conta → salve. Confira no Extrato que apareceu uma Despesa "Compra de cotas (XPTO11)" na categoria Investimentos, debitando a conta certa.
3. Toque no card de novo → "Comprar cotas" → marque "Não sei o preço que paguei" → preencha só a quantidade → salve. Confira que **não** apareceu Despesa nova no Extrato, mas que "Ver histórico" mostra essa compra com "preço não informado".
4. Toque no card → "Registrar dividendo" → preencha competência, data e valor por cota → salve. Confira no Extrato a Receita "Dividendo (XPTO11)" com o valor = valor por cota × total de cotas.
5. Repita o passo 4 num mês seguinte com um valor diferente e veja o selo de variação (▲/▼) aparecer no card, comparando com o dividendo anterior.

A ação é apenas 1, então mesmo que não tenha valor anterior das outras cotas, a partir da proxima fica valendo, exemplo eu tenho 20 MXRF11, não lembro o valor que paguei na ultima, mas se na proxima, eu pagar 8 e na outra pagar 7, dentro do historico dele fica marcando esse 8 e 7 e a data da compra

---

## O que foi feito (rodada 2 — transferência entre contas)

### ✅ Corrigido: "precisa da ação de transferência" (linha 18)

Você respondeu que a transferência deveria ser **"uma transação igual despesa/receita"** — ou seja, não uma tela nova, e sim uma 3ª opção dentro do mesmo formulário de Nova Transação que você já usa todo dia. Foi assim que implementei:

- No formulário de transação (`src/components/transacoes/formulario.tsx`), o seletor que hoje só tem "Despesa"/"Receita" ganhou uma 3ª opção **"Transferência"** — mas só aparece quando você está criando uma transação nova (não ao editar uma já existente, porque uma transação virar transferência no meio do caminho bagunçaria o vínculo).
- Ao escolher "Transferência", a tela esconde o que não faz sentido pra esse caso (categoria, cartão, combustível, recorrência — toda transferência é sempre única e sempre na categoria "Transferência") e troca o campo único "Conta" por dois: **"Conta de origem"** e **"Conta de destino"**. Pode ser qualquer conta pra qualquer conta (não travei em corrente↔investimento, porque não ganha nada em travar e você pode querer fazer corrente↔poupança também).
- Ao salvar, o app cria **duas transações**: uma Despesa na conta de origem e uma Receita na conta de destino, com o mesmo valor, mesma data, e a mesma categoria **"Transferência"** (que você já tinha no sistema, só não tinha uso ainda — `CAT_TRANSFERENCIA`). As duas levam o mesmo `transferenciaId` por baixo dos panos, pra ficarem amarradas: excluir uma exclui a outra; editar valor, data ou "confirmada" numa replica na outra automaticamente.

**Por que reaproveitei em vez de criar do zero:** antes de escrever qualquer linha, conferi que `resumo-mensal.ts` **já excluía** a categoria Transferência das somas de receita/despesa do mês (função `semTransferencia`) — alguém já tinha deixado o resto do app pronto pra essa categoria existir de verdade, só faltava a ação que cria a transferência. E o jeito de "duas transações nascerem ligadas por um id em comum" já existia em outros lugares do app (`compraMercadoId`, `compraFiiId`/`dividendoFiiId` da rodada 1) — criei `transferenciaId` seguindo exatamente esse mesmo padrão, em vez de inventar um jeito novo de ligar registros.

**Limitação que decidi não resolver agora:** depois de criada, você pode editar valor/data/confirmada de uma transferência (sincroniza a outra perna), mas não pode trocar a conta de uma perna já existente pela tela de edição normal — se errou a conta, o caminho é excluir a transferência e lançar de novo. Isso foi deliberado pra não complicar o formulário de edição por um caso que deve ser raro; se incomodar no dia a dia, me fala que a gente ajusta.

### ✅ Confirmado: "conta de investimentos nasce como conta normal" (linha 20)

Esse já estava pronto — conferi e não precisou de tela nova. O cadastro de conta (`src/components/contas/formulario-conta.tsx`) já tem "Investimento" como uma opção de tipo, do lado de Corrente/Poupança/Ticket, no mesmo formulário de sempre. Não existe "conta de investimento" como uma coisa separada — é uma `Conta` normal com `tipo: "investimento"`, e o resto (cotas, compras, dividendos) mora na aba Investimentos, separado, exatamente como você descreveu. Só acrescentei uma frase de apoio no formulário ("O controle de cotas e dividendos fica na aba Investimentos") quando você escolhe esse tipo, pra deixar claro onde continuar.

### ✅ Confirmado: histórico de preço funciona com cota antiga sem valor (linha 90)

Esse comportamento já tinha sido implementado na rodada 1 (`precoMedioCota`/`variacaoPrecoCota` em `calculos-fii.ts`), mas eu não tinha um teste provando exatamente o seu exemplo. Escrevi um teste reproduzindo ele ao pé da letra: 20 cotas antigas sem preço, depois uma compra a R$8, depois uma a R$7 — confirma que a quantidade total soma certo (22 cotas) e que a variação mostrada compara 8 com 7 (ignorando a compra sem preço), dando "desceu". Está em `src/lib/calculos-fii.test.ts`.

## Arquivos que mudaram (rodada 2)

- `src/types/index.ts` — `Transacao` ganhou `transferenciaId`.
- `src/lib/transferencia.ts` (novo) — cria/remove as duas pernas, e sincroniza valor/data/confirmada entre elas.
- `src/lib/validacao.ts` — `validarTransferencia` (valor, data, contas diferentes).
- `src/stores/useFinanceStore.ts` — ação `registrarTransferencia`; `excluirTransacao` agora exclui a perna ligada junto; `editarTransacao` sincroniza valor/data/confirmada na outra perna.
- `src/components/transacoes/formulario.tsx` — 3ª opção "Transferência" no formulário de nova transação.
- `src/components/contas/formulario-conta.tsx` — frase de apoio quando o tipo "Investimento" é escolhido.
- `src/lib/calculos-fii.ts` — sem mudança de comportamento, só teste novo provando o cenário da cota antiga.
- Testes novos/atualizados: `transferencia.test.ts`, `validacao.test.ts`, `useFinanceStore.test.ts`, `calculos-fii.test.ts`.

## Como validar (rodada 2)

**Automático:**
```
npm test
npx tsc --noEmit
```
Rodei os dois agora: **540 testes passando, typecheck sem erro.**

**Manual:**
1. Toque no botão "+" (Nova transação) → escolha "Transferência" → preencha valor, data, conta de origem e conta de destino → salve.
2. No Extrato, confira que apareceu uma Despesa na conta de origem e uma Receita na conta de destino, ambas na categoria Transferência, mesmo valor.
3. No resumo do mês (tela Início), confira que esse valor **não** entra nas somas de receita nem de despesa do mês (é só uma movimentação entre contas suas).
4. Exclua uma das duas pernas no Extrato e confira que a outra some junto.
5. Abra o cadastro de uma conta nova e escolha o tipo "Investimento" — confira a frase de apoio indicando a aba Investimentos.

---

## Ajuste rápido: barra de baixo apertada

Depois da rodada 1, a barra de abas ficou com 5 abas + o botão central de nova transação (6 elementos numa linha só), e você achou que ficou apertada/feia. Você pediu pra tirar "Investimentos" da barra e voltar ao formato original.

**O que mudei:** a barra de abas voltou a ter só 4 abas (Início, Extrato, Mercado, Mais) + o botão central, igual era antes da rodada 1. A tela Investimentos não sumiu — ela virou mais um item dentro da aba **Mais**, junto com Contas, Cartões, Carro etc. (mesmo padrão de navegação que essas telas já usavam). O arquivo `app/(tabs)/investimentos.tsx` virou `app/investimentos.tsx` (segue o mesmo padrão de Contas/Carro/Cartões, que também não ficam na barra).

**Arquivos:** `app/(tabs)/_layout.tsx` (barra voltou ao original), `app/_layout.tsx` (rota `investimentos` registrada com título, como as outras telas fora da barra), `app/(tabs)/mais.tsx` (novo item "Investimentos"), `app/investimentos.tsx` (tela movida pra fora da barra), `src/lib/lembretes.ts`/`lembretes.test.ts` (o aviso de dividendo agora leva pra `/investimentos` em vez da rota antiga da aba).

**Validar:** `npm test` (540 passando) e `npx tsc --noEmit` (sem erro) continuam ok. Manual: abra a aba Mais → toque em "Investimentos" → deve abrir a mesma tela de sempre, com botão de voltar no topo.

## Ajuste rápido: cadastro de ativo não precisa de "Nome"

Você pediu pra tirar o campo "Nome" do cadastro de ativo — só o Ticker já identifica o FII, não precisa pedir os dois.

**O que mudei:** removi `nome` do tipo `AtivoFii` (`src/types/index.ts`) e de tudo que dependia dele: formulário de cadastro/edição (`formulario-ativo-fii.tsx`, só o campo "Ticker" ficou), validação (`validarAtivoFii` não exige mais nome), card e tela de detalhe do ativo (não mostram mais a linha de nome, só o ticker), `src/lib/fii.ts`, e a leitura/validação do backup (`backup.ts` não exige mais nome pra aceitar um ativo importado). Atualizei os testes que tinham esse campo nos dados de exemplo.

**Por que foi simples de tirar:** como ninguém mais usa `nome` em lugar nenhum do app (nem em busca, nem em filtro, nem em relatório — só aparecia nessas telas de cadastro/exibição do próprio ativo), não precisou de nenhuma lógica de migração: só remover o campo e os lugares que o mostravam.

**Validar:** `npm test` (540 passando) e `npx tsc --noEmit` (sem erro). Manual: Mais → Investimentos → "Novo ativo" → só aparece o campo Ticker (sem "Nome").