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
- [ ] Catalogo de produtos (mesclagem removida; tela Produtos refeita conforme mockup 1)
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


## Etapa 2 - Catalogo de produtos (logica de produtos primeiro)

Pedido: o catalogo deve mostrar produto, marca, quantidades e embalagem/quantidade ja comprada.

### Mockups do catalogo (5 opcoes, pasta `mockup/`)
- `catalogo-1-acordeao-nome-marca-embalagem.html` - produto > marcas > embalagens, expansivel.
- `catalogo-2-cartao-com-chips-de-embalagem.html` - cartao com marcas e chips de embalagem.
- `catalogo-3-tabela-comparativa.html` - tabela marca x embalagem com preco por kg/L.
- `catalogo-4-lista-simples-e-folha-de-detalhe.html` - lista enxuta + folha de detalhe.
- `catalogo-5-detalhe-com-abas.html` - detalhe com abas Marcas / Embalagens.

### Proposta de reaproveitamento (aguardando seu OK)
Analogia: o catalogo e uma "prateleira organizada por nome"; hoje o app guarda cada marca numa gaveta separada. A ideia e so mudar como a gente ARRUMA os dados na tela, sem mudar como eles sao guardados.

Reaproveitar sem mudar:
- `chaveNome` / `normalizarTexto` (`mercado-produtos.ts`) para agrupar produtos por nome.
- `resumirProduto` e `pontosDoProduto` (`mercado-consulta.ts`) para ultimo preco, menor/maior e marca mais barata.
- `ultimoItemComprado`, `calcularPrecoPorUnidadeBase` (`mercado-precos.ts`).
- Acoes que ja existem em `produtos.tsx`: editar, mesclar, excluir.
- Nenhuma mudanca no formato salvo (`produtosMercado`, `comprasMercado`), entao export e `parseBackup` nao mudam.

Logica nova (pequena, funcao pura em `src/lib/mercado-catalogo.ts`, com teste):
- `montarCatalogo(produtos, compras)`: agrupa por nome; para cada marca lista as embalagens distintas ja compradas (tamanho + unidade), quantas vezes comprou, ultimo preco, e preco por kg/L; marca mais barata.
- Produto sem compra aparece com "sem compra ainda".

Tela: troca `app/mercado/produtos.tsx` (hoje so nome/marca/contagem) pelo layout escolhido, mantendo as acoes atuais.


### Feito: remocao da funcao de mesclar produtos
- Removido `mesclarProdutos` (`src/lib/mercado-produtos.ts`) e seus 2 testes.
- Removida a acao `mesclarProdutosMercado` da store (`useFinanceStore.ts`), no tipo e na implementacao.
- `app/mercado/produtos.tsx`: tirados o botao "Mesclar com outro", o dialogo de confirmacao e a escolha do produto absorvido.
- `formulario-produto.tsx`: a mensagem de duplicado nao manda mais "usar Mesclar".
- `docs/REQUISITOS-FUNCIONAIS.md` (secao 6.1): regra de mesclar trocada por "nao oferece mesclar".
- Mantido `EscolhaProduto`, porque Academia e Jiu-Jitsu usam.
- Raciocinio: removi de baixo para cima (lib, store, tela) para nao deixar import ou funcao sem uso. Os specs e o ADR antigos ficam como historico.
- Como validar: abrir Mercado > Produtos, tocar num produto; o menu deve ter so Editar (e Excluir quando nao ha compra). Renomear para um nome+marca existente mostra "Ja existe um produto com esse nome e marca.". Typecheck e testes so depois que voce disser que acabou tudo.

