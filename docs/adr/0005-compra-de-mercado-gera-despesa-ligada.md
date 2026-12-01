# Compra de Mercado registrada pela aba Mercado gera uma Despesa ligada

Uma **Compra de Mercado** criada na aba Mercado (ou importada) gera uma **Despesa** de categoria Alimentação ligada 1 para 1, cujo valor é o total da compra; editar ou excluir uma mexe na outra. Lançar só a **Despesa** com categoria, sem detalhar itens, continua existindo. Isso substitui a regra anterior de que o Mercado nunca afeta o **Saldo**.

O usuário às vezes só quer registrar o gasto e às vezes quer detalhar item por item, marca e preço para comparar; a mesma compra não pode existir como duas entradas independentes.

## Considered Options

- **Mercado separado do Saldo (como era)**: simples, mas obriga a lançar a mesma compra duas vezes quando se quer detalhar.
- **Botão "Detalhar itens" dentro da nova Despesa**: mantém um fluxo só, mas esconde o catálogo e a consulta de preço dentro do formulário de transação.

## Consequences

- O valor da Despesa ligada fica travado e é recalculado pelos itens, taxas e descontos.
- Excluir a Despesa pergunta se também exclui a Compra, e o Produto sem nenhuma compra sai do **Catálogo de Mercado**.
- O import de Mercado também cria a Despesa, com conta e estado Confirmada escolhidos na tela.
- O vínculo entra no `parseBackup` e na exportação.
