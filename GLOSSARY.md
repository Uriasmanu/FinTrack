# FinTrack

Aplicativo pessoal de controle financeiro, usado por uma única pessoa, que registra receitas, despesas, metas e compras de mercado.

## Language

### Movimentações

**Transação**:
Um lançamento de **Receita** ou **Despesa** em uma **Conta**, com data, valor e **Categoria**.
_Avoid_: Lançamento, movimento

**Receita**:
**Transação** que aumenta o saldo de uma **Conta**.
_Avoid_: Entrada, ganho

**Despesa**:
**Transação** que diminui o saldo de uma **Conta**.
_Avoid_: Saída, gasto

**Transferência**:
Movimentação entre duas **Contas** do usuário, registrada como **Transações** de categoria especial que não contam como **Receita** nem **Despesa** nos totais.
_Avoid_: Movimentação interna

**Confirmada**:
Estado de uma **Transação** que já aconteceu e por isso entra no saldo; as não confirmadas são **Próximas Transações**.
_Avoid_: Efetivada, paga

**Próxima Transação**:
**Transação** ainda não **Confirmada**, normalmente de data futura.
_Avoid_: Agendada, pendente

**Recorrência**:
Modo como uma **Transação** se repete: única, recorrente, recorrente personalizada ou parcelada.
_Avoid_: Repetição

**Parcelamento**:
**Recorrência** em que um valor é dividido em um número fixo de parcelas, todas ligadas por um mesmo grupo.
_Avoid_: Prestação

### Estrutura

**Conta**:
Lugar onde o dinheiro do usuário fica (corrente, poupança, investimento ou ticket), com um saldo inicial.
_Avoid_: Carteira

**Saldo**:
Saldo inicial da **Conta** somado às **Transações** **Confirmadas** até hoje.
_Avoid_: Total

**Categoria**:
Classificação de uma **Transação**, com nome, cor e ícone, válida para receita, despesa ou ambas.
_Avoid_: Tag, tipo

**Cartão**:
Cartão de crédito com limite, dia de fechamento e dia de vencimento, ao qual uma **Transação** pode estar ligada.
_Avoid_: Cartão de débito

### Planejamento

**Meta**:
Objetivo de guardar um **Valor Alvo** até uma data, acompanhado pelo valor já acumulado.
_Avoid_: Objetivo, sonho

**Valor Alvo**:
Quantia que a **Meta** quer atingir; nas metas predefinidas é o **Salário** vezes um **Multiplicador**.
_Avoid_: Objetivo, teto

**Salário**:
Renda mensal informada pelo usuário, base para calcular as metas predefinidas.
_Avoid_: Renda, ganho mensal

**Multiplicador**:
Fator configurável aplicado ao **Salário** para dar o **Valor Alvo** de uma meta predefinida (viver de renda, reserva de emergência, guardar por mês, conta fixa, lazer).
_Avoid_: Percentual, taxa

### Módulos paralelos

Não afetam o **Saldo** nem entram no extrato de **Transações**.

**Ativo FII**:
Fundo imobiliário que o usuário possui, com cotas compradas e histórico de dividendos.
_Avoid_: Ação, papel

**Compra de Mercado**:
Registro de uma ida ao mercado, com data e uma lista de **Itens de Mercado**.
_Avoid_: Compra, nota

**Item de Mercado**:
Produto de uma **Compra de Mercado**, com nome, marca, unidade, preço unitário e quantidade.
_Avoid_: Produto

**Catálogo de Mercado**:
Lista de nomes e marcas de **Itens de Mercado** já comprados, usada para autocompletar e preencher o último preço.
_Avoid_: Cadastro de produtos
