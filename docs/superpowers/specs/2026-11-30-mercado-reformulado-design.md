# Mercado reformulado: preço por produto, marca e origem

Vocabulário em [GLOSSARY.md](../../../GLOSSARY.md) (seção Mercado). Decisão estrutural em [ADR 0002](../../adr/0002-produto-registro-proprio-e-preco-por-unidade-base.md).

## Intenção

Registrar o que foi comprado (nome, marca, preço), seja em compra presencial ou pedido do iFood, para saber se o preço subiu ou desceu e se compensa recomprar a mesma marca ou trocar. O módulo é refeito do zero, sem migrar as 2 compras antigas. Não afeta o Saldo.

## Objetivos

- Consulta de Preço como tela principal, a um toque na barra de abas.
- Registro rápido no mercado, com o comparativo com a última compra aparecendo na própria linha.
- Importação de compra do iFood por JSON gerado por IA a partir de um print.

## Não objetivos

- Foto ou leitura de preço por IA dentro do app (exigiria servidor; contradiz o ADR 0001).
- Leitura do QR code da NFC-e (depende do estado; não verificado).
- Gráficos de evolução de preço, conversão entre peso, volume e unidade.
- Migração dos dados antigos do Mercado.

## Abordagens consideradas

1. **Produto como registro próprio + histórico derivado das compras** (escolhida): renomear e mesclar mexe em um registro; nada para sincronizar.
2. **Texto livre no item + catálogo gravado à parte** (modelo atual): renomear e mesclar reescreve compras e catálogo.
3. **Identificar Produto por nome + tamanho da embalagem**: o mesmo produto em tamanhos diferentes viraria vários e a variação se perderia.

## Modelo de dados

- `ProdutoMercado { id, nome, marca? }`. Comparação de nome e marca sem maiúsculas, acentos e espaços sobrando; dois Produtos não podem ter a mesma chave normalizada.
- `ItemMercado { id, produtoId, embalagem: { valor, unidade }, quantidade, precoPorEmbalagem }`, com `unidade` em `g | kg | ml | L | un`.
- `CompraMercado { id, data, origem, itens, taxas, descontos, observacoes?, criadoEm }`.
  - `origem`: `ifood | presencial | outra`.
  - `taxas` e `descontos`: listas de `{ descricao, valor }`.
- `DadosApp` ganha `produtosMercado` e passa a usar o novo formato de `comprasMercado`; `catalogoMercado` sai.

## Regras de cálculo (funções puras em `src/lib`, com teste)

- Subtotal do item: `quantidade × precoPorEmbalagem`. Total da compra: soma dos itens + taxas − descontos.
- **Preço por Unidade Base** do item: preço por embalagem ÷ quantidade da embalagem convertida para a base da dimensão (g→kg, ml→L, un→un). Dimensões nunca se misturam.
- Preço do Produto numa compra: média ponderada das linhas dele naquela compra.
- Subiu ou desceu: compara a compra mais recente com a imediatamente anterior do mesmo Produto e da mesma Origem. Variação em valor e percentual; abaixo de 1% é "estável"; sem anterior, "primeira compra". Subiu é vermelho, desceu é verde.
- Consulta de Preço: agrupa Produtos pelo nome normalizado, mostra por marca o último preço, a variação, o menor e o maior já pagos e o histórico (data, preço, origem). Marca mais barata pelo último preço de cada marca dentro do filtro de origem (padrão "todas"). A tela mostra o último preço de cada origem lado a lado.
- Autocomplete e "última Embalagem": derivados das compras, sem estrutura gravada.
- Mesclar Produtos: todos os itens do Produto absorvido passam a apontar para o mantido; se a mesclagem deixar linhas repetidas na mesma compra, elas permanecem como linhas separadas.
- Produto sem nenhuma compra deixa de aparecer; exclusão de compra e edição refletem nas consultas imediatamente.

## Telas e navegação

- Barra de abas: Início, Extrato, +, **Mercado**, Mais. **Contas** passa para uma linha dentro de Mais.
- **Mercado** (aba): busca, lista de nomes com último preço por unidade base, selo e data; detalhe por marca ao tocar; botões Nova compra e Importar; histórico de compras acessível dali, com edição e exclusão.
- **Nova compra**: origem, data, linhas com autocomplete (preenche marca e última Embalagem), quantidade e preço, e o preço por unidade base com o comparativo na hora. Taxas e descontos numa seção recolhida. O rascunho fica salvo até finalizar.
- **Importar compra**: cola o JSON ou escolhe arquivo, mostra conferência antes de salvar e botão "Copiar instruções para a IA".
- **Gerenciar Produtos**: renomear e mesclar.

## Importação por JSON

Campos: `origem`, `data` (AAAA-MM-DD), `itens[{ nome, marca, embalagem{valor,unidade}, quantidade, precoPorEmbalagem }]`, `taxas[{ descricao, valor }]`, `descontos[{ descricao, valor }]`, `totalPago` opcional. Números com ponto decimal.

Conferência antes de salvar:

- Produtos novos destacados, com sugestão de Produto parecido (nome contido em outro).
- Itens sem marca destacados para preenchimento.
- Aviso se `totalPago` não bate com itens + taxas − descontos.
- Aviso de possível compra repetida (mesma origem, data e total).
- Erro claro, sem gravar nada, se o JSON for inválido ou tiver unidade fora da lista.

As instruções copiadas para a IA incluem o formato, as regras (marca separada do nome, tamanho em `embalagem`, taxas e descontos fora dos itens, marca vazia quando não aparece) e a lista dos Produtos já existentes.

## Dados e compatibilidade

Primeira abertura da versão nova descarta as compras e o catálogo antigos; o usuário exporta um backup antes. A normalização de backup aceita arquivos antigos e ignora o Mercado no formato anterior.

## Decisões minhas, a validar

- Chaves novas `produtosMercado` e `comprasMercado` (novo formato); compra sem `produtoId` nos itens é considerada legada e descartada.
- O rascunho da Nova compra fica numa chave própria do armazenamento local, fora do backup.
- Faixa de "estável" de 1%.

## Fica para quem constrói

Layout fino das telas, componentes de seleção de unidade e origem, textos das mensagens e o exemplo preenchido nas instruções para a IA.

## Testes

Só funções puras de `src/lib` (preço por unidade base, variação, agrupamento, mesclagem, validação e conferência do JSON, normalização de backup). Sem teste de repositório ou de acesso a dados.
