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

Precisa melhorar as despesas repetitivas, o titulo e a parte de editar ela deve estar bugado

deu divergencia novamente no saldo em conta, no app mostra que seria 2108 e na conta eu tenho 2097, sendo que esses dias eu igualei o saldo da conta com o app

C:\git\FinTrack\shareFile-6.pdf

Até dia 10 estava igual
C:\git\FinTrack\fintrack-2026-12-16.json

---

## Análise e correções (2026-12-16)

### ✅ 1. Título duplicado em despesas parceladas (CORRIGIDO)

**O que achei:** quando você cadastra uma despesa **parcelada** (ex: "carro" em 48x), o código que gera as parcelas (`src/lib/transacoes.ts`, função `criarTransacoesRecorrentes`) já grava o número da parcela dentro do próprio título, tipo `"carro 24/48"`. Isso é proposital, é assim que o app sabe qual parcela é qual.

O bug era que, na **hora de mostrar** a transação na lista (tela de Transações) e na tela inicial (Próximas transações), o código pegava esse título que já tinha "24/48" escrito nele e **colava o "24/48" de novo no final**. Resultado: a lista mostrava `"carro 24/48  24/48"`.

Confirmei isso abrindo o seu backup (`fintrack-2026-12-16.json`): tem dezenas de transações parceladas (ex: "MEI 1/2", "carro 23/48" até "carro 70/48"...) que sofriam exatamente desse problema na tela.

**Por que acontecia (raciocínio):** existe uma regra de negócio ("qual é o sufixo da parcela") guardada em dois lugares ao mesmo tempo sem elas saberem uma da outra:
1. Dentro do texto salvo no banco (`descricao: "carro 24/48"`)
2. De novo, calculada na hora de desenhar a tela (`parcelaAtual/totalParcelas`)

Quando duas partes do código calculam a "mesma coisa" separadamente, mais cedo ou mais tarde elas vão se desencontrar — foi exatamente o que aconteceu aqui.

**O que mudei:** removi o trecho que recalculava e colava o sufixo de novo, em dois arquivos:
- `src/components/transacoes/item-transacao.tsx` (lista de transações)
- `src/components/dashboard/proximas.tsx` (card "Próximas transações" da tela inicial)

Agora os dois só exibem `t.descricao`, confiando no texto que já vem pronto do banco de dados — sem recalcular nada.

**Como validar:**
1. Rode `npx vitest run` — os 470 testes continuam passando (não mexi em nenhuma lógica de dados, só em exibição).
2. No app, abra a tela de Transações e procure por uma despesa parcelada (ex: "carro"). O título deve aparecer só uma vez, tipo `carro 24/48`, sem repetir.
3. Confira também o card "Próximas transações" na tela inicial.

**O que eu NÃO mexi (fica para você decidir):** ao abrir uma parcela para editar, o campo "Descrição" mostra o texto completo salvo (ex: "carro 23/48"). Se você só quiser renomear "carro" para outra coisa sem trocar a parcela atual, corre o risco de apagar o "23/48" sem perceber — porque é um texto só, não dois campos separados. Resolver isso de verdade significaria separar "título" de "número da parcela" como dois dados diferentes, o que é uma mudança maior (mexe em vários testes existentes que dependem do formato atual). Não fiz essa mudança porque a diretriz #9 pede para perguntar antes de implementar lógica nova — me avise se quiser que eu faça essa separação.

### ⏳ 2. Divergência de saldo em conta (EM INVESTIGAÇÃO — preciso de mais uma informação sua)

Comparei o `fintrack-2026-12-16.json` com o extrato `shareFile-6.pdf` (conta corrente Itaú).

**O que descobri:** sua conta do Itaú tem um mecanismo de "investimento automático" (os lançamentos "RESGATE COFRINHOS" / "SAÍDA APLICAÇÃO COFRINHOS" no extrato): todo dinheiro que sobra na conta no fim do dia é varrido automaticamente para uma aplicação, e quando falta dinheiro para pagar algo, o banco resgata de volta. Por isso o extrato mostra o "Saldo em conta" oficial sempre em R$ 0,00 — o banco nunca deixa sobrar nada parado.

Isso é relevante porque o FinTrack **não modela esse vai-e-vem automático**. Ele só sabe da sua despesa "Cartão de crédito itau" de R$ 278,78 lançada em 16/12 — mas no extrato real, essa despesa foi coberta por um resgate automático de R$ 278,77 (um centavo de diferença por arredondamento), e não por dinheiro que "já estava" na conta.

Você confirmou que o "2097" veio da tela principal do app do banco (saldo disponível). Fazendo as contas com os lançamentos do extrato entre 10/12 e 16/12, não fechei ainda o motivo exato dos ~R$ 11 de diferença — pode ser esse mecanismo de investimento automático distorcendo a comparação, ou pode ter uma transação faltando/duplicada no app nesse intervalo.

**Você confirmou:** o cofrinho é só um "estacionamento" do dinheiro para render — ele sempre volta quando precisa pagar algo, então não deveria causar divergência real. Isso descarta a hipótese do investimento automático como causa.

