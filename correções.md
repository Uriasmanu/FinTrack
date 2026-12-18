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

[x] Em despesas quero ter sugestão de descrição de acordo com o que ja foi registrado antes

## O que foi feito

Arquivos alterados/criados:
- `src/lib/sugestao-descricao.ts` (novo): duas funções puras, sem estado.
- `src/lib/sugestao-descricao.test.ts` (novo): testes das duas funções.
- `src/components/transacoes/formulario.tsx`: liga a lib à tela de cadastro/edição de transação.

### Raciocínio

Antes de escrever qualquer lógica nova, procurei no projeto algo parecido que já resolvesse "sugerir texto enquanto a pessoa digita". Encontrei em `src/components/mercado/linha-compra.tsx`: ao digitar o nome de um produto na compra de mercado, ele já sugere produtos existentes usando `buscarProdutos` (em `src/lib/mercado-produtos.ts`), que por sua vez usa `normalizarTexto` para ignorar acento/maiúscula/espaço duplicado na comparação. Reaproveitei esse `normalizarTexto` em vez de reescrever uma função de normalização de texto do zero — mesmo padrão, sem duplicar código.

Com você, confirmei dois pontos antes de implementar (diretriz do item 9 deste .md):
1. A sugestão considera despesas de **qualquer categoria** (não só a categoria selecionada no momento).
2. Ao tocar numa sugestão, o app preenche a Descrição **e também** a Categoria, usando a categoria da última vez que aquela descrição foi usada.

Com isso, criei duas funções em `src/lib/sugestao-descricao.ts`:

- `sugerirDescricoes(transacoes, tipo, texto, limite)`: percorre as transações do tipo "despesa", agrupa as descrições iguais (ignorando acento/caixa), conta quantas vezes cada uma foi usada e devolve até `limite` descrições que contêm o texto digitado. A ordem de prioridade é: (1) quem começa com o texto digitado vem antes de quem só contém no meio, (2) a mais usada vem antes, (3) em empate, a mais recente, (4) em empate, ordem alfabética. Isso é o mesmo critério de desempate que `buscarProdutos` já usa (prefixo antes de conteúdo), só que aqui acrescentei frequência e recência porque descrição de despesa se repete muito mais que nome de produto (ex: "Uber" aparece dezenas de vezes).
- `ultimaCategoriaPorDescricao(transacoes, tipo, descricao)`: acha todas as despesas com aquela descrição exata (ignorando acento/caixa), ordena por data e devolve a categoria da mais recente. É o que preenche a categoria automaticamente quando você escolhe uma sugestão.

No formulário (`formulario.tsx`):
- Ao digitar na Descrição (só quando o tipo é "despesa", não em receita/transferência), chamo `sugerirDescricoes` e mostro a lista de sugestões embaixo do campo, do mesmo jeito que a tela de compra de mercado mostra sugestão de produto (um `Pressable` por linha).
- Ao tocar numa sugestão, preencho a Descrição e, se a categoria sugerida ainda existir e for válida para o tipo "despesa", preencho também a Categoria.
- A lista de sugestões some assim que você escolhe uma (ou continua aparecendo enquanto você digita, atualizando a cada letra).

### Como validar

1. Rodar os testes automatizados da lib nova:
   ```
   npx vitest run src/lib/sugestao-descricao.test.ts
   ```
   Devem passar 8 testes.
2. Testar manualmente no app:
   - Cadastre uma despesa com descrição "Uber" na categoria "Transporte".
   - Cadastre uma segunda transação, tipo despesa, e comece a digitar "u" na Descrição: deve aparecer "Uber" como sugestão.
   - Toque na sugestão "Uber": o campo Descrição deve virar "Uber" e a Categoria deve mudar sozinha para "Transporte".
   - Troque o tipo para "Receita": nenhuma sugestão deve aparecer (a sugestão é só para despesas).

---

[x] Despesa recorrente mensal (tipoRecorrencia "recorrente") se auto-estender perto do fim, mantendo sempre 12 meses gerados à frente de hoje