### Mockups da tela de Produtos (refeitos a partir do seu print, pasta `mockup/`)
Usam o visual da sua tela e dados reais do JSON (ex.: Batata 8,99 -> 9,95/kg; Tapioca Terrinha R$ 11,98/kg x Kinino R$ 14,98/kg).
- `produtos-1-lista-com-ultima-embalagem-e-preco.html` - mesma lista, com ultima embalagem, preco por kg/L e variacao.
- `produtos-2-agrupada-por-categoria.html` - agrupada por categoria, cartoes compactos.
- `produtos-3-chips-de-embalagem.html` - agrupada por nome, chips de marca e embalagem ja comprada.
- `produtos-4-busca-filtro-e-folha-de-detalhe.html` - busca, filtro por categoria e folha de detalhe.
- `produtos-5-resumo-e-marcas-aninhadas.html` - resumo no topo e marcas lado a lado com a mais barata.


### Feito: tela de Produtos conforme mockup 1 (`produtos-1-...`)
- Alterado so `app/mercado/produtos.tsx`. Nenhuma funcao nova em `src/lib`.
- Raciocinio (analogia): a informacao ja estava guardada nas compras, como notas fiscais numa gaveta; so faltava abrir a gaveta na tela. Entao reaproveitei o que ja le essa gaveta:
  - `resumirProduto` (`mercado-consulta.ts`): devolve ultima compra, preco por kg/L e variacao;
  - `textoQuantidadeComprada` e `textoPrecoBase` (`mercado-formato.ts`): formatam "1,15 kg" e "R$ 9,95/kg";
  - `SeloVariacao`: o selo de subiu/desceu que ja existe na tela Mercado.
- Cada cartao agora mostra: nome + numero de compras; marca e categoria; "Ultima: embalagem" + preco por kg/L + selo. Selo some na primeira compra. Produto sem compra mostra "Sem compra ainda".
- Formato salvo nao mudou (export e parseBackup intactos).
- Requisito funcional atualizado (secao 6.1).
- Como validar: Mercado > Produtos. Batata deve mostrar "Ultima: 1,15 kg", "R$ 9,95/kg" e selo subiu ~10,7% (em verde/vermelho do tema); Amaciante e Banana mostram "Sem compra ainda"; Tapioca Terrinha mostra "5 x 500 g".
- Pendente: typecheck e testes (aguardando voce dizer que acabou tudo) e perguntar se posso apagar `mockup/`.

### Mockups da tela de detalhe do produto (ao tocar no cartao; Editar/Excluir passam para dentro)
- `produto-detalhe-1-tela-unica.html` - resumo, embalagens e historico numa rolagem.
- `produto-detalhe-2-abas.html` - abas Resumo / Historico / Embalagens; acoes no menu de tres pontos.
- `produto-detalhe-3-grafico-de-preco.html` - grafico do preco por kg/L.
- `produto-detalhe-4-foco-em-duracao.html` - duracao e "Repoe regularmente".
- `produto-detalhe-5-linha-do-tempo.html` - compras em linha do tempo com variacao.


### Feito: detalhe do produto ao tocar no cartao (mockup `produto-detalhe-5-linha-do-tempo`) + botao Repoe regularmente
- Nova tela `app/mercado/detalhe-produto.tsx` (rota registrada em `app/_layout.tsx`). Recebe o `id` do produto.
- `app/mercado/produtos.tsx`: tocar no cartao agora navega para o detalhe; a folha de acoes (Editar/Excluir) saiu da lista e foi para o detalhe.
- Conteudo da tela: resumo (preco por kg/L, selo, preco anterior), interruptor "Repoe regularmente", linha do tempo das compras (mais recente primeiro), botoes Editar e Excluir fixos no rodape da tela, fora da rolagem (Excluir so sem compras, regra que ja existia).
- Raciocinio (analogia): a lista e o indice de um livro; o detalhe e a pagina. A pagina le as mesmas notas fiscais, entao reaproveitei tudo que ja existia, sem funcao nova em `src/lib`:
  - `resumirProduto` (resumo e historico) e `calcularVariacao` (variacao de cada ponto, passando o historico ate aquele ponto);
  - `Interruptor` + `definirRepoeRegularmenteMercado` (a mesma acao da Lista de Compras);
  - `FormularioProduto`, `renomearProdutoMercado` e `removerProdutoMercado`;
  - formatadores de `mercado-formato.ts`.
