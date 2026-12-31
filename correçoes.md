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
