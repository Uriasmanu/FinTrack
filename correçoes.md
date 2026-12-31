# Diretrizes: 
- Seu comportamento deve sempre ser igual ao de um Programador Senior
- Antes de fazer qualquer alteração verifique qual é o padrão do projeto
- quando fizer uma alteração explique a linha de raciocinio que você teve para aplicar essa implementação.
- Leve em consideração que eu sou dev Jr. quando for explicar
- as explicações devem ser escritas nesse .md
- apos as correçoes edite esse documento com o que foi feito e como faz para validar
- sempre faça uma marcação nos itens que ja foram corrigidos nesse .md
- antes de sair implmentando logicas novas veja se ja existe uma logica que possa ser reaproveitada, mas tem que me pergunta antes de sair implementando
- mockups devem ser salvos em uma pasta chamada mockup e na liguagem html, sempre em html diferentes, sempre 5 opções e os htmls tem que serem interativos, ou seja se tiver botoes eles tem que funcionar
- entendo explicações em forma de analogia
- so rodar os testes depois que você me pergunta se ja acabou todas as implmentações
- depois de terminado pergunte se pode apagar o mock
- sempre use a melhor arquitetura de pastas
- leve em consideração o UI e UX
- sempre crie/atualize o requisito funcional, esse requisito funcional deve ser um texto com uma lista simples de tudo que faz e não faz

# minhas orientações

---

## Mockups da tela inicial (23/12/2026) - aguardando sua escolha

### O que foi feito
- [x] 5 mockups interativos em `mockup/`. Nenhum código do app mudou nesta etapa.
- [x] Requisito funcional da tela inicial atualizado em `docs/REQUISITOS-FUNCIONAIS.md` (todas as categorias, não só 3).
- [x] Mockup escolhido: 5 (abas).
- [x] Implementado na tela inicial (falta validar no aparelho).

### O problema
Com 8 categorias, a lista ocupa quase a tela toda e empurra "Próximas transações" para longe. As menores viram barras quase invisíveis. É como uma gaveta com tudo espalhado: está tudo lá, mas demora para achar o que importa.

### As 5 opções
| Arquivo | Ideia | Analogia | Ponto fraco |
|---|---|---|---|
| `inicio-1-lista-recolhida.html` | 3 maiores e botão para ver o resto | Gaveta: o que você mais usa fica na frente | Precisa de um toque para ver tudo |
| `inicio-2-rosca.html` | Gráfico de rosca com legenda | Pizza: cada fatia é uma categoria | Fatias pequenas são difíceis de tocar (use a legenda) |
| `inicio-3-barra-unica.html` | Uma barra de 100% e lista compacta | Régua dividida em pedaços | Menos destaque visual por categoria |
| `inicio-4-blocos.html` | Blocos em grade, o maior em destaque | Vitrine: o principal ganha mais espaço | Continua alto com muitas categorias |
| `inicio-5-abas.html` | Abas Resumo, Categorias e A efetivar | Fichário com divisórias | Nem tudo aparece de uma vez |

### Raciocínio
- Todas mantêm a porcentagem de todas as categorias, que você pediu antes.
- Cores e navegação seguem o app atual, para a mudança não parecer outro aplicativo.
- Nada usa rolagem horizontal.
- O saldo e os lançamentos de exemplo são inventados; os valores de dezembro por categoria vieram do seu print.

### Como validar
1. Abra cada arquivo de `mockup/` no navegador.
2. Toque em uma categoria, troque de mês, efetive uma transação e use o botão "Tema".
3. Diga qual prefere, ou quais partes quer misturar.

## Tela inicial com abas