- Formato salvo inalterado (export e parseBackup intactos). Requisito funcional atualizado (6.1). Typecheck sem erros.
- Como validar: Mercado > Produtos > tocar em Batata: preco R$ 9,95/kg com selo de alta, linha do tempo com 05/12 e 03/12 (primeira compra), interruptor ligado/desligado. Ligar "Repoe regularmente" e conferir que o produto aparece na Lista de Compras. Editar renomeia; Amaciante (sem compra) mostra Excluir.
- Pendente: testes (aguardando voce dizer que acabou tudo) e apagar `mockup/`.

### Mockups: item unico por nome, marca dentro do item (pasta `mockup/`)
Cada um mostra a lista (um cartao por nome) e o detalhe (Repoe regularmente + Editar fixo no rodape).
- `nome-1-linha-do-tempo-unica-com-marca.html` - uma linha do tempo, marca em cada compra.
- `nome-2-blocos-por-marca.html` - blocos por marca com a mais barata, mais a linha do tempo.
- `nome-3-abas-historico-marcas-embalagens.html` - abas Historico / Marcas / Embalagens.
- `nome-4-ranking-de-marcas-com-barras.html` - barras comparando preco por kg/L.
- `nome-5-filtro-por-marca.html` - chips filtram a linha do tempo por marca.
Obs.: isso muda a regra "produto = nome + marca" na tela (agrupar por nome); o formato salvo nao precisa mudar. Aguardando escolha.


### Feito: item unico por nome, marca dentro do item (mockup `nome-1-linha-do-tempo-unica-com-marca`)
- Lista de Produtos (`app/mercado/produtos.tsx`): um cartao por NOME. Mostra "N marcas" (ou a marca unica), categoria, compras e a ultima compra com marca, quantidade, preco por kg/L e selo.
- Detalhe (`app/mercado/detalhe-produto.tsx`, agora recebe `chave` = nome normalizado): resumo, cartao "Mais barata" (so com 2+ marcas comparaveis), interruptor Repoe regularmente, linha unica do tempo com a marca em cada compra, Editar/Excluir fixos no rodape.
- Logica nova (pequena, pura, com teste): `src/lib/mercado-catalogo.ts`
  - `montarCatalogo`: agrupa os produtos por nome (`chaveNome`), junta os pontos de preco de todas as marcas ordenados por data e calcula a variacao de cada ponto contra o anterior do item (reaproveita `pontosDoProduto`, `calcularVariacao` e `consultarPrecos` para a mais barata);
  - `repoeRegularmenteDoItem` e `renomearItemCatalogo` (renomear todas as marcas, bloqueando colisao).
  - Teste: `src/lib/mercado-catalogo.test.ts` (escrito, ainda NAO rodado).
- Store: nova acao `renomearItemCatalogoMercado` (grava tudo de uma vez, para nao deixar marcas pela metade). `FormularioProduto` ganhou a opcao `semMarca`.
- Raciocinio (analogia): antes cada marca era uma gaveta; agora a gaveta e o nome do produto e as marcas sao pastas dentro dela. O que e guardado nao mudou (cada marca continua um produto internamente), so a forma de arrumar na tela; por isso export e parseBackup nao mudam.
- Decisoes minhas a validar: (1) ligar Repoe regularmente marca so a marca da ultima compra, para a Lista de Compras nao duplicar o item; (2) Editar muda nome e categoria de todas as marcas; para trocar a marca de uma compra, edite a compra.
- Como validar: Mercado > Produtos: Tapioca aparece uma vez, "2 marcas", Terrinha R$ 11,98/kg com selo de queda ~20%. Tocar: cartao "Mais barata" Terrinha, linha do tempo com Terrinha (05/12) e Kinino (03/12). Editar muda o nome nas duas marcas. Typecheck sem erros.
- Pendente: rodar testes (aguardando voce dizer que acabou tudo) e apagar `mockup/`.

## Etapa 3 - Tela de Compra (`app/mercado/compra.tsx` + `linha-compra.tsx`)

