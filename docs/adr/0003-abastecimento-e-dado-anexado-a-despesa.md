# Abastecimento é dado anexado à Despesa, não um registro próprio

O **Abastecimento** é uma **Despesa** da categoria Combustível com **Litros** e **Km Rodados** opcionais, guardados na própria **Transação**. Não existe entidade Abastecimento nem Veículo: o app acompanha um carro só, e o gasto com gasolina já é lançado como Despesa recorrente a cada 15 dias, então o dado novo vai onde o gasto já está.

## Considered Options

- **Abastecimento como registro próprio que cria a Despesa**: daria um histórico separado, mas duplicaria um gasto que já existe na recorrência e exigiria manter os dois sincronizados ao editar ou excluir.
- **Abastecimento sem Despesa, fora do Saldo**: evitaria mexer em **Transação**, mas o gasto apareceria em dois lugares e o extrato ficaria incompleto.

## Consequences

- `Transacao` ganha `litros` e `kmRodados`, ambos opcionais, que só valem na categoria Combustível e são descartados ao trocar de categoria.
- Cada ocorrência de uma recorrência guarda os próprios Litros e Km Rodados; editar "esta e as seguintes" nunca os copia para as outras.
- O **Consumo** (Km Rodados ÷ Litros) só existe para Abastecimentos com os dois campos preenchidos.
- A **Calibragem** é um registro à parte, sem relação com o **Saldo**; o **Intervalo de Calibragem** é uma configuração do app, e os **Lembretes** não entram no backup.