### Raciocínio
- Analogia: é um fichário. O saldo é a capa, sempre à vista, e cada divisória guarda um assunto.
- Reaproveitei o seletor "Por dia / Por categoria" do Extrato, que já tinha o visual do mockup. Ele virou `src/components/alternador.tsx` e as duas telas usam o mesmo, então uma correção vale para as duas.
- Os cálculos não mudaram: as mesmas funções de `src/lib/resumo-mensal.ts`, agora sem o limite de 3 itens.
- As cores vêm do tema (`text-marca`, `bg-superficie`), que tem os mesmos valores do HTML e funciona no claro e no escuro.
- O cartão do saldo ficou igual ao HTML, sem o anel de ritmo, como você escolheu.

### Como validar
1. Na tela inicial, confira saldo, receitas, despesas e sobra.
2. Troque entre as abas Resumo e Categorias e role a tela: as abas devem continuar no topo.
3. Em Categorias, toque em uma e confira se a soma dos lançamentos bate com o total.
4. No fim da tela, confira as 3 próximas transações e efetive uma.
5. No Extrato, confira se "Por dia / Por categoria" continua funcionando.

Os mockups foram apagados em 23/12/2026, depois da implementação; os passos acima que citam `mockup/` não se aplicam mais.

---

## Mockups da tela Contas (23/12/2026) - aguardando sua escolha

- [x] 5 mockups interativos em `mockup/`. Nenhum código do app mudou.
- [ ] Escolher um mockup.
- [ ] Implementar (depois de revisar o que dá para reaproveitar e de você autorizar).

### O problema
A tela lista as contas, mas não responde de cara "quanto eu tenho" nem "alguma conta está abaixo do mínimo". É como ter quatro carteiras na mesa sem saber a soma.

### As 5 opções
| Arquivo | Ideia | Analogia |
|---|---|---|
| `contas-1-total-e-lista.html` | Total no topo e lista compacta | Capa de extrato |
| `contas-2-grupos.html` | "Para usar" e "Guardado", com subtotais | Duas gavetas |
| `contas-3-distribuicao.html` | Barra mostrando o peso de cada conta | Régua dividida |
| `contas-4-blocos.html` | Conta corrente em destaque e as outras em grade | Vitrine |
| `contas-5-hoje-e-fim-do-mes.html` | Abas Hoje e Fim do mês, com barra do saldo mínimo | Marcador de combustível |

### Como validar
Abra cada arquivo no navegador; toque em uma conta, edite, exclua e crie outra. O mínimo de R$ 900,00 da conta corrente é um exemplo, para o aviso aparecer.

### Mais 5 opções (6 a 10)
| Arquivo | Ideia | Analogia |
|---|---|---|
| `contas-6-hoje-para-previsto.html` | Saldo de hoje e previsto, com a diferença | Antes e depois |
| `contas-7-carteiras.html` | Cartões empilhados que abrem ao toque | Carteiras numa pilha |
| `contas-8-rosca.html` | Rosca com a conta selecionada embaixo | Pizza |
| `contas-9-atencao-primeiro.html` | Contas abaixo do mínimo no topo | Luz do painel do carro |
| `contas-10-tabela.html` | Tabela com ordenação e opção de ocultar valores | Planilha |

### Mais 5 opções (11 a 15)
| Arquivo | Ideia | Analogia |
|---|---|---|
| `contas-11-transferir-rapido.html` | Botão de transferir em cada conta | Controle remoto |
| `contas-12-simulador.html` | Digita um valor e vê como cada conta fica | Provador de roupa |
| `contas-13-busca-e-filtro.html` | Busca por banco e filtro por tipo | Índice de um livro |
| `contas-14-potes.html` | Cada conta é um pote com nível | Potes de cozinha |
| `contas-15-conta-em-foco.html` | Uma conta em destaque com atalhos | Painel de carro |

### Mais 5 opções (16 a 20)
| Arquivo | Ideia | Analogia |
|---|---|---|
| `contas-16-ultimos-lancamentos.html` | Conta abre e mostra os últimos lançamentos | Gaveta com recibos |
| `contas-17-vai-sair.html` | Contas e o que ainda vai sair no mês | Boletos na geladeira |
| `contas-18-evolucao.html` | Gráfico dos últimos 6 meses | Régua de crescimento na parede |
| `contas-19-organizar.html` | Você escolhe a ordem das contas | Arrumar a estante |
| `contas-20-minimalista.html` | Um número grande e lista fina | Relógio de ponteiro: só o essencial |

