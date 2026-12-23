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
