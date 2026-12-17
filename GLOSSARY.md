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

**Previsto no Fim do Mês**:
Saldo inicial da **Conta** somado às **Transações** **Confirmadas** anteriores ao mês e a todas as **Transações** do mês, confirmadas ou não.
_Avoid_: Saldo do mês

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

**Segmento FII**:
Classificação interna do Ativo FII: Tijolo, Papel, Híbrido ou Fundo de fundos (FoF).

### Mercado

Existe para saber se o preço dos produtos subiu ou desceu, se vale trocar de marca e se a quantidade comprada dura o ciclo. Só afeta o **Saldo** por meio da **Despesa** ligada a uma **Compra de Mercado**.

**Compra de Mercado**:
Registro de uma ida ao mercado ou de um pedido de entrega, com data, **Origem da Compra**, **Itens de Mercado**, **Taxas de Compra** e **Descontos de Compra**. Registrada pela aba Mercado, gera uma **Despesa** ligada a ela, cujo valor é o total da compra.
_Avoid_: Compra, nota

**Rodada de Compra**:
Período de planejamento de uma **Compra de Mercado**, aberto quando o usuário seleciona **Produtos** com **Repõe Regularmente** e fechado quando ele salva a compra. Pode durar vários dias; cada **Produto** selecionado vira uma linha da compra, preenchida aos poucos até o preço, marca e **Embalagem** ficarem certos.
_Avoid_: Lista de compras, carrinho

**Origem da Compra**:
Canal em que a **Compra de Mercado** foi feita: iFood, presencial ou outra.
_Avoid_: Loja, plataforma

**Produto**:
O que se compara ao longo do tempo: um nome genérico mais uma marca, como "Creme de leite" da Mococa. O tamanho da **Embalagem** não faz parte dele. Pode existir sem nenhuma **Compra de Mercado** ainda, quando cadastrado só por causa do **Repõe Regularmente**.
_Avoid_: Item, mercadoria

**Repõe Regularmente**:
Marcação de um **Produto**, ligada e desligada a qualquer momento, dizendo que ele entra como candidato toda vez que uma nova rodada de compra é montada. Não exige marca, **Embalagem** nem preço definidos.
_Avoid_: Favorito, lista fixa

**Quantidade Costumeira**:
Quantidade e unidade que o usuário espera comprar de um **Produto**, editada manualmente por ele. Só é usada para preencher uma linha nova quando o **Produto** ainda não tem nenhuma **Compra de Mercado** no histórico; havendo histórico, a linha nova usa os dados da compra mais recente.
_Avoid_: Quantidade padrão, estoque mínimo

**Item de Mercado**:
Linha de uma **Compra de Mercado**: um **Produto** com a quantidade comprada e o preço efetivamente pago. A **Embalagem** é opcional; quando ausente, o **Item de Mercado** fica de fora da comparação de **Preço por Unidade Base**.
_Avoid_: Linha, produto

**Vendido por Peso**:
**Item de Mercado** cobrado pelo peso real, como carne de açougue: a **Embalagem** é o peso pesado, a quantidade é 1 e o preço pago é peso × preço por kg. Peso, preço por kg e total se deduzem entre si.
_Avoid_: Item a granel

**Departamento**:
Grupo opcional de um **Produto** (Mercearia, Limpeza, Doces e Besteiras etc.), usado para ver para onde vai o gasto do mês. Na tela aparece como "Categoria".
_Avoid_: Categoria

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
Lista de **Produtos** conhecidos pelo app, usada para autocompletar, preencher a última **Embalagem** e montar a rodada de compra a partir do **Repõe Regularmente**. Inclui tanto os já comprados quanto os cadastrados sem compra ainda.
_Avoid_: Cadastro de produtos

**Consulta de Preço**:
Busca de um nome de **Produto** que mostra, por marca, o último **Preço por Unidade Base** pago, se subiu ou desceu e qual marca está mais barata.
_Avoid_: Comparativo, pesquisa de preço