Os lançamentos e o histórico nesses mockups são inventados.

### Mais 5 opções (21 a 25), combinando as anteriores
| Arquivo | Junta | Analogia |
|---|---|---|
| `contas-21-alerta-e-grupos.html` | 2 e 9 | Gavetas com um bilhete de aviso em cima |
| `contas-22-foco-e-vai-sair.html` | 15 e 17 | Mesa de trabalho: o que está em uso fica na frente |
| `contas-23-grupos-por-periodo.html` | 2 e 5 | Duas gavetas vistas hoje ou no fim do mês |
| `contas-24-alerta-e-simulador.html` | 9 e 12 | Balança antes de comprar |
| `contas-25-completa.html` | 2, 9, 15 e 17 | Painel do carro inteiro |

### Mais 5 opções (26 a 30), interativas
| Arquivo | Ideia | Analogia |
|---|---|---|
| `contas-26-bolhas.html` | Bolhas do tamanho do saldo; arrastar uma na outra transfere | Gotas que se juntam |
| `contas-27-tanque.html` | Nível de água com a linha do mínimo | Caixa d'água |
| `contas-28-cidade.html` | Cada conta é um prédio; anoitecer mostra o fim do mês | Cidade vista de longe |
| `contas-29-cartoes-que-viram.html` | Cartões que viram para mostrar detalhes | Cartão do banco na mão |
| `contas-30-maquina-do-tempo.html` | Avance os dias e veja as contas mudarem | Filme do mês |

### Mais 5 opções (31 a 35), interativas
| Arquivo | Ideia | Analogia |
|---|---|---|
| `contas-31-jardim.html` | Cada conta é uma planta que cresce ou murcha | Jardim |
| `contas-32-balanca.html` | Dinheiro para usar contra dinheiro guardado | Balança de feira |
| `contas-33-posso-comprar.html` | Digite o preço e o semáforo responde | Semáforo |
| `contas-34-orbita.html` | Contas orbitam o total | Sistema solar |
| `contas-35-conversa.html` | Pergunte e a tela responde | Conversa com o gerente |

### Mais 5 opções (36 a 40), interativas
| Arquivo | Ideia | Analogia |
|---|---|---|
| `contas-36-previsao-do-tempo.html` | Sol, nuvem ou chuva conforme a situação da conta | Previsão do tempo |
| `contas-37-cofre.html` | Valores escondidos até segurar a roda | Cofre |
| `contas-38-blocos-de-montar.html` | Cada bloco vale R$ 100 e muda de pilha | Brinquedo de montar |
| `contas-39-nota-impressa.html` | Contas como cupom saindo da impressora | Notinha de mercado |
| `contas-40-velocimetro.html` | Ponteiro nas faixas do saldo mínimo | Painel do carro |

---

## Dividendo vira receita no Extrato (23/12/2026)

- [x] No dia do dividendo, o app cria uma receita pendente ao ser aberto (`src/lib/fii-receitas.ts`).
- [ ] Validar no aparelho e rodar os testes.

### Raciocínio
- Analogia: é um porteiro que anota "chegou uma encomenda" e espera você assinar. Ele anota uma vez só; se você rasgar o aviso, ele não anota de novo.
- Reaproveitei a função que já montava a receita do registro manual, para as duas saírem iguais.
- A receita entra pendente porque o app não tem acesso ao banco: só você sabe se o dinheiro caiu.
- O campo `receitasGeradas` guarda os meses já lançados e vai junto no backup.

### Como validar
1. Em um ativo com cotas, deixe o "Dia do dividendo" igual a hoje e preencha o dividendo esperado.
2. Feche o app por completo e abra de novo.
3. No Extrato deve aparecer "Dividendo (TICKER)" como pendente. Efetive.
4. Abra o app outra vez: não pode duplicar.