**Segunda rodada de investigação:** você também contou que isso já é a **segunda vez** que acontece (a transação "?" de R$ 66,92 do dia 10/12 era, na verdade, um ajuste manual que você já tinha feito para corrigir a *primeira* divergência — não é a causa desta).

Com esse contexto, procurei mais a fundo:
- Conferi se existe alguma transação duplicada por bug (mesma data + mesmo valor, criada automaticamente) na conta inteira. Achei só 2 coincidências, mas são compras diferentes e legítimas (ex: "esparadrapo" e "adaptador T", ambas R$ 6,00 no mesmo dia) — não é duplicação de sistema.
- Conferi a lógica de cálculo de saldo (`src/lib/saldos.ts`) e o fluxo de "Efetivar" transação (`use-efetivar.tsx` + `editarTransacao` na store) — não encontrei nenhum caminho de código que gere valor errado ou duplique transação.
- Comparei especificamente os dois maiores lançamentos de dezembro ("Cartão de crédito itau" R$ 278,78 e "carro 24/48" R$ 2.401,71) com o extrato real — **batem exatamente**, centavo a centavo.

**Conclusão (hipótese mais provável, não um bug de código):** "Cartão de crédito itau" e a parcela do "carro" são lançamentos que você precisa **atualizar manualmente todo mês** para bater com o valor real da fatura/boleto (o financiamento do carro tem parcelas decrescentes no banco, mas o FinTrack gera todas com o mesmo valor até você corrigir "só esta" uma por uma). É o tipo de lançamento onde 1 dígito errado ou um mês esquecido de atualizar passa fácil — e por isso aposto que é a origem mais provável dessas divergências recorrentes, mesmo não tendo certeza de qual mês/valor especificamente causou os R$ 10,08 atuais.

**Encaminhamento combinado com você:** lançar um ajuste de R$ 10,08, mas de forma rastreável desta vez — descrição clara ("Ajuste de saldo — divergência não identificada") numa categoria própria de ajustes, em vez de descrição "?". Assim, se voltar a acontecer, dá pra olhar o histórico de ajustes e ver se há um padrão (mesma época do mês, valores parecidos) que aponte a causa de vez.

### Correção de rumo importante (meu erro na análise)

Depois que você aplicou os 3 valores corrigidos (carro, Condomínio, INSS de novembro) no app, recalculei e o saldo **piorou** (foi de ~R$ 10,08 de diferença para ~R$ 10,96, e depois ~R$ 15,52). Eu tinha dito, errado, que essas correções reduziriam a diferença. Na verdade: um valor que o app contava "a mais de despesa" do que o real estava, sem querer, disfarçando parte da divergência — corrigir esse valor aproxima o app da realidade transação a transação, mas pode *afastar* o saldo final do número que você está comparando. Lição registrada em `docs/reconciliacao-saldo-conta.md` pra não repetir esse erro de raciocínio.

### ✅ 2.1 Bug real encontrado e CORRIGIDO: "Editar série → Todas as seguintes" sobrescrevia transações já confirmadas

Ao tentar corrigir o INSS de 02/11 pela tela de edição, o valor de 02/12 (que já estava certo, R$ 1.181,63) foi sobrescrito sem querer para R$ 1.177,07.

**Causa:** em `src/lib/edicao-transacao.ts`, a função `ehSeguinte()` decide quais ocorrências futuras recebem a alteração olhando **só a data** (`t.data >= original.data`). Ela não verificava se a ocorrência já estava `confirmada` (ou seja, já aconteceu de verdade e já foi conferida com o banco). Resultado: editar uma transação recorrente antiga escolhendo "Todas as seguintes" podia reescrever meses que você já tinha confirmado e conferido — exatamente o que causou a perda do valor certo do INSS de dezembro.

**O que mudei:** em `propagarParaSeguintes` (mesma função que o "Todas as seguintes" usa), adicionei uma condição: se a ocorrência seguinte já estiver `confirmada`, ela é pulada — só a transação que você está editando diretamente, e as pendentes/futuras, recebem a alteração. Ocorrências já confirmadas (fatos já acontecidos) ficam intocadas.

**Como validar:**
1. Rode `npx vitest run` — os 471 testes passam, incluindo um novo teste que cobre exatamente esse cenário ("seguintes não mexe em ocorrências já confirmadas").
2. No app: crie/edite uma transação recorrente com pelo menos uma ocorrência futura já marcada como confirmada manualmente (ou use "Efetivar"), depois edite uma ocorrência anterior da mesma série escolhendo "Todas as seguintes" — a ocorrência já confirmada não deve mudar de valor.

### Causa provável real, identificada por você

Você encontrou que a transação **30/11 "?" + R$ 91,37** (receita) não tinha nenhum lançamento correspondente no extrato do banco — provavelmente um ajuste manual de um episódio anterior, nunca removido. Você já ajustou isso no app.

Registrei o histórico completo dessa investigação (valores corrigidos, transações "?" que ainda sobraram sem explicação, e um checklist para a próxima vez) em **`docs/reconciliacao-saldo-conta.md`**.