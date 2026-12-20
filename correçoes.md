# Diretrizes: 
- Seu comportamento deve sempre ser igual ao de um Programador Senior
- Antes de fazer qualquer alteração verifique qual é o padrão do projeto
- quando fizer uma alteração explique a linha de raciocinio que você teve para aplicar essa implementação.
- Leve em consideração que eu sou dev Jr. quando for explicar
- as explicações devem ser escritas nesse .md
- apos as correçoes edite esse documento com o que foi feito e como faz para validar
- sempre faça uma marcação nos itens que ja foram corrigidos nesse .md
- antes de sair implmentando logicas novas veja se ja existe uma logica que possa ser reaproveitada, mas tem que me pergunta antes de sair implementando
- mockups devem ser salvos em uma pasta chamada mockup e na liguagem html, sempre em html diferentes, sempre 5 opções
- entendo explicações em forma de analogia
- so rodar os testes depois que você me pergunta se ja acabou todas as implmentações
- depois de terminado pergunte se pode apagar o mock
- sempre use a melhor arquitetura de pastas
- leve em consideração o UI e UX
- sempre crie/atualize o requisito funcional, esse requisito funcional deve ser um texto com uma lista simples de tudo que faz e não faz

# minhas orientações

- o extrato tem que trocar a ordenação
- o extrato perdeu o esmaecido da transação ja efetivada
- quando eu cadastrar uma despesa no cartão de credito o valor total tem que ser descontado na hora do cartão, sem o ciclo de pendente efetivado. quando tiver despesas no cartão gere uma despesa da fatura no extrato no dia do vencimento, do jeito que esta hoje não sei como é feito para pagar a fatura

---

# Feito nesta rodada

- [x] Extrato com a ordenação trocada
- [x] Extrato esmaece o que já foi efetivado
- [x] Despesa no cartão já nasce efetivada no cartão

## 1. Ordenação
[vistas-extrato.tsx](src/components/transacoes/vistas-extrato.tsx) e [extrato.ts](src/lib/extrato.ts): "Por dia" agora vai do dia mais antigo ao mais recente (como extrato de banco) e "Por categoria" também. Raciocínio: a lista já vinha ordenada do mais antigo ao mais recente, a tela é que invertia com `reverse()`; bastou remover a inversão.
Validar: abra o Extrato e confira que o primeiro dia do mês está no topo e o saldo acumulado cresce de cima para baixo.

## 2. Esmaecido
Lançamento efetivado (ou compra no cartão) fica com opacidade reduzida, e o selo "Pendente" aparece só no que ainda não foi efetivado. Analogia: conta já riscada na lista de pagamentos fica clarinha; o que falta pagar continua forte.
Validar: efetive uma transação e veja ela esmaecer; uma pendente continua com cor cheia.

## 3. Cartão
- Causa: o formulário mandava `confirmada: true`, mas ao criar séries (parcelado/recorrente) essa informação se perdia e cada parcela nascia pendente. Como a fatura só somava compras confirmadas, parcelas futuras ficavam de fora e apareciam como "Pendente" no extrato.
- Correção em [transacoes.ts](src/lib/transacoes.ts): toda ocorrência com cartão nasce efetivada, inclusive as geradas depois pelo preenchimento mensal. Em [fatura-cartao.ts](src/lib/fatura-cartao.ts) a fatura soma todas as compras do cartão no ciclo (dados antigos que estavam pendentes passam a contar sem migração). Em [edicao-transacao.ts](src/lib/edicao-transacao.ts) "Todas as seguintes" continua propagando para parcelas de cartão.
- Reaproveitado: `confirmada: true` já existente, `cicloDoCartao`/`vencimentoDoCiclo` e a geração automática da fatura; só criei o helper `compraNoCartaoEfetivada`.
- **Como pagar a fatura (como já funciona):** no dia do vencimento aparece no Extrato a despesa "Fatura <cartão>" pendente. Toque nela e use Efetivar (ou efetive pelo painel inicial, em "Próximas"), confirmando valor e data. Só aí o saldo da conta cai. A geração roda ao abrir o app.
- Validar: lance uma despesa parcelada no cartão: todas as parcelas aparecem esmaecidas, sem "Pendente", e a fatura do ciclo soma a parcela daquele ciclo. No vencimento, "Fatura <cartão>" surge pendente no extrato.
- Não feito: limite disponível do cartão (precisaria de lógica nova; me diga se quer).