Problemas que vi no print e no codigo:
- Cada item tem ate 8 campos empilhados (produto, marca, categoria, embalagem, unidade, qtd, preco, sobra), entao 1 item ja ocupa uma tela inteira e 36 itens viram uma rolagem enorme.
- Total e Salvar so aparecem no fim da rolagem.
- Marca, categoria e embalagem vem da ultima compra mas ocupam espaco mesmo quando nao mudam.
- A secao "Despesa gerada" (conta, cartao, categoria, efetivada) ocupa 4 campos, quase sempre com o valor padrao.
- No seu fluxo (lancar preco um por um em casa) o ideal e so mexer em preco e quantidade.

Mockups (pasta `mockup/`):
- `compra-1-itens-recolhidos-e-barra-fixa.html`
- `compra-2-lancar-precos-em-casa.html`
- `compra-3-em-passos.html`
- `compra-4-formulario-compacto-em-grade.html`
- `compra-5-busca-primeiro.html`

### Tela de Compra: escolhido o mockup 1, sem tela final, com tela propria do item
Decisao: a Compra e uma tela so (data, origem, cards de item fechados, adicionar item, taxas/descontos, observacoes, despesa gerada, total e Salvar fixos). Tocar no card abre a tela do item (preco, peso, embalagem, quantidade, vendido por quilo).
Mockups da tela do item (pasta `mockup/`, cada um mostra a Compra e a tela do item):
- `item-1-formulario-em-ordem.html`
- `item-2-foco-no-preco.html`
- `item-3-por-embalagem-ou-por-quilo.html`
- `item-4-secoes-com-resumo-no-topo.html`
- `item-5-com-historico-e-campos-minimos.html`
Pergunta tecnica pendente: o item abre como rota propria ou como tela cheia (modal) dentro da Compra? O rascunho vive no estado da tela de Compra; a tela cheia dentro dela evita compartilhar estado entre rotas.


### Feito: tela de Compra (mockup 1 sem tela final) + tela do item (mockup item-3)
- `app/mercado/compra.tsx`: tela unica. Cada item e um card fechado (`CartaoItemCompra`); tocar abre a tela cheia do item (modal dentro da propria Compra, para nao precisar compartilhar o rascunho entre rotas). Total e Salvar ficam fixos no rodape; "Despesa gerada" virou uma linha com "Alterar" que expande os campos de antes.
- `src/components/mercado/linha-compra.tsx`: agora e o conteudo da tela do item. O interruptor "Vendido por peso" virou o seletor "Por embalagem / Por quilo" (reaproveitei `Chips`); no modo quilo so aparecem as unidades g, kg, ml e L. O botao "Remover item" saiu daqui e foi para o rodape do modal, junto com "Concluir item".
- Novo `src/components/mercado/cartao-item-compra.tsx` (o card fechado) e `src/lib/mercado-linha.ts` (`resumirLinha`): subtotal, preco por kg/L e variacao de uma linha. Essa conta ja existia dentro do `LinhaCompra`; so foi extraida para o card e a tela do item usarem a mesma. Teste escrito em `src/lib/mercado-linha.test.ts` (ainda nao rodado).
- Pequena mudanca de comportamento: o preco por kg so aparece com preco maior que zero (antes mostrava "R$ 0,00/kg" com preco em branco).
- `linhaEmBranco` (`mercado-rascunho.ts`) passou a ser exportada, para descartar o item em branco ao concluir.
- Raciocinio (analogia): o card e a capa da pasta (so o resumo); a tela do item e a pasta aberta. A conta do resumo e a mesma nos dois, por isso foi extraida em vez de copiada. O formato salvo nao mudou.
- Como validar: Mercado > Nova compra: ver os cards fechados e "sem preco" nos que faltam; tocar num item, trocar para "Por quilo" (peso + preco por kg preenchem o total) e voltar para "Por embalagem"; Concluir; conferir total fixo no rodape. Despesa gerada: tocar em Alterar. Abrir uma compra existente pelo historico (modo edicao). Typecheck sem erros.
- Pendente: testes (aguardando voce) e apagar `mockup/`.

