# Melhorias pós-uso do FinTrack: decisões

Decisões fechadas em entrevista com a usuária em 2026-12-01. Vocabulário em `GLOSSARY.md`; decisões difíceis de reverter em `docs/adr/0005` e `0006`.

## Jiu-jitsu

- O Tipo Contenção vira **Controle** (a pegada nas costas é Controle). Entram os Tipos **Chamada para guarda** e **Queda**. Os dados existentes de Contenção viram Controle.
- Cada técnica do Tipo Finalização tem dois contadores independentes, **Finalizei** e **Finalizaram**. Cada um tem botão "+1" e um desfazer próprio, que nunca passa de 0. As listas por posição das outras técnicas saem; ao migrar, somar por Finalização.
- Trocar o Tipo de qualquer técnica é livre. Uma Finalização com contadores maiores que zero trocada de Tipo pede confirmação e perde os contadores.
- Novo radar na aba "Placar" da tela de jiu-jitsu (o nome "Finalizações" confundiria com o chip do Tipo Finalização): eixos são as Finalizações (até 8 com maior soma), duas séries sobrepostas (Finalizei e Finalizaram). Menos de 3 Finalizações mostra lista.
- Bug: rótulos do radar cortados nas laterais.

## Transações e Contas

- "Saldo do mês" vira **Previsto no Fim do Mês**: saldo inicial + Confirmadas antes do mês + todas as do mês.
- Popup de calculadora (+ − × ÷) ao lado do campo valor do formulário de transação.
- "Próximas transações" mostra 3 (era 5), mantendo o filtro atual: pendentes do mês exibido e, no mês atual, só de hoje em diante. A usuária confirmou que a lista aparecia; o suposto bug era engano dela.
- Confirmar abre uma folha com valor previsto e data de hoje. O que mudar vale só para aquela ocorrência (a data nova pode mudar o mês dela). Não guarda data prevista. A folha de combustível se junta a ela.

## Mercado

- "Nova compra" na aba Mercado e o import criam uma Despesa ligada (ADR 0005): conta, cartão opcional, categoria Alimentação editável, switch Confirmada (ligado), descrição "Compra de mercado (origem)". Valor da Despesa travado, vindo dos itens, taxas e descontos. Excluir uma exclui a outra. Lançar só a despesa com categoria continua igual.
- **Departamento** opcional no Produto (tela diz "Categoria"). Lista inicial: Mercearia, Grãos e Cereais, Carnes e Peixes, Frios e Laticínios, Hortifrúti, Padaria e Biscoitos, Doces e Besteiras, Bebidas, Limpeza, Higiene Pessoal, Bazar e Utilidades, Pet e Outros. Sem Departamento aparece como "Sem categoria".
- Import e instruções da IA: campo opcional `categoria`, lista embutida nas instruções, catálogo prevalece. JSON sem `categoria` continua válido.
- Todo Produto é acompanhado: ao registrar nova compra de um Produto já comprado, a **Sobra** vem com 0 e pode ser editada. Mostra "Comprou N, durou D dias, sobraram S" e sugere a quantidade do próximo ciclo. Aviso (cartão do produto e notificação local) quando restar 10% do ciclo, após 1 ciclo completo.
- Gráficos: gasto por dia do mês e gasto por Departamento.

## Carro

- Abastecimento aceita valor, litros e **Preço por Litro**: com dois deduz o terceiro; com os três, o valor total prevalece. O Preço por Litro passa a ser guardado.
- Cada Abastecimento confirmado fecha um **Ciclo do Tanque** (dias e Km Rodados desde o anterior). Switch "Não foi perto da reserva" (desligado) tira o ciclo da média.
- Atalho "Atualizar km" na tela do carro guarda a leitura do hodômetro parcial.
- Animação do tanque: nível = maior entre dias gastos ÷ dias do ciclo e km ÷ km do ciclo; referência é a média dos últimos 3 ciclos; atenção a partir de 80%, reserva a partir de 100%; toque mostra dias e km gastos e o que falta. Sem 1 ciclo, mostra mensagem.

## Exportação

- Todo campo novo entra em `parseBackup` e no `DadosApp`. Rascunho de Mercado e dados corrompidos ficam fora.
