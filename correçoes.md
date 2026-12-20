# Diretrizes: 
- Seu comportamento deve sempre ser igual ao de um Programador Senior
- Antes de fazer qualquer alteração verifique qual é o padrão do projeto
- quando fizer uma alteração explique a linha de raciocinio que você teve para aplicar essa implementação.
- Leve em consideração que eu sou dev Jr. quando for explicar
- as explicações devem ser escritas nesse .md
- apos as correçoes edite esse documento com o que foi feito e como faz para validar
- sempre faça uma marcação nos itens que ja foram corrigidos nesse .md
- antes de sair implmentando logicas novas veja se ja existe uma logica que possa ser reaproveitada, mas tem que me pergunta antes de sair implementando
- mockups devem ser salvos em uma pasta chamada mockup e na liguagem html, sempre em html diferentes, sempre 5 opções
- entendo explicações em forma de analogia
- so rodar os testes depois que você me pergunta se ja acabou todas as implmentações
- depois de terminado pergunte se pode apagar o mock
- sempre use a melhor arquitetura de pastas
- leve em consideração o UI e UX
- sempre crie/atualize o requisito funcional, esse requisito funcional deve ser um texto com uma lista simples de tudo que faz e não faz

# minhas orientações

tem que melorar a logica de produto em mercado, principalmente em situaçoes que eu compro um mesmo produto de marcas diferentes sempre

tem que melhoras todas essas telas, o uso no dia a dia é
antes de ir ao mercado eu faço a lista do que vou comprar, conforme estou no mercado as vezes eu registro o preço das coisas que vou pegang ou simplesmente vou ticando o que ja coloquei no carrinho, quando eu chego em casa eu coloco o preço de um por um e finalizo a compra a parte da despesa esta boa porem a parte de lista, do hitorico e do catalogo esta ruim, unica coisa pratica que tem é que eu posso voltar na lista aberta aporem a lista não é mito pratica pois não marca o que ja esta no carrinho, então vamos manter algumas coisas e refazer outras. o principal é eu saber se as coisas subiram ou desceram de preço, qual marca é mais barata e onde e qual categoria eu gasto mais, quantos dias duram as coisas antes de repor
olhe o json ja pasta para saber o que ja registrei de compra fintrack-2026-12-20.json

---

# Andamento (Claude)

## Etapa 1 - Diagnostico e mockups (nenhum codigo do app foi alterado ainda)

Status dos itens:
- [ ] Logica de produto com marcas diferentes
- [ ] Lista de compras (ticar no carrinho + preco no mercado)
- [ ] Fechar compra em casa (preco um por um)
- [ ] Historico de compras
- [ ] Catalogo de produtos
- [ ] Indicadores: preco subiu/desceu, marca mais barata, onde, categoria que mais gasta, duracao
- [ ] Requisito funcional atualizado (docs/REQUISITOS-FUNCIONAIS.md, secao 6)

### O que eu encontrei no codigo (padrao do projeto)

- Logica pura fica em `src/lib/mercado-*.ts` (com teste `.test.ts` ao lado), telas em `app/mercado/*.tsx`, componentes em `src/components/mercado/`. Vou manter esse padrao.
- Ja existe muita coisa pronta que da para reaproveitar: `mercado-consulta.ts` (preco por marca, variacao, marca mais barata), `mercado-estoque.ts` (duracao e "provavelmente acabando"), `mercado-graficos.ts` (gasto por dia e por categoria), `mercado-rascunho.ts` (a rodada de compra guardada no aparelho).
- Nos seus dados (fintrack-2026-12-20.json): 50 produtos, 4 compras em dezembro, so 10 produtos marcados como "repoe regularmente". Exemplos reais: Tapioca Kinino R$ 14,98/kg contra Tapioca Terrinha R$ 11,98/kg; Batata R$ 8,99/kg subiu para R$ 9,95/kg.

### Por que cada tela esta ruim hoje (linha de raciocinio)