---

## Mockups de "Adicionar à lista" (31/12/2026) - aguardando sua escolha

- [x] 5 mockups interativos em `mockup/`. Esta etapa não mudou o código do app.
- [x] Mockup escolhido: 9 (lista de marcar).
- [x] Implementado o mockup 9 (falta validar no aparelho e rodar os testes).

### O problema
A tela fecha a cada produto adicionado. É como ir ao mercado e passar no caixa a cada item colocado no carrinho.

### As 5 opções
| Arquivo | Ideia | Analogia | Ponto fraco |
|---|---|---|---|
| `adicionar-1-grade-multipla.html` | Marca vários cards e confirma uma vez | Carrinho: enche e passa no caixa uma vez | Sem escolha de quantidade |
| `adicionar-2-lista-quantidade.html` | Lista com botões de menos e mais | Comanda de restaurante | Cabem menos produtos na tela |
| `adicionar-3-sanfona.html` | Categorias que abrem e fecham | Armário com portas | Um toque a mais para ver os produtos |
| `adicionar-4-sugestoes-primeiro.html` | O que está acabando aparece primeiro | Bilhete na geladeira | Depende do histórico de compras |
| `adicionar-5-cesta.html` | O que você marcou fica no topo | Cesta no braço, sempre à vista | A cesta grande empurra os produtos para baixo |

### Como validar
Abra cada arquivo no navegador, busque, marque, confirme, cancele e crie um produto que não existe.
Os prazos de "acabando" e as categorias Limpeza e Higiene são inventados para o exemplo.

### Mais 5 opções (6 a 10)
| Arquivo | Ideia | Analogia | Ponto fraco |
|---|---|---|---|
| `adicionar-6-indice.html` | Filtro pela primeira letra | Agenda de telefone | Precisa saber o nome do produto |
| `adicionar-7-marcas.html` | Escolhe a marca ao marcar | Prateleira do mercado | Um toque a mais nos produtos com várias marcas |
| `adicionar-8-orcamento.html` | Total estimado enquanto marca | Taxímetro | Produto sem histórico fica fora da soma |
| `adicionar-9-checklist.html` | Lista fina com caixas de marcar | Lista de papel | Não mostra preço nem marca |
| `adicionar-10-repetir-ultima.html` | Marca de uma vez os itens da última compra | "O de sempre" na padaria | Só ajuda quem repete as compras |

Marcas, preços e a última compra nesses mockups são inventados.

### Mais 5 opções (11 a 15)
| Arquivo | Ideia | Analogia | Ponto fraco |
|---|---|---|---|
| `adicionar-11-grade-com-total.html` | Junta a 1 e a 8: marca vários e vê o total | Carrinho com calculadora | Sem escolha de quantidade |
| `adicionar-12-mais-comprados.html` | Os mais comprados ficam no topo | Música mais tocada | Depende do histórico |
| `adicionar-13-duas-etapas.html` | Primeiro escolhe, depois ajusta quantidades | Encher a cesta e conferir antes do caixa | Dois passos |
| `adicionar-14-mosaico.html` | Três colunas com a inicial do produto | Teclado de atalhos | Não mostra preço nem marca |
| `adicionar-15-digitar-lista.html` | Escreve vários nomes de uma vez | Bilhete de compras | Nome escrito errado não é encontrado |

Preços e quantidades de compras nesses mockups são inventados.

### O que mudou no app
Arquivo: `src/components/mercado/formulario-adicionar-lista.tsx`.

