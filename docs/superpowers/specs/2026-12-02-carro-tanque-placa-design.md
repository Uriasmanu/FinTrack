# Carro: tanque sem dados e placa — decisões

Decisões fechadas em entrevista com a usuária em 2026-12-02. Vocabulário em `GLOSSARY.md`. Nenhuma decisão desta rodada virou ADR — são comportamentos reversíveis, sem trade-off real.

## Tanque sem Ciclo do Tanque real

- Diagnóstico: "Atualizar km" salvava certo (`config.leituraKm`), mas o tanque nunca tinha um Abastecimento de referência porque nenhuma Despesa de Combustível confirmada tinha Litros/Km preenchidos (campos opcionais na folha de confirmar). Sem isso, não existe Ciclo do Tanque e o tanque não tem o que animar.
- Em vez de pedir uma estimativa manual (descartado), o tanque passa a aparecer **100% cheio** sempre que não houver Ciclo do Tanque real (0 ou 1 Abastecimento com Litros+Km confirmado), com a mesma cor e mensagem do estado normal ("Tanque tranquilo") — sem sinalizar que é um valor assumido.
- Nesse estado, o toque no tanque não abre detalhes (não há dias/km reais para mostrar) e o botão "Atualizar km" continua visível.
- Assim que existirem 2 Abastecimentos reais com Litros+Km (primeiro Ciclo do Tanque de verdade), o cálculo real assume sozinho, sem aviso.
- Preencher Litros/Km nas Despesas de Combustível já confirmadas fica a critério da usuária; não foi feito automaticamente.

## Placa

- Nova **Placa** do carro, mostrada na mesma linha do modelo ("Peugeot 208 1.0 · ABC1D23"), tocável para abrir uma folha de edição.
- Texto livre (ela usa padrão Mercosul, mas o campo não valida formato), salvo em maiúsculas automaticamente.
- O modelo do carro continua fixo no código, fora do escopo.