## O que foi feito

Arquivos alterados:
- `src/lib/transacoes.ts`: nova função `completarSeriesMensais`.
- `src/lib/transacoes.test.ts`: testes da função nova.
- `src/stores/useFinanceStore.ts`: chama a função nova em dois pontos.

### Raciocínio

Você perguntou o que acontecia quando uma despesa recorrente mensal chegava perto do fim dos 12 meses gerados. A resposta foi: nada — ela simplesmente parava, porque o código só gerava o lote de 12 meses uma vez, na criação, e nunca mais olhava pra trás pra completar.

Só que o projeto **já tinha exatamente esse problema resolvido** para outro tipo de recorrência: a "Recorrente Personalizado" (intervalo em dias, ex: toda compra de ração a cada 25 dias). Ela usa uma função chamada `completarSeriesPorDias` (em `src/lib/serie-por-dias.ts`) que roda em dois momentos:
1. Toda vez que o app abre (`inicializar()` em `useFinanceStore.ts`).
2. Toda vez que você confirma (marca como paga) uma transação que pertence a uma série recorrente (`editarTransacao()` em `useFinanceStore.ts`).

Em ambos os casos, ela olha a última ocorrência já gerada daquele grupo e, se faltar para completar o horizonte (3 meses à frente, no caso da personalizada), gera só o que falta — sem duplicar nada, porque se já tiver gerado o suficiente, o laço não roda.

Copiei esse mesmo padrão para a recorrência mensal simples, em vez de inventar uma abordagem nova:
- `completarSeriesMensais(transacoes, hoje, grupoIds?)`: agrupa as transações com `tipoRecorrencia === "recorrente"` por `grupoParcelaId`, pega a ocorrência mais recente de cada grupo e gera mês a mês (reaproveitando `adicionarMeses`, que já existia e trata corretamente dia 31 virando dia 28/30) até o grupo ter sempre **12 meses** (`MESES_FUTUROS`, a mesma constante que já existia) gerados à frente da data de hoje.
- Assim como a versão por dias, ela tem dois modos: sem `grupoIds`, só estende grupos que ainda têm alguma ocorrência não confirmada (evita mexer em séries "mortas"); com `grupoIds`, estende mesmo que tudo já esteja confirmado (usado no momento exato em que você confirma uma parcela, pra garantir que sempre sobre horizonte pela frente).
- Igual à versão por dias, as novas ocorrências não herdam campos de abastecimento (`litros`, `kmRodados`, `precoPorLitro`, `foraDaReserva`), porque esses são específicos de cada abastecimento e não devem se repetir nas cópias futuras.

Liguei a função em `useFinanceStore.ts` nos mesmos dois pontos onde `completarSeriesPorDias` já roda:
- No `inicializar()`, logo depois de completar as séries por dias — assim toda vez que você abre o app, as recorrências mensais são completadas até 12 meses à frente, se tiver faltando.
- No `editarTransacao()`, quando uma transação de uma série recorrente passa de "não confirmada" para "confirmada" — mesmo gatilho que já existia pra série por dias.

Nenhum dado antigo precisa de migração: séries já existentes que ainda têm pendências vão ser completadas automaticamente na próxima vez que o app abrir.

### Como validar

1. Rodar os testes automatizados:
   ```
   npx vitest run src/lib/transacoes.test.ts src/stores/useFinanceStore.test.ts
   ```
   Devem passar (12 + 15 testes).
2. Testar manualmente no app:
   - Cadastre uma despesa "Recorrente (mensal)" — isso gera 12 meses de ocorrências.
   - Confirme (marque como paga) a primeira ocorrência da série.
   - Abra a tela de Transações e confira que ainda existem 12 meses de ocorrências à frente de hoje (a confirmação "empurrou" o horizonte um mês pra frente, sem duplicar nada).
   - Feche e reabra o app: nada deve mudar se o horizonte já estiver completo (a função não duplica).