Requisitos funcionais atualizados em [REQUISITOS-FUNCIONAIS.md](docs/REQUISITOS-FUNCIONAIS.md). Testes ajustados, ainda não rodados.


---

# Valor final do parcelado

- [x] Total do parcelado no formulário

[formulario.tsx](src/components/transacoes/formulario.tsx): logo abaixo do valor, quando a recorrência é Parcelado, aparece "Total: 12x de R$ 100,00 = R$ 1.200,00", atualizando enquanto você digita o valor da parcela ou a quantidade. Reaproveitei `formatarMoeda` e `valorDigitado`; não gravo nada novo, o total é só calculado na tela. Analogia: a etiqueta do carnê, que diz "12 parcelas de X" e já soma o total para você. A quantidade usa as parcelas que serão geradas (total menos parcela atual mais 1).
Validar: nova transação, recorrência Parcelado, valor 100, total 12 parcelas: deve aparecer "Total: 12x de R$ 100,00 = R$ 1.200,00".
Requisito: no [REQUISITOS-FUNCIONAIS.md](docs/REQUISITOS-FUNCIONAIS.md), o formulário de parcelada mostra o total calculado (parcelas x valor da parcela).


---

# Fatura do cartão no extrato

- [x] Compra no cartão gera a despesa da fatura no extrato

**Causa:** a despesa da fatura só era criada quando o vencimento já tinha chegado (e só ao abrir o app). Uma compra recente ficava sem fatura nenhuma no extrato.

**Correção:** [fatura-cartao.ts](src/lib/fatura-cartao.ts) ganhou `sincronizarPagamentosFaturas`, que substitui `gerarPagamentosFaturas`. Para cada cartão ela agrupa as compras por vencimento e garante uma despesa "Fatura <cartão>" pendente na data do vencimento: cria se falta, atualiza o valor se mudou, remove se o ciclo ficou sem compras. Fatura já efetivada (paga) não é tocada. No [useFinanceStore.ts](src/stores/useFinanceStore.ts) ela roda ao abrir o app e depois de adicionar, editar, excluir ou substituir transações. Analogia: o boleto da fatura é impresso assim que você faz a primeira compra e vai sendo reimpresso com o total certo até você pagar.

**Como validar:** lance uma compra no cartão: no extrato do mês do vencimento surge "Fatura <cartão>" pendente, com o valor da compra e na data de vencimento. Lance outra compra no mesmo ciclo: o valor da fatura sobe. Compra parcelada: uma fatura por mês. Para pagar, toque na fatura e use Efetivar. Exclua a compra: a fatura pendente some.

Aproveitei `cicloDoCartao`, `vencimentoDoCiclo` e `montarPagamentoFatura`. Requisitos e [implementado/cartao-credito.md](implementado/cartao-credito.md) atualizados; testes reescritos, ainda não rodados.


---

# Limite do cartão

- [x] Limite disponível atualizado após compra parcelada

**Causa:** a tela de Cartões só mostrava o limite cadastrado e a fatura aberta do ciclo; nunca subtraía as compras do limite, e uma compra parcelada só entrava na fatura do ciclo atual.

**Correção:** [fatura-cartao.ts](src/lib/fatura-cartao.ts) ganhou `limiteUtilizado` e `limiteDisponivel`. O limite usado é a soma de todas as compras do cartão (inclusive as parcelas futuras) cuja fatura ainda não foi efetivada; ao efetivar a fatura, o valor volta ao limite. O [cartao-credito.tsx](src/components/cartoes/cartao-credito.tsx) mostra "Limite disponível" (vermelho se negativo) com "de R$ limite", e a barra mede o limite usado. Analogia: o limite é o saldo de um vale-compras; cada compra parcelada tira o valor inteiro de uma vez, e cada fatura paga devolve a parte dela.
**Como validar:** cartão com limite 2.000, compra de 100 em 3x: o disponível deve cair para R$ 1.700 de uma vez. Efetive a fatura do primeiro mês: sobe para R$ 1.800.
Requisito adicionado em [REQUISITOS-FUNCIONAIS.md](docs/REQUISITOS-FUNCIONAIS.md); testes novos, ainda não rodados.


---

# Efetivar a fatura não funcionava

- [x] Efetivar a fatura pela tela inicial

