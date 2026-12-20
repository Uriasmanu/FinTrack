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