- Ajuste (versao final): em Despesa gerada, Conta e Cartao viraram UM seletor so, com as contas e, depois, os cartoes ("Cartao · nome"), igual ao formulario de transacao (mesmo padrao `conta:`/`cartao:`). Escolher um cartao grava o cartao e a conta que a fatura debita, e marca a despesa como efetivada (o interruptor some). Escolher uma conta limpa o cartao. O resumo mostra a conta ou o cartao escolhido. Alterado: `campos-despesa.tsx` e `compra.tsx`.

## Etapa 4 - Lista de Compras (`app/mercado/lista.tsx`)

Problemas que vi no print e no codigo:
- Titulo do cabecalho aparece como "mercado/lista" (a rota nao esta registrada em `app/_layout.tsx`) e "Lista de Compras" aparece de novo dentro da tela.
- Cada item e um cartao alto de 2 linhas so com nome e categoria (poucos itens por tela); nao mostra ultimo preco, quantidade nem duracao.
- A secao "No carrinho" vazia ocupa o topo; o botao "Ir para a compra" so aparece no fim da rolagem, sem contagem.
- Nao agrupa por categoria; "Provavelmente acabando" e so um texto no canto, sem prioridade.
- "No carrinho" significa "entra na compra", nao "ja peguei no mercado" (seu fluxo real).

Mockups (pasta `mockup/`):
- `lista-1-checklist-por-categoria.html`
- `lista-2-na-compra-e-chips.html`
- `lista-3-sugeridos-e-quantidade.html`
- `lista-4-modo-mercado-peguei.html`
- `lista-5-cartoes-com-preco-e-duracao.html`

Mais 5 mockups da Lista de Compras (pedido "+5"):
- `lista-6-tres-fases-planejar-mercado-casa.html`
- `lista-7-cartoes-expansiveis.html`
- `lista-8-busca-filtro-e-adicionar-no-campo.html`
- `lista-9-agrupada-por-urgencia.html`
- `lista-10-estimativa-de-gasto.html`

Mais 5 mockups da Lista de Compras (11 a 15):
- `lista-11-marca-mais-barata-para-levar.html`
- `lista-12-grade-de-blocos.html`
- `lista-13-categorias-recolhiveis.html`
- `lista-14-gestos-de-deslizar.html`
- `lista-15-botoes-grandes-para-polegar.html`

Mockup final combinado da Lista (4 + 10 + 3 + 1): `lista-final-combinado-4-10-3-1.html`, com duas fases na mesma tela (Planejar / No mercado). Aguardando aprovacao antes de implementar. Ponto de dados: precisa guardar "peguei" e o preco anotado no mercado em cada linha do rascunho (`mercado-rascunho.ts`).