**Causa (erro meu, da sincronização de faturas):** a fatura era reconhecida pela data. Ao efetivar, a folha sugere a data de hoje; a fatura paga passava a ter outra data, a sincronização achava que o vencimento estava sem fatura e criava uma nova pendente. Para você parecia que o Efetivar não tinha feito nada (o item continuava em "Próximas"). Isso também afetaria o limite do cartão.

**Correção:** [fatura-cartao.ts](src/lib/fatura-cartao.ts) agora grava `vencimentoFatura` na fatura ([types](src/types/index.ts)) e passa a identificá-la por ele, não pela data. Faturas antigas ganham o campo automaticamente, ligadas ao vencimento mais próximo da data de pagamento. Analogia: o boleto ganhou um número de documento que não muda, mesmo que você pague em outro dia.

**Verifiquei outros lugares:** o Efetivar da tela inicial ([proximas.tsx](src/components/dashboard/proximas.tsx)), do Extrato e do Carro usam o mesmo `useEfetivar`/`editarTransacao`, então o conserto vale para todos. A sincronização só roda depois dessas operações e não altera transação que não seja fatura de cartão. O novo campo é opcional e vai no backup junto com a transação.
**Como validar:** na tela inicial, efetive "Fatura <cartão>" com uma data diferente do vencimento: ela sai de Próximas, o saldo da conta cai, não surge outra fatura pendente e o limite do cartão sobe. Teste também efetivar uma despesa comum.
Testes novos cobrem o caso; ainda não rodei.


---

# Fatura continuava pendente depois de efetivar

- [x] Fatura efetivada que ainda aparecia pendente

**Causa:** a primeira versão da sincronização (antes do campo `vencimentoFatura`) já tinha criado, nos seus dados, uma segunda fatura pendente no vencimento quando você efetivou a primeira em outra data. A correção anterior evitava novas duplicatas, mas não removia a que já estava gravada: o saldo caiu (a fatura paga existe) e a pendente repetida continuou na lista.

**Correção:** em [fatura-cartao.ts](src/lib/fatura-cartao.ts), `semFaturasRepetidas` descarta fatura pendente quando já existe outra do mesmo cartão e vencimento (a paga tem prioridade). Roda sozinha ao abrir o app e a cada alteração de transação. Analogia: dois boletos iguais do mesmo mês; o já pago fica e o repetido vai para o lixo.
**Como validar:** reabra o app; a fatura pendente repetida deve sumir de Próximas e do Extrato, e a paga continua. O saldo não muda (a pendente nunca descontou). Efetive outra fatura e confirme que não reaparece pendente.
Teste novo adicionado; ainda não rodei.


---

# Mês da fatura no cartão

- [x] Cartão mostra de qual mês é a fatura

**Causa:** o cartão mostrava só "Fatura aberta". Ela está certa (com fechamento dia 15, em 20/12 o ciclo aberto é 16/12 a 15/01, porque o dia 15 já passou e uma nova fatura começou), mas a tela não dizia qual era.
**Correção:** [cartao-credito.tsx](src/components/cartoes/cartao-credito.tsx) agora mostra "Fatura de Fevereiro/2027 (aberta)", o ciclo ("Ciclo 16/12 a 15/01") e quando vence ("Vence 05/02"). O mês segue o vencimento, como nos apps de banco. Reaproveitei `cicloDoCartao`, `vencimentoDoCiclo` e `nomeDoMes`/`periodoDe`; nenhuma lógica nova. Analogia: o cartão é uma caixa de correspondência com a etiqueta "fatura de tal mês", em vez de só "fatura".
**Como validar:** cartão com fechamento dia 15 e vencimento dia 5, hoje 20/12: deve aparecer "Fatura de Fevereiro/2027 (aberta)", "Ciclo 16/12 a 15/01" e "Vence 05/02".
Requisito atualizado em [REQUISITOS-FUNCIONAIS.md](docs/REQUISITOS-FUNCIONAIS.md).


---

# Editar compra de cotas (investimentos)

- [x] Editar a quantidade de cotas de uma compra de FII

**Causa:** só existia Comprar e Excluir; para corrigir era preciso excluir e lançar de novo.

