# Produto como registro próprio e comparação por Preço por Unidade Base

No Mercado, cada **Produto** (nome + marca) é um registro com id, e os **Itens de Mercado** apontam para ele. O histórico e a última **Embalagem** saem sempre das compras, e a comparação usa o **Preço por Unidade Base** (R$/kg, R$/L, R$/un) dentro da mesma **Origem da Compra**. O objetivo é saber se o preço subiu ou desceu e se vale trocar de marca, e isso exige que o mesmo produto seja reconhecido entre compras de tamanhos e canais diferentes.

## Considered Options

- **Produto como texto no item, com catálogo gravado à parte** (modelo anterior): renomear ou mesclar exigia reescrever todas as compras e manter o catálogo em sincronia.
- **Produto identificado por nome + tamanho da embalagem**: o mesmo produto em 200 g e 1 kg viraria dois, e a variação de preço se perderia.
- **Misturar iFood e presencial na mesma comparação**: trocar de canal pareceria "o preço subiu".

## Consequences

- Renomear ou mesclar Produtos muda um único registro e o histórico acompanha.
- Peso, volume e unidade nunca se convertem entre si (g ↔ ml, un ↔ kg), então um Produto vendido em dimensões diferentes não tem comparação entre elas.
- Os dados antigos do Mercado (compras e catálogo) são descartados na primeira abertura, sem migração.
