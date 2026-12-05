# Produto pode existir sem Compra, para sustentar a Rodada de Compra

A ADR 0002 estabeleceu que o **Catálogo de Mercado** é só derivado: um **Produto** nasce quando uma linha de compra o referencia e some quando nenhuma compra mais o referencia. Isso deixava de existir um lugar para guardar "coisas que compro regularmente" antes de uma compra real, que é a necessidade da nova **Rodada de Compra** (trazer a rotina de checklist mensal do usuário, antes num app de notas, para dentro do Mercado). A partir de agora, um **Produto** pode ser cadastrado direto, sem marca, **Embalagem** nem preço, bastando um nome e opcionalmente a marcação **Repõe Regularmente**; `removerProdutosSemCompra` passa a ignorar os marcados com **Repõe Regularmente**.

## Considered Options

- **Lista de Compras como entidade nova, separada do Catálogo** (desenho inicial da sessão de grilling): exigia duplicar boa parte do que `RascunhoCompra`/`ProdutoMercado` já resolvem (nome, Departamento, histórico de marca/preço), e criar um estado próprio de "selecionado"/"no carrinho" que só replicaria o que uma linha de rascunho incompleta já significa.
- **Manter o Catálogo só derivado, com uma lista separada em outro lugar do app**: mais simples de não mexer na ADR 0002, mas obriga o usuário a manter dois cadastros de produto em sincronia (um no catálogo, outro na lista).

## Consequences

- `ProdutoMercado` ganha os campos `repoeRegularmente?: boolean` e `quantidadeCostumeira?: { valor: string; unidade: UnidadeMedida }`.
- `removerProdutosSemCompra` não remove mais um Produto só porque ele ficou sem compra, se `repoeRegularmente` for true.
- O **Rascunho de Compra** deixa de expirar por ter sido criado em um dia diferente do atual; passa a durar enquanto durar a **Rodada de Compra**, até o usuário salvar ou esvaziar as linhas.
- Esses dois campos novos de `ProdutoMercado`, e a mudança de expiração do rascunho, entram no `parseBackup`, na exportação e nos testes de `backup.test.ts`/`backup-completo.test.ts`, como qualquer outro dado persistido do Mercado.
