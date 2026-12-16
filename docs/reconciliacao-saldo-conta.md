# Reconciliação de saldo — Itaú corrente

Histórico de divergências entre o saldo calculado pelo FinTrack e o saldo real do banco
nessa conta, e o que já foi investigado/corrigido. Objetivo: se acontecer de novo, já ter
uma base pronta em vez de investigar do zero.

- Conta: **Itau corrente** (`96701dd0-1088-4505-848e-4620a3696672`)
- Backup usado na investigação: `C:\git\FinTrack\fintrack-2026-12-16.json` (export estático —
  **não é sincronizado com o app**; qualquer correção feita no app depois da data do export
  não aparece nele. Não usar esse arquivo como fonte de verdade sem confirmar a data.)
- Extrato do banco usado: `C:\git\FinTrack\shareFile-6.pdf` (17/10/2026 a 16/12/2026)

## Episódio de 2026-12-16

**Sintoma:** app mostrava saldo ~R$ 2.108, conta real ~R$ 2.097 (diferença ~R$ 10,08). Usuária
confirmou que no dia 10/12 os dois batiam.

### Coisas descartadas na investigação

- **"Cofrinho" / aplicação automática do Itaú:** o banco varre o saldo que sobra todo dia
  para uma aplicação automática e resgata quando falta dinheiro para pagar algo. Isso aparece
  no extrato como pares `RESGATE COFRINHOS` / `SAÍDA APLICAÇÃO COFRINHOS`, e às vezes como um
  `PIX ENVIADO` da própria titular para ela mesma, compensado no mesmo dia por um resgate do
  mesmo valor. **Não é causa de divergência** — é dinheiro da própria pessoa, sempre disponível
  na hora de pagar algo. Não vale a pena investigar esses pares, eles se cancelam.
- **Duplicidade de transação por bug do app:** conferido (mesma data + mesmo valor na conta
  inteira), achou só coincidências legítimas (ex: duas compras de R$ 6,00 no mesmo dia, itens
  diferentes). Não é a causa.
- **Lógica de cálculo de saldo (`src/lib/saldos.ts`):** conferida, está correta — soma só
  transações confirmadas com data até hoje.

### Erros de valor encontrados (reais, mas que NÃO explicavam a divergência)

Comparando transação por transação do app com o extrato, achei 3 valores digitados errados.
**Importante (erro que eu mesmo cometi na hora de avaliar o impacto):** corrigir um valor que
o app tinha "a mais de despesa" do que o real **aumenta** o saldo calculado — ou seja, se esse
valor errado já estava "disfarçando" uma divergência pra cima, corrigi-lo **piora** a
diferença, não melhora. Antes de usar uma correção de valor pra tentar fechar uma divergência,
sempre recalcular o saldo final, não só assumir que "corrigir = aproximar do real".

| Data | Lançamento | Valor errado (app) | Valor real (extrato) |
|---|---|---|---|
| 06/11 | carro 23/48 | R$ 2.410,06 | R$ 2.404,49 |
| 10/11 | Condomínio | R$ 399,00 | R$ 399,20 |
| 02/11 | INSS | R$ 1.177,00 | R$ 1.177,07 |

Essas correções foram aplicadas no app (fora deste repositório/arquivo).

### ✅ Bug real de código encontrado e CORRIGIDO (2026-12-16)

Ao corrigir o INSS de 02/11 pela tela "Editar → Todas as seguintes", o valor de **02/12**
(que já estava certo, R$ 1.181,63) foi **sobrescrito** para R$ 1.177,07 por engano.

Causa: `src/lib/edicao-transacao.ts`, função `ehSeguinte()` — para transações do tipo
`recorrente`, ela decidia "é uma ocorrência seguinte" olhando **só a data**
(`t.data >= original.data`), sem checar se a ocorrência já estava `confirmada`. Ou seja, editar
uma transação recorrente antiga com "Todas as seguintes" podia sobrescrever meses **já
confirmados/conferidos com o banco**, não só os pendentes/futuros.

**Correção aplicada:** em `propagarParaSeguintes` (a função que o "Todas as seguintes" usa),
ocorrências seguintes que já estão `confirmada: true` agora são puladas — só a transação
editada diretamente e as pendentes/futuras recebem a alteração. Teste de regressão adicionado
em `src/lib/edicao-transacao.test.ts` ("seguintes não mexe em ocorrências já confirmadas").

### Causa provável identificada (2026-12-16, resolvida pela usuária)

A transação `30/11` **"?" + R$ 91,37** (receita) não tinha nenhum lançamento correspondente
no extrato do banco. A usuária identificou essa como a causa real da divergência e ajustou/
removeu no app diretamente.

### Outras transações "?" encontradas (sem explicação confirmada — ficam de pé de atenção)

Essas também não batem com nenhum lançamento do extrato e podem ser ajustes manuais de
episódios anteriores a este. Vale olhar se surgir uma nova divergência:

| Data | Valor | Tipo |
|---|---|---|
| 14/09 | R$ 8,16 | despesa |
| 06/10 | R$ 10,00 | despesa |
| 16/11 | R$ 3,00 | despesa |
| 10/12 | R$ 66,92 | despesa |

## Checklist pra próxima vez

1. Pedir um backup/export atualizado do app (JSON) e, se possível, o extrato do banco em PDF
   do período em questão.
2. Filtrar as transações da conta em questão, só `confirmada: true`, no período do extrato.
3. Ignorar pares de `RESGATE COFRINHOS` / `SAÍDA APLICAÇÃO COFRINHOS` / PIX da titular para
   ela mesma compensado no mesmo dia — são plumbing do banco, não causam divergência real.
4. Comparar linha a linha (data + valor) cada transação confirmada do app com o extrato.
5. Procurar especialmente por transações com descrição vazia/genérica tipo `"?"` — são sinal
   de ajuste manual de um episódio anterior, não a causa atual.
6. Ao achar um valor errado, **sempre recalcular o saldo final antes de prometer que vai
   melhorar** — corrigir um erro pode aumentar a diferença em vez de diminuir, dependendo da
   direção do erro.