### Raciocínio
- Analogia: é a lista de papel. Você marca tudo o que precisa e só no fim entrega.
- A tela guarda o que foi marcado em uma lista separada da busca (`marcados`). Por isso, filtrar pelo nome não apaga o que você já marcou.
- Nada é gravado enquanto você marca; só o botão "Adicionar N itens" grava. Assim o Cancelar não precisa desfazer nada.
- Reaproveitei `Marcador` (a caixinha), `agruparPorDepartamento` (os títulos) e `onAdicionarExistente` (a mesma função de antes, chamada uma vez por item marcado).
- Criar um produto novo também adiciona o que já estava marcado, para a escolha não se perder.

### Como validar
1. Em Mercado, abra a Lista de Compras e toque em +.
2. Marque dois produtos, busque um terceiro, marque e apague a busca: os três continuam marcados.
3. Toque em "Adicionar 3 itens" e confira se os três estão na compra.
4. Abra o + de novo: eles aparecem como "Já na compra".
5. Marque um, toque em Cancelar e confira que ele não entrou.
6. Marque um, crie um produto novo e confira que os dois entraram.


## Lista de marcar em cards (31/12/2026) - aguardando sua escolha

- [x] 5 mockups interativos em `mockup/`. O app usava o mockup 9 nesta etapa.
- [x] Mockup escolhido: 19 (cards com marca e preço).
- [x] Implementado (falta validar no aparelho e rodar os testes).

| Arquivo | Ideia | Analogia | Ponto fraco |
|---|---|---|---|
| `adicionar-16-cards-em-linha.html` | Um card por produto, um embaixo do outro | Fichas empilhadas | Cabem menos produtos |
| `adicionar-17-cards-duas-colunas.html` | Cards com caixa em duas colunas | Cartela de bingo | Nomes longos quebram linha |
| `adicionar-18-card-por-categoria.html` | Um card grande por categoria | Uma folha por corredor | Produtos menos separados |
| `adicionar-19-cards-com-preco.html` | Card com marca e preço | Etiqueta de prateleira | Mais informação para ler |
| `adicionar-20-cards-com-quantidade.html` | O card marcado mostra a quantidade | Gaveta que abre | A lista muda de tamanho ao marcar |

Na opção 20, a quantidade escolhida ainda não existe no app e precisaria de lógica nova.

### Raciocínio
- Analogia: é a etiqueta da prateleira. Cada produto tem o seu cartão, com nome, marca e preço.
- Só o visual da linha mudou. Marcar, buscar e confirmar continuam como no mockup 9.
- A marca e o preço vêm da mesma função que a tela usava nos primeiros cards (`resumoDoItem`).

### Como validar
1. Toque em + na Lista de Compras: cada produto aparece em um card, com marca e preço.
2. Marque um card: a caixa enche e a borda muda de cor.
3. Repita os passos de validação do mockup 9.

---

## Telas cheias sem passar pelas barras do sistema (31/12/2026)

- [x] Ajustado `src/components/modal-formulario.tsx` (falta validar no aparelho).

### Raciocínio
- Analogia: é uma moldura de quadro. Antes a moldura rolava junto com a pintura; agora ela fica parada e só a pintura se mexe.
- A margem da barra de notificação saiu do conteúdo que rola e foi para a tela. A dos botões de baixo também, quando não há rodapé.
- Esse componente é usado por outros formulários do app, então o ajuste vale para todos.

### Como validar
1. Abra o + da Lista de Compras e role até o fim: nada deve aparecer atrás do relógio nem dos botões de baixo.
2. Abra outro formulário, como o de transação, e role do mesmo jeito.

### Demais telas
- [x] Ajustado `RolagemSegura`, em `src/components/pagina.tsx` (falta validar no aparelho).
- Analogia: antes havia um espaço em branco no fim do rolo de papel; agora a janela termina antes dos botões.
- As telas com rodapé fixo (Lista de Compras, Compra e detalhe do produto) usam `comRodape`, para não sobrar espaço em dobro.

Como validar: em Contas, Categorias, Configurações e Nova transação, role até o fim e confira que nada passa atrás dos botões de baixo. Nas três telas com rodapé, confira que não apareceu um vão acima do botão.

