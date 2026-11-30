# Carro: abastecimento, consumo, calibragem e lembretes — design

Decisões de domínio em [GLOSSARY.md](../../../GLOSSARY.md) (seção "Carro") e em [ADR 0003](../../adr/0003-abastecimento-e-dado-anexado-a-despesa.md).

## Intenção

O usuário tem um carro, só usa gasolina e já lança o abastecimento como **Despesa** recorrente a cada 15 dias. Quer anotar **Litros** e **Km Rodados** nessa Despesa para saber o **Consumo** (km/L) e ver, num gráfico, como o carro está indo. Quer também registrar a **Calibragem** dos pneus e receber **Lembretes** de pagar Despesas e de calibrar.

## Objetivos

- Anotar Litros e Km Rodados na própria Despesa de Combustível, sem criar registro paralelo.
- Mostrar Consumo, média, preço por litro, custo por km e um gráfico dos últimos abastecimentos.
- Lembrar de calibrar os pneus a cada 15 dias e de pagar Despesas não confirmadas.

## Não-objetivos e anti-objetivos

- Sem entidade Veículo, sem vários carros, sem outro combustível (etanol, diesel).
- Sem odômetro total: o Km vem do hodômetro parcial.
- Sem servidor nem notificação push; tudo local ([ADR 0001](../../adr/0001-mobile-local-only.md)).
- Sem comparação etanol × gasolina, sem recomendação de pressão dos pneus.
- Anti-objetivo: o módulo não pode duplicar gasto no Saldo. O Abastecimento é a Despesa que já existe.

## Abordagens consideradas

- **Dado anexado à Despesa (escolhida):** `litros` e `kmRodados` opcionais na Transação. Reaproveita a recorrência existente e não cria nada para sincronizar.
- **Registro próprio que cria a Despesa:** descartada; duplicaria o gasto já lançado e exigiria sincronia ao editar e excluir.
- **Abastecimento fora do Saldo:** descartada; o gasto apareceria em dois lugares.

## Modelo de dados

- `Transacao` ganha `litros?: number` e `kmRodados?: number`. Só valem em Despesa da categoria Combustível (`CATEGORIA_COMBUSTIVEL`, por id); em qualquer outra são descartados ao salvar.
- Novo `Calibragem { id, data (AAAA-MM-DD), psi? }`; `DadosApp.calibragens: Calibragem[]`.
- `Config` ganha `intervaloCalibragemDias` (padrão 15) e `horaLembrete` (padrão "09:00"); `lembretesAtivos` (padrão true).
- Backup: `parseBackup` aceita backups sem `calibragens` (vira `[]`), valida cada calibragem (id texto, data real, psi número positivo) e descarta `litros` e `kmRodados` que não sejam número finito maior que zero. Os defaults de config entram como os demais.

## Regras de cálculo (funções puras em `src/lib/carro.ts`)

- Conta como Abastecimento: Despesa **Confirmada** de Combustível com `litros > 0` e `kmRodados > 0`, ordenada por data.
- **Consumo** = `kmRodados / litros`. Todo abastecimento é tanque cheio.
- Preço por litro = `valor / litros`. Custo por km = `valor / kmRodados`.
- **Média** dos últimos 5 = soma dos Km ÷ soma dos Litros desses 5 (ponderada, não média de médias).
- **Tendência:** média dos últimos 5 contra a média ponderada de todos os anteriores a eles; abaixo de 1% de variação é "estável"; sem anteriores, sem seta. Ao contrário do Mercado, **subiu é verde e desceu é vermelho** (mais km por litro é melhor).
- **Gráfico:** últimos 12 Abastecimentos, um ponto por abastecimento, em ordem de data, com linha tracejada na média ponderada de todos. Menos de 2 pontos mostra uma mensagem em vez do gráfico.
- **Calibragem:** vence em `última.data + intervaloCalibragemDias`. A tela mostra dias restantes ou "atrasada há N dias". Sem registro, mostra "Registrar primeira calibragem".

## Telas

- **Carro** (`app/carro.tsx`, tela de pilha aberta por uma linha "Carro" em Mais): último Consumo, média com seta, preço por litro e custo por km do último abastecimento, gráfico, situação da calibragem com botão "Registrar calibragem" (data com padrão hoje, PSI opcional) e lista curta das últimas calibragens com exclusão.
- **Formulário de transação:** quando a categoria é Combustível, aparecem os campos "Litros" e "Km" (opcionais, teclado decimal; vírgula e ponto valem igual).
- **Efetivar:** ao efetivar uma Despesa de Combustível que ainda não tem Litros ou Km, abre uma folha com Valor (para acertar o preço real), Litros e Km, com "Salvar" e "Pular". Pular efetiva do mesmo jeito.
- **Configurações:** seção "Lembretes" com chave liga/desliga, horário e o Intervalo de Calibragem.

## Edição de série

`aplicarEdicao` já copia só valor, categoria, subtipo e data às ocorrências seguintes. Litros e Km são da ocorrência editada e **nunca** vão para as outras. Trocar a categoria para outra que não Combustível zera os dois.

## Lembretes

- Notificações locais com `expo-notifications`, planejadas por uma função pura `planejarLembretes(dados, agora)` em `src/lib/lembretes.ts` e aplicadas por um adaptador fino que cancela tudo e reagenda.
- **Pagamento:** uma notificação por dia com Despesas não Confirmadas, no dia do vencimento, na `horaLembrete`, para os próximos 60 dias. Horário que já passou hoje não gera aviso. Atrasadas não repetem.
- **Calibragem:** no dia do vencimento, na `horaLembrete`. Se já venceu, uma notificação por dia nos próximos 14 dias, até haver novo registro. Sem nenhuma calibragem registrada, não há aviso.
- No máximo 60 notificações agendadas, as mais próximas primeiro.
- Reagenda ao abrir o app e depois de qualquer mudança em transações, calibragens ou config. Lembretes não entram no backup.
- Permissão pedida na primeira abertura do app novo; se negada, Configurações mostra o aviso. Android 13 ou mais novo exige canal e permissão em tempo de execução. O horário pode atrasar um pouco (economia de bateria).
- Tocar na notificação abre o Extrato (pagamento) ou a tela Carro (calibragem).

## Restrições

- Duas dependências nativas novas, `expo-notifications` e `react-native-svg`, instaladas com `npx expo install` (versões do SDK 57), mais o plugin de notificações no `app.json`. Exigem um novo build EAS.
- Testes unitários só de funções puras em `src/lib` (carro, lembretes, edição de série, validação, backup). Nada de teste de repositório. Notificação, gráfico e telas são verificados em aparelho.
- Comentários curtos, no máximo 2 linhas, conforme a convenção do dono.

## Suposições a conferir

- A Despesa recorrente de gasolina do usuário já está na categoria Combustível. Se estiver em Transporte, ele troca a categoria para os campos aparecerem.
- Só Despesas **Confirmadas** contam como Abastecimento no Consumo.

## Deixado ao construtor

- Escolha de cores, espaçamentos e eixos do gráfico, dentro do tema existente.
- Texto exato das notificações e das mensagens vazias.
- Como o adaptador de notificações observa mudanças no store.