### Feito: Lista de Compras combinada (mockup `lista-final-combinado-4-10-3-1`)
- `app/mercado/lista.tsx` refeita: seletor Planejar / No mercado; fase Planejar com estimativa de gasto, "Sugeridos agora", itens por categoria, quantidade por item; fase No mercado com progresso, "Falta pegar" por categoria, campo de preco rapido e "No carrinho" riscado. Rodape fixo com o botao. O "+" ficou ao lado do seletor.
- Titulo do cabecalho corrigido: a rota `mercado/lista` foi registrada em `app/_layout.tsx` ("Lista de Compras") e o titulo repetido dentro da tela saiu.
- Dados: `LinhaRascunho` ganhou o campo opcional `pego` (so a Lista usa; rascunhos antigos continuam validos). O preco anotado no mercado e gravado no `preco` da propria linha, entao aparece ja preenchido na tela de Compra.
- Logica nova pequena e pura (com teste escrito, ainda nao rodado): em `mercado-rascunho.ts` (`definirLinhaPega`, `definirPrecoDaLinha`, `ajustarQuantidadeDaLinha`), em `mercado-linha.ts` (`estimarRodada`) e em `mercado-lista.ts` (`agruparPorDepartamento`, `textoDiasRestantes`). Teste: `mercado-lista.test.ts`.
- Reaproveitado: `adicionarProdutoAoRascunho` + `ultimoItemComprado` (quantidade e embalagem da ultima compra), `resumirProduto` (ultimo preco e variacao), `estoqueEstimado`/`devePedirReposicao` (acabando e dias), `resumirLinha` (subtotal), `FormularioProduto`, `FolhaAcoes` (segurar o dedo continua abrindo editar, quantidade costumeira e tirar da lista), `Chips` (seletor de fase).
- Novo componente `src/components/mercado/item-lista.tsx` (marcador, dica de preco, campo de preco, seletor de quantidade).
- Raciocinio (analogia): a lista passa a ser uma "prancheta" com duas folhas sobre os mesmos itens. A folha do mercado nao cria dados novos: so marca o item como pego e escreve o preco na mesma linha que a compra ja usa.
- Decisao minha: item sem historico aparece como "sem historico", fica fora da estimativa e vai para a Compra vazio (como voce pediu).
- Como validar: Mercado > Lista de Compras: titulo "Lista de Compras" no cabecalho; em Planejar, toque em Batata (entra destacada com quantidade e subtotal) e veja a estimativa subir; troque para No mercado: o item aparece em "Falta pegar", digite um preco e toque no item para ir a "No carrinho"; veja o progresso; "Fechar compra em casa" abre a Compra com o preco preenchido. Segure o dedo num item para editar.
- Observacao de formatacao: o projeto nao tem configuracao do Prettier; usei o Prettier padrao (80 colunas) em varios arquivos nas etapas anteriores, o que pode ter gerado diferenca de formatacao alem do conteudo. Nos arquivos desta etapa reaplicei 120 colunas, sem virgula final.
- Pendente: testes (aguardando voce) e apagar `mockup/`.

## Etapa 5 - Selecao de categoria ao adicionar a lista (`FormularioProduto` > `Seletor`)
Hoje a categoria e um seletor que abre uma janela com 13 opcoes em lista rolavel (2 toques e rolagem), sem destacar as mais usadas.
Mockups (pasta `mockup/`):
- `categoria-1-chips-visiveis.html`
- `categoria-2-grade-de-blocos.html`
- `categoria-3-sugestao-automatica-pelo-nome.html`
- `categoria-4-folha-com-busca-e-mais-usadas.html`
- `categoria-5-mais-usadas-e-ver-todas.html`

### Adicionar a lista: sugestoes do catalogo (pedido)
Hoje `Adicionar a lista` (`FormularioProduto` via `adicionarProdutoCatalogoMercado`) so cria produto novo; se o nome+marca ja existe no catalogo, so avisa "Ja existe" depois de salvar. Pedido: trazer as sugestoes do catalogo. Reaproveitaria `buscarProdutos` (prefixo primeiro), `sugerirProdutosParecidos` e `definirRepoeRegularmente` (tocar na sugestao so marca "Repoe regularmente", sem criar duplicado).
Mockups (pasta `mockup/`):
- `sugestao-1-sob-o-campo-nome.html`
- `sugestao-2-busca-primeiro-com-catalogo-completo.html`
- `sugestao-3-um-item-por-nome.html`
- `sugestao-4-escolher-varios-do-catalogo.html`
- `sugestao-5-aviso-de-ja-existe.html`


