# Mercado, Jiu-jitsu e Extrato: decisões

Decisões fechadas em entrevista com a usuária em 2026-12-02. Vocabulário em `GLOSSARY.md`. Nenhuma decisão desta rodada foi difícil de reverter o bastante para virar ADR — são ajustes de disposição de tela usando termos já existentes.

## Mercado

- O card de cada Produto na aba Mercado passa a mostrar a quantidade/peso comprado e o total pago da última Compra em destaque (ex.: "2,114 kg · R$ 57,04"), porque sem a quantidade o usuário não sabe se um preço maior é alta real ou só pediu mais. O **Preço por Unidade Base** (ex.: "R$ 26,98/kg") e o selo de variação ficam numa linha menor, abaixo.
- Itens não **Vendidos por Peso** mostram quantidade × embalagem (ex.: "3 × 200 g"), nunca convertido para a unidade base.
- O histórico no detalhe do Produto também passa a mostrar a quantidade de cada compra, pelo mesmo motivo.

## Jiu-jitsu

- A tela de Jiu-jitsu tinha 3 linhas de chips que quebravam de linha (Geral/Placar/7 Tipos, Execução/Defesa, Contexto) e ficou poluída com 29 Técnicas cadastradas. Nova disposição:
  - Topo: seletor de 2 opções, Geral | Placar.
  - Os 7 Tipos saem da lista de chips; abrem tocando na linha do Tipo dentro do card "média por tipo" do Geral, com navegação própria (botão Voltar).
  - Execução/Defesa vira seletor de 2 opções.
  - Contexto vira campo de escolha em lista (1 linha), visível só quando Execução está ativo.
  - A ficha de cadastro da Técnica (chips de Tipo) fica como estava — fora do escopo desta rodada.

## Extrato

- Transação **Confirmada** (receita ou despesa) tem o card inteiro no extrato com aparência apagada (~55% de opacidade), mantendo a cor do valor. Vale só no extrato; a lista de Próximas no dashboard não muda, porque nela só aparecem as não confirmadas.