**O que foi feito (reaproveitando o que existia):**
- [formulario-compra-fii.tsx](src/components/investimentos/formulario-compra-fii.tsx): o mesmo formulário de compra aceita uma compra existente (prop `compra`), vem preenchido e o título vira "Editar compra".
- [visao-ativo-fii.tsx](src/components/investimentos/visao-ativo-fii.tsx): ícone de lápis ao lado da lixeira em cada compra.
- [fii.ts](src/lib/fii.ts) `editarCompra` e [fii-transacoes.ts](src/lib/fii-transacoes.ts) `editarCompraComDespesa`: trocam os dados da compra mantendo o mesmo id e atualizam a despesa ligada (mesma transação, com o novo valor, data e conta). Sem preço, a despesa é removida. Store: `editarCompraFii`; tela: [investimentos.tsx](app/investimentos.tsx).
Analogia: em vez de rasgar a nota e escrever outra, você corrige o número na própria nota e o lançamento do caixa acompanha.
**Como validar:** Investimentos > ativo > aba Compras > lápis; mude a quantidade e salve: a posição e a despesa em Investimentos no extrato refletem a nova quantidade, sem despesa duplicada.
**Atenção:** dividendos já registrados guardam o valor calculado na época; editar a quantidade não os recalcula (reregistre o dividendo do mês, que atualiza a receita).
Testes novos; ainda não rodei.


---

# Preço por cota na lista de investimentos

- [x] Mostrar o preço por cota em "Seus ativos"

[linha-ativo-fii.tsx](src/components/investimentos/linha-ativo-fii.tsx): a linha agora mostra "70 cota(s) · R$ 8,44/cota" e, embaixo, a posição total. Reaproveitei `precoAtualCota` (preço atual digitado/da API, ou o preço médio de compra), o mesmo da tela do ativo. Analogia: a etiqueta da prateleira mostra o preço da unidade e o total do carrinho fica logo abaixo.
Validar: abra Investimentos; cada ativo mostra o preço por cota ao lado da quantidade. Sem preço conhecido, aparece só a quantidade.
Requisito atualizado em [REQUISITOS-FUNCIONAIS.md](docs/REQUISITOS-FUNCIONAIS.md).


---

# Mockups da lista de investimentos

5 opções de como mostrar o preço por cota, em [mockup/](mockup/): `investimentos-1-linha-simples.html` (a que está implementada hoje), `-2-preco-em-destaque`, `-3-tres-colunas`, `-4-rodape` e `-5-selo`. Abra no navegador (largura de celular). Os valores são exemplo. Aguardando sua escolha para ajustar a tela; depois pergunto se posso apagar os mocks.

Você pediu "+5": mais 5 opções (6 a 10), não a escolha da 5. A tela ficou na opção 1 até você decidir.

**Mais 5 mockups (6 a 10)** em [mockup/](mockup/): `investimentos-6-tabela-compacta`, `-7-barra-participacao`, `-8-conta-de-multiplicar`, `-9-grade-duas-colunas` e `-10-expansivel`. Escolha uma (de 1 a 10) para eu aplicar na tela.

**Mais 5 mockups (11 a 15)** em [mockup/](mockup/): `investimentos-11-ordenado-por-posicao`, `-12-variacao-do-preco`, `-13-bolinha-e-preco`, `-14-resumo-no-topo` e `-15-lado-a-lado`. A tela segue na opção 1 até você escolher (de 1 a 15).

**Mais 5 mockups (16 a 20)** em [mockup/](mockup/): `investimentos-16-faixa-lateral`, `-17-duas-linhas-alinhadas`, `-18-chips`, `-19-lista-sem-cartao` e `-20-preco-medio-vs-atual`. A tela segue na opção 1 até você escolher (de 1 a 20).

**Mais 5 mockups (21 a 25)** em [mockup/](mockup/): `investimentos-21-cartao-grande`, `-22-linha-do-tempo-compacta`, `-23-barra-de-preco`, `-24-cabecalho-fixo` e `-25-agrupado-por-faixa-de-preco`. A tela segue na opção 1 até você escolher (de 1 a 25).

**Mais 5 mockups (26 a 30)** em [mockup/](mockup/): `investimentos-26-selo-com-quantidade`, `-27-rotulo-no-valor`, `-28-detalhe-ao-segurar`, `-29-ticker-grande` e `-30-tabela-zebrada`. A tela segue na opção 1 até você escolher (de 1 a 30).

**Mais 5 mockups (31 a 35)** em [mockup/](mockup/): `investimentos-31-semaforo-de-peso`, `-32-duas-colunas-de-texto`, `-33-bloco-de-preco`, `-34-resumo-percentual` e `-35-cartao-com-icone`. A tela segue na opção 1 até você escolher.