### Filtro de Investimentos sem rolagem horizontal
- [x] `app/investimentos.tsx` usa o `Chips` que já existe, no lugar da rolagem para o lado (falta validar no aparelho).
- Analogia: em vez de um trilho onde os botões se escondem, é uma prateleira que continua na linha de baixo.

Como validar: em Investimentos, com ativos de mais de um segmento, confira que todos os filtros aparecem e que cada um filtra a lista.


---

## Mockups da tela de Investimentos (31/12/2026) - aguardando sua escolha

- [x] 5 mockups interativos em `mockup/`. Nenhum código do app mudou.
- [ ] Escolher um mockup.
- [ ] Implementar (depois de revisar o que dá para reaproveitar e de você autorizar).

| Arquivo | Ideia | Analogia | Ponto fraco |
|---|---|---|---|
| `investimentos-1-pomar.html` | Cada ativo é uma árvore; você colhe o dividendo | Pomar | Ocupa muito espaço com muitos ativos |
| `investimentos-2-bola-de-neve.html` | Simula o reinvestimento ao longo dos meses | Bola de neve descendo o morro | É uma projeção com preço e dividendo parados |
| `investimentos-3-contas-pagas.html` | Mostra quais contas a renda já paga | Encher copos em fila | Precisaria escolher de onde vêm as contas |
| `investimentos-4-calendario.html` | Dia em que cada dividendo cai | Folhinha na parede | Dois ativos no mesmo dia dividem a cor |
| `investimentos-5-aporte.html` | Digite o aporte e compare os ativos | Comparar preços na prateleira | Ordena só por rendimento, não é recomendação |

Ativos, preços e contas são inventados. "Colher", as contas pagas, a projeção e o aporte seriam lógica nova.

### Mais 5 opções (6 a 10)
| Arquivo | Ideia | Analogia | Ponto fraco |
|---|---|---|---|
| `investimentos-6-predio.html` | Janelas acendem conforme as cotas aumentam | Prédio de aluguel | Precisa de uma legenda para entender |
| `investimentos-7-renda-correndo.html` | Renda por hora, dia e mês, com contador | Taxímetro | É uma média, o dinheiro cai uma vez por mês |
| `investimentos-8-meta.html` | Meta de renda e quanto falta investir | Termômetro de campanha | A meta precisaria ser salva e ir no backup |
| `investimentos-9-cartas.html` | Cartas que viram para mostrar detalhes | Baralho | Os detalhes ficam escondidos |
| `investimentos-10-terreno.html` | Blocos do tamanho do peso de cada ativo | Mapa de terrenos | Ativos pequenos viram blocos apertados |

Ativos e preços são inventados.

### Mais 5 opções (11 a 15)
| Arquivo | Ideia | Analogia | Ponto fraco |
|---|---|---|---|
| `investimentos-11-orbita.html` | Ativos giram em volta da renda | Sistema solar | Mais bonito que prático; cabem até 5 órbitas |
| `investimentos-12-cupom.html` | Renda do mês em formato de recibo | Notinha de mercado | Sem gráfico |
| `investimentos-13-corrida.html` | Ativos disputam por renda, rendimento ou posição | Corrida | Lista longa com muitos ativos |
| `investimentos-14-potes.html` | Pote enche até o dividendo pagar uma cota | Cofrinho | Não mostra a posição |
| `investimentos-15-historico.html` | Barras com a renda de cada mês | Régua de crescimento | Precisa de meses registrados |

Ativos, preços e o histórico são inventados.

### Mais 5 opções (16 a 20)
| Arquivo | Ideia | Analogia | Ponto fraco |
|---|---|---|---|
| `investimentos-16-semaforo.html` | Avisa quando um ativo pesa demais | Semáforo | O limite precisaria ser salvo |
| `investimentos-17-retrospectiva.html` | Resumo da carteira em passos | Retrospectiva de fim de ano | Um número por vez |
| `investimentos-18-conversa.html` | Toque em uma pergunta e a tela responde | Conversa com o gerente | Só responde o que está pronto |
| `investimentos-19-balanca.html` | Compara dois ativos | Balança de feira | Compara só dois por vez |
| `investimentos-20-rosca-segmentos.html` | Rosca por segmento que filtra a lista | Pizza | Fatias pequenas são difíceis de tocar |