**Sobra**:
Quantidade de um **Produto** que ainda havia em casa quando uma nova **Compra de Mercado** dele foi registrada; 0 por padrão, e 0 quer dizer que acabou.
_Avoid_: Estoque

**Duração do Produto**:
Dias que a quantidade comprada de um **Produto** durou, calculados a partir da **Sobra** e do intervalo até a compra seguinte.
_Avoid_: Validade

### Carro

O app acompanha um único carro, que usa só gasolina. O **Abastecimento** é uma **Despesa** comum e por isso afeta o **Saldo**; a **Calibragem** não.

**Placa**:
Identificação do carro, mostrada junto do modelo na aba Carro; editável a qualquer momento, sem formato fixo.
_Avoid_: Modelo

**Abastecimento**:
**Despesa** da categoria Combustível que tem **Litros** e **Km Rodados** anotados.
_Avoid_: Reabastecimento, gasto com gasolina

**Litros**:
Quantidade de gasolina colocada em um **Abastecimento**.
_Avoid_: Volume

**Km Rodados**:
Distância que o hodômetro parcial marcou desde o **Abastecimento** anterior, anotada antes de zerá-lo; não é o odômetro total do carro.
_Avoid_: Odômetro, quilometragem

**Preço por Litro**:
Preço da gasolina em um **Abastecimento**; entre valor pago, **Litros** e **Preço por Litro**, o app deduz o terceiro quando recebe dois.
_Avoid_: Preço da gasolina

**Ciclo do Tanque**:
Dias e **Km Rodados** entre um **Abastecimento** e o seguinte, supondo que o usuário sempre abastece perto da reserva; é a referência para mostrar quanto do tanque resta.
_Avoid_: Autonomia, Ciclo de Reserva

**Intervalo Sugerido**:
Média em dias dos últimos 3 **Ciclos do Tanque** válidos, oferecida como novo intervalo da **Recorrência** personalizada de Combustível; só vale se o usuário aceitar.
_Avoid_: Intervalo automático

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
Classificação fixa de uma **Técnica**: Chamada para guarda, Guarda, Passagem, Controle, Raspagem, Queda ou Finalização. A pegada nas costas é do Tipo Controle.
_Avoid_: Categoria, Contenção

**Confiança**:
Nota inteira de 0 a 10 que o usuário dá à própria segurança para executar uma **Técnica**. A nota base vale contra faixa branca e parceiro leve; notas por **Contexto** são opcionais.
_Avoid_: Nível, nota

**Contexto**:
Situação em que uma **Confiança** vale: parceiro pesado ou uma faixa (azul, roxa, marrom, preta). Leve e pesado seguem a sensação do usuário em relação a si mesmo.
_Avoid_: Cenário, Condição

**Defesa**:
Nota inteira de 0 a 10 que o usuário dá à própria capacidade de neutralizar uma **Técnica** quando ela é aplicada nele (escapar, defender, reter guarda). Opcional e sem **Contexto**; vale para todos os **Tipos**.
_Avoid_: Escape, Contra-ataque

**Só Defesa**:
Marca de uma **Técnica** que o usuário não executa, apenas defende; ela fica fora da média e do radar de **Confiança**.
_Avoid_: Técnica do adversário

**Dominada**:
**Técnica** com **Confiança** contra pesados de 6 ou mais, sinal de que o usuário sabe executá-la de verdade, sem depender de peso. Técnica sem nota nesse **Contexto** não é dominada.
_Avoid_: Aprendida

**Finalização**:
**Técnica** do **Tipo** Finalização, como o triângulo ou o armlock.

**Finalizei**:
Contador de uma **Finalização** com o número de vezes em que o usuário finalizou alguém com ela. Só aumenta, não se desconta do **Finalizaram**.
_Avoid_: Finalização Aplicada, Fiz

**Finalizaram**:
Contador de uma **Finalização** com o número de vezes em que o usuário foi finalizado por ela. Só aumenta, não se desconta do **Finalizei**.
_Avoid_: Finalização Sofrida, Fui