---

# Lista de investimentos: opção 23 (barra de preço) com o tipo do fundo

- [x] Opção 23 aplicada, com o tipo (Tijolo) visível

**O que foi feito:** [linha-ativo-fii.tsx](src/components/investimentos/linha-ativo-fii.tsx) segue o mockup 23, agora com o selo do tipo (Tijolo etc.) ao lado do ticker: ticker + tipo + seta de variação, posição à direita, "70 cota(s) · R$ 8,44" embaixo e uma barra com a bolinha do preço atual entre o mínimo e o máximo de 12 meses.
**De onde vêm o mínimo e o máximo (o mockup tinha valores inventados):** a brapi.dev, que já usamos para o preço, devolve `fiftyTwoWeekLow` e `fiftyTwoWeekHigh` na mesma consulta (confirmei na documentação dela). [cotacoes-fii.ts](src/lib/cotacoes-fii.ts) lê os dois, o store grava em `faixa12Meses` no ativo ([types](src/types/index.ts)) ao atualizar cotações, e [backup.ts](src/lib/backup.ts) guarda e valida o campo. `posicaoNaFaixa12Meses` ([calculos-fii.ts](src/lib/calculos-fii.ts)) calcula onde a bolinha fica. Analogia: um termômetro com a mínima e a máxima do ano, e o preço de hoje é a marcação.
**Atenção:** a barra só aparece depois de uma atualização de cotações com token da brapi configurado (Configurações); sem isso, a linha mostra o tipo, a quantidade, o preço e a posição, sem barra.
**Como validar:** abra Investimentos com o token configurado e deixe atualizar; cada ativo mostra a barra com "mín 12m" e "máx 12m". Exporte e importe o backup: a barra continua.
Teste novo para a leitura da faixa; ainda não rodei. Mocks ainda não apagados.


---

# Excluir transferência e categorias Investimentos e Depósito

- [x] Excluir uma ponta da transferência exclui a outra
- [x] Categorias Investimentos (despesa) e Depósito disponíveis

**Transferência:** a lógica de apagar as duas pontas já existia no store (`excluirTransacao`, que remove tudo com o mesmo `transferenciaId`), mas o Extrato apagava só a linha tocada, por outro caminho. Em [transacoes.tsx](app/(tabs)/transacoes.tsx) agora uma transferência pede confirmação ("as duas pontas serão excluídas") e usa `excluirTransacao`. Nada novo na regra, só o Extrato passou a chamar a função certa. Analogia: a transferência é uma folha de papel carbono com duas vias; rasgar uma sem a outra deixava o saldo torto.
**Atenção:** transferências que você já apagou antes deixaram a outra ponta solta; exclua essas pontas soltas à mão uma vez.

**Categorias:** "Investimentos" existia só como receita (por isso não aparecia ao lançar despesa) e "Depósito" não existia. Em [categorias-default.json](src/data/categorias-default.json), Investimentos passou a "ambos" e foi criada "Deposito" (ambos, ícone de dinheiro). O app já adicionava categorias padrão novas ao abrir; em [useFinanceStore.ts](src/stores/useFinanceStore.ts) incluí um ajuste único que muda a sua categoria Investimentos de receita para ambos. Se você tinha deixado receita de propósito, edite em Categorias.
**Como validar:** reabra o app; ao lançar uma Despesa aparecem Investimentos e Deposito (e também em Receita). Crie uma transferência e exclua a despesa pelo Extrato: a receita some junto.
Não rodei os testes ainda.


---

# Mockups da tela Nova transação

5 opções em [mockup/](mockup/) para encurtar a tela (hoje a grade de categorias empurra data, conta, cartão e recorrência para baixo): `transacao-1-categorias-em-carrossel`, `-2-categoria-como-seletor`, `-3-detalhes-recolhidos`, `-4-em-passos` e `-5-recentes-e-busca`. Aguardando sua escolha; a tela não foi alterada.

**Mais 5 mockups da Nova transação (6 a 10)**, tela inteira, com nomes completos e acentuados: `transacao-6-categoria-em-folha`, `-7-secoes-em-cartoes`, `-8-categorias-em-lista`, `-9-valor-com-teclado` e `-10-barra-fixa-inferior`. A tela segue como está até você escolher (de 1 a 10).

