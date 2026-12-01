# Contagem de finalizações fica na própria Finalização

Cada **Técnica** do **Tipo** Finalização guarda dois contadores independentes, **Finalizei** e **Finalizaram**. As listas por posição dentro das técnicas de outros Tipos deixam de existir. Substitui parte do ADR 0004.

O usuário quer ver quais finalizações mais usa e por quais é mais finalizado, não de qual posição cada uma saiu; isso alimenta um radar com duas séries.

## Considered Options

- **Listas por posição (ADR 0004)**: guardam de qual técnica saiu cada finalização, mas o usuário não usa essa informação.
- **Contadores na Finalização**: perdem a posição de origem e simplificam o registro e o radar.

## Consequences

- A posição de origem não pode ser reconstruída depois.
- A trava de Tipo da Finalização citada em listas deixa de existir; trocar uma Finalização com contagem para outro Tipo pede confirmação e apaga os contadores.
- Os contadores entram no `parseBackup` e na exportação.