### Feito: Adicionar a lista com sugestoes do catalogo (`sugestao-3`) + categoria sugerida pelo nome (`categoria-3`)
- Novo componente `src/components/mercado/formulario-adicionar-lista.tsx`, usado por `lista.tsx` no lugar do `FormularioProduto` (que continua so para editar).
- Ao digitar o nome: aparecem os itens do catalogo que combinam (um por nome; mostra categoria, "N marcas" e ultimo preco por kg/L). "Adicionar" marca Repoe regularmente na marca da ultima compra (mesma regra do detalhe), sem criar duplicado; item que ja esta na lista mostra "Ja na lista". "Criar X como produto novo" abre Marca e Categoria.
- Categoria sugerida pelo nome: `sugerirDepartamento` pega a categoria mais comum entre produtos de nome igual ou parecido (um contem o outro, minimo 3 letras) e ja vem selecionada, com a nota "Sugerida pelo nome, como ...". Pode trocar. Se nao ha produto parecido, fica "Sem categoria". Limite: o mockup mostrava "Tomate, Alface, Cebola", mas a sugestao so usa nomes parecidos (Leite -> Leite de rosa), nao relaciona produtos diferentes.
- Logica nova pequena e pura, em `mercado-catalogo.ts`: `buscarItensCatalogo` e `sugerirDepartamento`, com testes escritos (nao rodados). Reaproveitado: `montarCatalogo`, `chaveNome`, `definirRepoeRegularmenteMercado`, `adicionarProdutoCatalogoMercado`, `Seletor`, `ModalFormulario`.
- Como validar: Lista de Compras > +: digite "Tap": aparece Tapioca (2 marcas) com Adicionar; toque e ela entra na lista. Digite "Leite de coco" (ou um nome parecido com um produto categorizado), toque em Criar: a categoria ja vem preenchida. Digite um item ja na lista: aparece "Ja na lista".


### Ajuste: Lista de Compras vem vazia; reposicao recorrente em destaque
- `app/mercado/lista.tsx` (fase Planejar): a lista por categoria agora mostra so o que ja entrou na compra (comeca vazia). Os produtos com "Repoe regularmente" ficam em um cartao de destaque "REPOE REGULARMENTE", com o mesmo visual do "SUGERIDOS AGORA" (borda destacada, botao Adicionar). Os sugeridos (estoque acabando) continuam no cartao proprio, e os demais de reposicao no segundo cartao, sem repeticao.
- Tocar em Adicionar leva o item para a lista da compra (com embalagem, quantidade e preco da ultima compra) e ele sai do destaque. Segurar o dedo num item do destaque continua abrindo editar, quantidade costumeira e tirar da lista.
- Sem item na compra aparece "Nenhum item na compra ainda. Toque em Adicionar nos itens acima.".
- Nenhuma logica nova: so mudou a tela. Typecheck sem erros.
- Como validar: abrir a Lista com a compra vazia: so os cartoes de destaque aparecem, com os itens de reposicao; toque em Adicionar na Batata: ela sai do destaque e aparece na lista por categoria com quantidade e subtotal; tire-a (toque) e ela volta ao destaque.

### Ajuste: destaque "Repoe regularmente" em azul naval
- Novas cores no tema (claro e escuro): `naval` (borda e titulo) e `naval-fundo` (fundo do cartao), em `global.css`, `src/tema.ts` e `tailwind.config.js` (os tres precisam ficar iguais, como ja era a regra do projeto).
- Aplicado so no cartao "REPOE REGULARMENTE" de `app/mercado/lista.tsx`; "SUGERIDOS AGORA" continua amarelo (alerta), para diferenciar o que e urgente do que e recorrente.
- Como validar: abrir a Lista de Compras: o cartao Repoe regularmente com borda e titulo azuis e fundo azul escuro (no tema claro, fundo azul bem claro). Como o Tailwind mudou, reinicie o Metro com cache limpo (`npx expo start --dev-client -c`).