Ativos e preços são inventados.

### Mais 5 opções (21 a 25)
| Arquivo | Ideia | Analogia | Ponto fraco |
|---|---|---|---|
| `investimentos-21-aquario.html` | Cada ativo é um peixe do tamanho da posição | Aquário | Mais decorativo que informativo |
| `investimentos-22-trem.html` | Avance os meses e veja a renda acumular | Trem passando por estações | É uma projeção |
| `investimentos-23-galinheiro.html` | Recolha o ovo de cada ativo | Galinha dos ovos de ouro | O recolhimento seria lógica nova |
| `investimentos-24-rios.html` | Rios deságuam na renda; feche um para simular | Afluentes de um lago | Muitos ativos embolam os rios |
| `investimentos-25-album.html` | Complete a página de cada ativo | Álbum de figurinhas | Página longa com muitos ativos |

Ativos e preços são inventados.

### Mais 5 opções (26 a 30)
| Arquivo | Ideia | Analogia | Ponto fraco |
|---|---|---|---|
| `investimentos-26-trilha.html` | Marcos de renda mensal a conquistar | Trilha de mapa do tesouro | Marcos fixos, inventados |
| `investimentos-27-equalizador.html` | Arraste as cotas e ouça o efeito na renda | Mesa de som | É uma simulação, não grava compra |
| `investimentos-28-ceu.html` | Cada cota é uma estrela | Céu estrelado | Mostra no máximo 150 estrelas por ativo |
| `investimentos-29-jornal.html` | A carteira contada como notícia | Jornal da manhã | Mais texto para ler |
| `investimentos-30-escada.html` | Degraus de despesas que a renda cobre | Escada | Os valores dos degraus precisariam ser seus |

Ativos, preços, marcos e despesas são inventados.

### Mais 5 opções (31 a 35)
| Arquivo | Ideia | Analogia | Ponto fraco |
|---|---|---|---|
| `investimentos-31-relogio.html` | Ponteiro passa pelos dias de pagamento | Relógio | Dois ativos no mesmo dia se sobrepõem |
| `investimentos-32-pizzaria.html` | Fatias do tamanho de cada posição | Pizza | Fatias pequenas ficam sem espaço para o nome |
| `investimentos-33-tempo-livre.html` | Converte a renda em horas de trabalho | Banco de horas | Precisa saber o seu salário |
| `investimentos-34-feira.html` | Gaste os dividendos em produtos | Ir à feira com mesada | Poderia usar os preços do Mercado, com lógica nova |
| `investimentos-35-antes-depois.html` | Compara hoje com daqui a 12 meses | Foto de antes e depois | É uma projeção simples |

Ativos, preços de ativos e salário são inventados.

### Mais 5 opções (36 a 40)
| Arquivo | Ideia | Analogia | Ponto fraco |
|---|---|---|---|
| `investimentos-36-foguete.html` | O foguete sobe conforme a renda chega na meta | Lançamento de foguete | A meta é fixa no exemplo |
| `investimentos-37-colmeia.html` | Favos mostram quanto cada ativo rende | Colmeia | Valores aproximados |
| `investimentos-38-ano.html` | Grade de ativos por mês | Calendário de parede do ano | Quadrados pequenos para tocar |
| `investimentos-39-ingressos.html` | Cada pagamento é um ingresso a conferir | Ingresso de cinema | A conferência seria lógica nova |
| `investimentos-40-torre.html` | Blocos empilhados formam o patrimônio | Brinquedo de montar | Torre alta com muita posição |

Ativos, preços, meta e histórico são inventados.