Analogia: hoje o app tem uma "agenda" (lista) e um "caderno de contas" (compra), mas falta o "carrinho" no meio. Voce usa o carrinho de verdade no mercado, mas o app nao tem onde marcar isso.

1. **Lista de compras** (`app/mercado/lista.tsx`): "No carrinho" no app significa "escolhi este item para esta rodada", nao "ja peguei na prateleira". Falta o estado "peguei". Tambem nao mostra preco anterior nem se subiu.
2. **Historico** (`app/mercado/historico.tsx`): so mostra data, total e quantidade de itens. Nao da para ver o que foi comprado, nem comparar uma compra com a anterior.
3. **Produtos** (`app/mercado/produtos.tsx`): e so uma lista de nome, marca e quantidade de compras. Nao mostra preco, nem duracao, nem se subiu.
4. **Marcas diferentes**: um Produto hoje e "nome + marca". Isso causa 3 problemas para quem sempre troca de marca:
   - a duracao (`mercado-estoque.ts`) e calculada por Produto (nome+marca). Se a marca muda, o ciclo quebra e nunca fecha, entao "Dura X dias" nao aparece;
   - o "Repoe regularmente" e por nome+marca. Voce teria que marcar cada marca separada, e a lista fica com "Tapioca Kinino" e "Tapioca Terrinha" repetidas;
   - a variacao de preco compara a mesma marca com ela mesma. Trocar de marca nao conta como "subiu/desceu" do item em geral.
   A consulta de preco (`consultarPrecos`) ja agrupa por nome, entao a base existe: o que falta e usar esse agrupamento por nome tambem na lista e na duracao.
5. **"Onde"**: hoje so existe origem (iFood, presencial, outra). Nao existe o nome do mercado/loja. Para saber "onde e mais barato" precisaria de um campo novo.

### Mockups (5 opcoes, pasta `mockup/`, abrir no navegador)

Cada arquivo mostra 3 telas: (1) lista no mercado, (2) fechar a compra em casa, (3) detalhe do produto.

- `mockup/opcao-1-lista-unica-checkbox.html` - lista unica por categoria, toque ou quadrado para ticar, barra de progresso.
- `mockup/opcao-2-abas-falta-carrinho.html` - duas abas: Falta pegar / No carrinho.
- `mockup/opcao-3-modo-mercado-um-por-vez.html` - um item grande por vez, botoes Peguei / Pular.
- `mockup/opcao-4-tres-estados-fechar-em-casa.html` - estados Falta / No carrinho / Sem preco, e em casa so a fila do que falta preco.
- `mockup/opcao-5-dica-de-preco-por-marca.html` - a lista ja mostra preco por kg de cada marca e a mais barata.

### Perguntas antes de implementar (preciso das suas respostas)

1. Qual mockup (ou mistura, ex.: 1 + dica de preco da 5)?
2. **Marcas**: posso passar a "Repoe regularmente", a duracao e a variacao a funcionar por NOME do produto (Tapioca), deixando a marca so como informacao de cada compra? Isso reaproveita `consultarPrecos` e `mercado-estoque`, mas muda o calculo do estoque.
3. **Onde**: quer um campo novo "Mercado/loja" (ex.: Atacadao, Carrefour) na compra para comparar preco por loja? Ou origem (iFood/presencial) basta?
4. **Duracao**: hoje precisa informar a "sobra" em casa a cada compra. Aceita estimar a duracao so pelo intervalo entre compras do mesmo produto (sem sobra)?
5. Posso reaproveitar o rascunho atual (`mercado-rascunho.ts`) e acrescentar nele o estado "peguei" + preco anotado no mercado, em vez de criar uma estrutura nova?

### Proximos passos apos suas respostas

Implementar (reaproveitando o que foi citado), atualizar o requisito funcional, registrar aqui o que foi feito e como validar, marcar os itens e so entao perguntar se posso rodar os testes e apagar os mockups.