**Mais 5 mockups da Nova transação (11 a 15), sem scroll horizontal e sem emoji:** `transacao-11-mais-usadas-e-expandir`, `-12-categorias-em-abas`, `-13-seletor-em-tela-cheia`, `-14-categoria-recolhe-ao-escolher` e `-15-abas-basico-e-detalhes`. Também troquei os emojis dos mockups 1 a 10 por um ponto simples. Preferências salvas: nada de scroll horizontal nem emoji.


---

# Nova transação: seletor de categoria em tela cheia (opção 13)

- [x] Categoria abre tela cheia com busca e lista vertical (só a lógica de categoria, como pedido)

**O que foi feito:** a grade de categorias do formulário foi trocada por um campo único. Ao tocar, abre uma tela cheia com botão de voltar, busca e uma lista vertical com ícone, nome completo e marcação da categoria atual; escolher fecha a tela e volta ao formulário.
- [seletor-categoria.tsx](src/components/transacoes/seletor-categoria.tsx): componente novo; reaproveita `ModalFormulario` (a tela cheia que já usamos em Investimentos), `Campo` (busca) e `BolinhaCategoria`.
- [busca-categoria.ts](src/lib/busca-categoria.ts): `filtrarCategoriasPorNome`, que ignora acento e maiúscula (digitar "saude" acha "Saúde"). Teste em `busca-categoria.test.ts`.
- [formulario.tsx](src/components/transacoes/formulario.tsx): o bloco da grade virou `<SeletorCategoria>`; o resto da tela não mudou (a regra de categorias por tipo e o subtipo de Alimentação continuam iguais).
Analogia: em vez de espalhar todo o cardápio na mesa, você vê só o prato escolhido e, se quiser trocar, abre o cardápio completo com busca.
**Como validar:** Nova transação: a categoria aparece como um campo; toque, busque "invest", escolha e confira que voltou ao formulário com a categoria certa. Troque Despesa/Receita e veja que a lista muda conforme o tipo. Salvar sem categoria mostra o erro embaixo do campo.
Requisito atualizado em [REQUISITOS-FUNCIONAIS.md](docs/REQUISITOS-FUNCIONAIS.md); teste novo, ainda não rodado. Mocks ainda não apagados.


---

# Cartão como opção de Conta

- [x] Cartão entra como uma das opções do seletor de Conta

**O que foi feito:** em [formulario.tsx](src/components/transacoes/formulario.tsx) o seletor "Cartão (opcional)" foi removido. O seletor "Conta" agora lista as contas e, em despesa, os cartões ("Cartão · Nubank"). Escolher um cartão grava a compra no cartão e liga à conta que a fatura debita (a regra que já existia em `mudarCartao`); escolher uma conta limpa o cartão. Em receita, só aparecem contas. Reaproveitei `Seletor` e `mudarCartao`; internamente os valores levam o prefixo `conta:` ou `cartao:` para distinguir os dois tipos.
Analogia: em vez de dois guichês (um para conta, outro para cartão), um guichê só com as duas formas de pagar.
**Como validar:** Nova despesa: o seletor Conta mostra suas contas e os cartões; escolha um cartão, salve e confira que a compra aparece esmaecida no Extrato e entra na fatura. Troque para Receita: os cartões somem da lista. Edite uma compra no cartão: o seletor já vem com "Cartão · nome" selecionado.
Requisito atualizado em [REQUISITOS-FUNCIONAIS.md](docs/REQUISITOS-FUNCIONAIS.md); sem teste novo (é só a tela). Não rodei os testes.


---

# Mockups da recorrência

5 opções em [mockup/](mockup/) (sem scroll horizontal, sem emoji): `recorrencia-1-cartoes-com-descricao`, `-2-interruptor-repetir`, `-3-seletor-em-tela-cheia`, `-4-parcelas-com-previa` e `-5-frase-interativa`. Hoje a Recorrência é uma fila de 4 chips quebrada em duas linhas ("Recorrente (personalizado)" é longo), sem explicar a diferença entre eles; parcelada pede "parcela atual" e "total" sem prévia. Aguardando sua escolha; a tela não foi alterada.


---

# Recorrência: interruptor "Repetir" (opção 2, só a lógica)

- [x] Recorrência com interruptor Repetir e resumo em frase

