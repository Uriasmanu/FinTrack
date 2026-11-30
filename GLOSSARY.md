# FinTrack

Aplicativo pessoal de controle financeiro, usado por uma única pessoa, que registra receitas, despesas, metas, compras de mercado, o consumo e a calibragem do carro e as técnicas de jiu-jitsu.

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

### Mercado

Também não afeta o **Saldo**. Existe para saber se o preço dos produtos subiu ou desceu e se vale trocar de marca.

**Compra de Mercado**:
Registro de uma ida ao mercado ou de um pedido de entrega, com data, **Origem da Compra**, **Itens de Mercado**, **Taxas de Compra** e **Descontos de Compra**.
_Avoid_: Compra, nota

**Origem da Compra**:
Canal em que a **Compra de Mercado** foi feita: iFood, presencial ou outra.
_Avoid_: Loja, plataforma

**Produto**:
O que se compara ao longo do tempo: um nome genérico mais uma marca, como "Creme de leite" da Mococa. O tamanho da **Embalagem** não faz parte dele.
_Avoid_: Item, mercadoria

**Item de Mercado**:
Linha de uma **Compra de Mercado**: um **Produto** com sua **Embalagem**, a quantidade comprada e o preço efetivamente pago.
_Avoid_: Linha, produto

**Embalagem**:
Quantidade e unidade em que um **Produto** foi vendido numa compra, como 200 g ou 1,2 kg pesados.
_Avoid_: Tamanho, peso

**Preço por Unidade Base**:
Preço pago por kg, por L ou por unidade, que permite comparar o mesmo **Produto** em **Embalagens** diferentes.
_Avoid_: Preço unitário, preço médio

**Taxa de Compra**:
Custo da **Compra de Mercado** que não é de um **Produto**, como entrega ou serviço, e que nunca entra no preço comparado.
_Avoid_: Taxa ifood, frete

**Desconto de Compra**:
Abatimento do total da **Compra de Mercado** que não pertence a um **Item de Mercado**, como um cupom.
_Avoid_: Cupom, promoção

**Catálogo de Mercado**:
Lista dos **Produtos** já comprados, usada para autocompletar e preencher a última **Embalagem**.
_Avoid_: Cadastro de produtos

**Consulta de Preço**:
Busca de um nome de **Produto** que mostra, por marca, o último **Preço por Unidade Base** pago, se subiu ou desceu e qual marca está mais barata.
_Avoid_: Comparativo, pesquisa de preço

### Carro

O app acompanha um único carro, que usa só gasolina. O **Abastecimento** é uma **Despesa** comum e por isso afeta o **Saldo**; a **Calibragem** não.

**Abastecimento**:
**Despesa** da categoria Combustível que tem **Litros** e **Km Rodados** anotados.
_Avoid_: Reabastecimento, gasto com gasolina

**Litros**:
Quantidade de gasolina colocada em um **Abastecimento**.
_Avoid_: Volume

**Km Rodados**:
Distância que o hodômetro parcial marcou desde o **Abastecimento** anterior, anotada antes de zerá-lo; não é o odômetro total do carro.
_Avoid_: Odômetro, quilometragem

**Consumo**:
Quilômetros por litro de um **Abastecimento**, ou seja, **Km Rodados** divididos por **Litros**, supondo que todo abastecimento enche o tanque.
_Avoid_: Média, rendimento

**Calibragem**:
Registro de que os pneus foram calibrados, com a data e, opcionalmente, a pressão.
_Avoid_: Manutenção

**Intervalo de Calibragem**:
Dias entre uma **Calibragem** e o **Lembrete** da próxima; 15 por padrão e configurável.
_Avoid_: Prazo, frequência

**Lembrete**:
Notificação local do aparelho, num horário configurável, avisando de uma **Despesa** a pagar ou de uma **Calibragem** a fazer.
_Avoid_: Alerta, alarme

### Jiu-jitsu

Também não afeta o **Saldo**. Existe para ver o quanto o usuário domina cada **Técnica** que treina.

**Técnica**:
Movimento de jiu-jitsu que o usuário cadastra com um nome, um **Tipo** e uma **Confiança**.

**Tipo**:
Classificação fixa de uma **Técnica**: Guarda, Passagem, Contenção, Raspagem ou Finalização.
_Avoid_: Categoria

**Confiança**:
Nota inteira de 0 a 10 que o usuário dá à própria segurança para executar uma **Técnica**.
_Avoid_: Nível, nota

**Finalização**:
**Técnica** do **Tipo** Finalização, como o triângulo ou o armlock.

**Finalização Sofrida**:
Linha de uma **Técnica** de outro **Tipo** com uma **Finalização** e o número de vezes em que o usuário foi finalizado por ela estando naquela **Técnica**.

**Finalização Aplicada**:
Linha de uma **Técnica** de outro **Tipo** com uma **Finalização** e o número de vezes em que o usuário finalizou com ela a partir daquela **Técnica**.