### Ajuste: itens adicionados manualmente nao entram no "Repoe regularmente"
- Antes, o botao + criava o produto ja marcado como Repoe regularmente (ou marcava o existente), e ele aparecia no cartao azul. Agora o + coloca o item direto na lista da compra (rascunho) e nao mexe na marcacao.
- `lista.tsx`: `adicionarManualExistente` usa `adicionarProdutoAoRascunho` + `ultimoItemComprado` (embalagem, quantidade e preco da ultima compra); `adicionarManualNovo` cria a linha so no rascunho (se o nome+marca ja existe no catalogo, reaproveita o produto e a ultima compra). O produto novo so entra no catalogo quando a compra e salva (o `resolverProdutos` ja faz isso hoje).
- `formulario-adicionar-lista.tsx`: o aviso de item repetido agora e "Ja na compra" (antes "Ja na lista"), usando a lista da compra.
- A marcacao Repoe regularmente continua so no interruptor do detalhe do produto (e em "Tirar da lista" no toque longo).
- A acao da store `adicionarProdutoCatalogoMercado` nao e mais usada pela tela; deixei no lugar. Posso remover se quiser.
- Como validar: Lista > +: adicione "Tapioca" (existente) e "Pastel" (novo): ambos aparecem na lista da compra por categoria e NAO no cartao azul. Adicione de novo a Tapioca: mostra "Ja na compra". No detalhe da Batata ligue Repoe regularmente: ela vai para o cartao azul.

### Tela principal do Mercado: so graficos
- Removidos busca, filtro de origem, lista "Produtos ja cadastrados" e produtos sem compra de `app/(tabs)/mercado.tsx`. Ficam: atalhos, resumo do mes e os dois graficos (dia e categoria). Sem compras, aparece uma mensagem.
- Analogia: a tela virou o painel do carro (so os mostradores); a lista de produtos tem o seu lugar proprio em Produtos.
- Para validar: aba Mercado deve terminar no grafico "Gasto por categoria". Em conta sem compras, deve mostrar "Registre a primeira compra para ver os gráficos.".
- Pendente (aguarda sua decisao): a rota `app/mercado/[chave].tsx` (consulta de preco por nome) e `FiltroOrigemMercado` ficaram sem entrada pela UI; posso remover.

### Tela Produtos: campo Buscar
- Campo "Buscar produto" no topo de `app/mercado/produtos.tsx`, reaproveitando `buscarItensCatalogo` (a mesma busca do Adicionar a lista), sem limite de resultados.
- Para validar: Mercado > Produtos, digite "tap": so a Tapioca aparece; digite "zzz": aparece "Nenhum produto encontrado.".

### Mockups: tela principal do Mercado (pasta `mockup/`)
- `mercado-1-grafico-em-destaque.html`
- `mercado-2-comparar-com-mes-anterior.html`
- `mercado-3-categoria-em-rosca.html`
- `mercado-4-abas-dia-categoria.html`
- `mercado-5-acumulado-e-media.html`
Aguardando escolha. Valores de exemplo do mes vem do seu print; comparacoes e medias dos mockups 2 e 5 sao ilustrativos.
- Mais 5 opcoes (6 a 10): `mercado-6-numero-grande-e-meta.html`, `mercado-7-por-semana.html`, `mercado-8-calendario-de-calor.html`, `mercado-9-ranking-de-produtos.html`, `mercado-10-meses-lado-a-lado.html`.
- Mais 5 opcoes (11 a 15): `mercado-11-periodo-em-chips.html`, `mercado-12-linha-acumulada-vs-mes-anterior.html`, `mercado-13-categorias-com-variacao.html`, `mercado-14-gasto-por-origem.html`, `mercado-15-ultima-compra-e-reposicao.html`.
- Mais 5 opcoes (16 a 20): `mercado-16-cartoes-com-minigrafico.html`, `mercado-17-resumo-em-frase.html`, `mercado-18-menu-em-grade-e-graficos.html`, `mercado-19-abas-resumo-historico.html`, `mercado-20-botao-flutuante-e-graficos.html`.
- Mais 5 opcoes (21 a 25): `mercado-21-inflacao-pessoal.html`, `mercado-22-subiram-e-cairam.html`, `mercado-23-categoria-expansivel.html`, `mercado-24-duracao-dos-produtos.html`, `mercado-25-economia-por-marca.html`.
- Mais 5 opcoes (26 a 30): `mercado-26-dia-da-semana.html`, `mercado-27-poucos-itens-pesam-mais.html`, `mercado-28-ritmo-das-compras.html`, `mercado-29-orcamento-por-categoria.html`, `mercado-30-linha-do-tempo-do-mes.html`.