**O que foi feito:** em [formulario.tsx](src/components/transacoes/formulario.tsx) a fila de 4 chips virou:
1. Interruptor "Repetir esta transação" (desligado = única; ligar começa em "Todo mês").
2. Ligado: 3 chips curtos, "Todo mês", "Parcelada" e "A cada N dias", e os campos de cada tipo que já existiam (parcela atual/total, intervalo em dias).
3. Uma caixa com o resumo em frase, por exemplo "Repete 12 vez(es), uma por mês, sempre no dia 20. Termina em 20/11/2027", que muda ao digitar.
- [resumo-recorrencia.ts](src/lib/resumo-recorrencia.ts): função pura que monta a frase (reaproveita `adicionarMeses` e `formatarData`), com teste em `resumo-recorrencia.test.ts`. Sem frase quando os números são inválidos.
- Não mudou o que é gravado: os mesmos quatro tipos de recorrência (`unica`, `recorrente`, `parcelado`, `recorrente_personalizado`), então edição, geração de ocorrências e backup seguem iguais. Só a tela de escolha mudou. Visual do mockup (cores, caixa) só aproximado; ajusto se quiser.
Analogia: o interruptor é a pergunta "isso se repete?"; só quem responde sim vê as perguntas seguintes.
**Como validar:** Nova transação: o interruptor vem desligado; ligue e veja "Todo mês" com a frase; escolha Parcelada com 12 parcelas e veja a data final; "A cada N dias" pede o intervalo. Edite uma transação parcelada existente: o interruptor já vem ligado em "Parcelada".
Requisito atualizado; teste novo, ainda não rodei.


---

# Carro: abastecer informando só o hodômetro; fim do "Atualizar km"

- [x] Abastecimento pede o km do hodômetro; o app calcula km rodados, eficiência e estima o tanque

**O que foi feito:**
- Novo campo `kmHodometro` na transação ([types](src/types/index.ts)), digitado em "Km do hodômetro" no formulário de combustível e na folha de Efetivar ([formulario.tsx](src/components/transacoes/formulario.tsx), [folha-confirmar.tsx](src/components/transacoes/folha-confirmar.tsx), [confirmacao.ts](src/lib/confirmacao.ts)). Entra no backup ([backup.ts](src/lib/backup.ts)).
- [carro.ts](src/lib/carro.ts): `listarAbastecimentosBase` calcula os km rodados pela diferença para o hodômetro do abastecimento anterior (ou usa o "km rodados" antigo se for dado antigo). `listarAbastecimentos` (consumo, custo por km, gráfico) segue igual para quem consome, só com os que têm km rodados. Hodômetro menor que o anterior é ignorado em vez de dar km negativo.
- Tanque: sem pedir km, o nível é a razão entre os dias desde o último abastecimento e a média dos 3 últimos ciclos (você abastece na reserva, então cada ciclo é um tanque). A mensagem agora diz "faltam ~N dias". Removi o botão e a folha "Atualizar km" ([carro.tsx](app/carro.tsx)); `leituraKm` ficou só como campo antigo na configuração, sem uso.
Analogia: antes você precisava ler o velocímetro todo dia; agora você anota o odômetro só na bomba, e o app subtrai as duas anotações para saber quanto você andou com aquele tanque.
**Como validar:** lance dois abastecimentos de combustível com hodômetros crescentes (ex.: 48.000 e 48.480) e litros; na tela Carro o segundo mostra o consumo (480 km / litros) e o tanque aparece em % pelos dias. O primeiro abastecimento com hodômetro não mostra consumo. A tela não tem mais "Atualizar km".
**Atenção:** a estimativa do tanque por dias erra se você mudar o ritmo de uso (viagem, semana parada); quanto mais abastecimentos, melhor.
Testes atualizados e novos; não rodei.


---

# Carro: removido o cartão "Tanque" abaixo da calibragem

- [x] Cartão "Tanque" abaixo dos quadradinhos removido

[carro.tsx](app/carro.tsx): o cartão que repetia o título "Tanque" saiu. A mensagem ("Tanque tranquilo" etc.) e a estimativa de dias passaram para dentro do quadradinho "Tanque" (o da porcentagem), para a informação não se perder. A sugestão de ajustar a repetição do combustível, que morava nesse cartão, continua, num cartão próprio que só aparece quando há sugestão.
**Como validar:** na tela Carro existe um único "Tanque" (o quadradinho com a % e a mensagem); abaixo dos quadradinhos vem direto o cartão de Consumo. Não rodei os testes.
