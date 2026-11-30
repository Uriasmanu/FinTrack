# Jiu-jitsu: técnicas, confiança e radar — design

Decisões de domínio em [GLOSSARY.md](../../../GLOSSARY.md) (seção "Jiu-jitsu") e em [ADR 0004](../../adr/0004-jiujitsu-confianca-atual-e-contagem-sem-datas.md).

## Intenção

O usuário treina jiu-jitsu duas vezes por semana e quer ver, num gráfico de radar, o quanto domina cada **Técnica** que sabe. Cadastra cada Técnica com nome, **Tipo** e **Confiança** (0 a 10) e, quando quiser, anota quantas vezes foi finalizado e quantas vezes finalizou, e por qual **Finalização**. Nada disso é obrigatório: uma Técnica só com nome, Tipo e Confiança já entra no radar.

## Objetivos

- Cadastrar, editar e excluir Técnicas com nome, Tipo e Confiança.
- Mostrar um radar geral (um eixo por Tipo) e um radar por Tipo (um eixo por Técnica).
- Anotar, por Técnica, **Finalização Sofrida** e **Finalização Aplicada** (Finalização + número de vezes), de forma opcional.
- Mostrar, em cada Finalização, os totais calculados de quantas vezes foi aplicada e sofrida.

## Não-objetivos e anti-objetivos

- Sem data nas finalizações, sem histórico da Confiança, sem entidade Treino, sem comparar períodos ([ADR 0004](../../adr/0004-jiujitsu-confianca-atual-e-contagem-sem-datas.md)).
- Sem catálogo de Técnicas pré-cadastrado: o usuário cadastra as suas.
- Sem faixa, graduação, parceiro de treino, vídeos, notas, lembretes ou notificações.
- Sem servidor; tudo local ([ADR 0001](../../adr/0001-mobile-local-only.md)).
- Anti-objetivo: o módulo não toca em Saldo, Transações nem Categorias.

## Abordagens consideradas

- **Linhas de Finalização dentro da Técnica (escolhida):** cada Técnica guarda duas listas de `{ finalizacaoId, vezes }`. Guarda o "qual finalização" sem datas e sem registro paralelo.
- **Ocorrência com data a cada finalização:** descartada; exige lançar cada evento e o usuário não vai registrar assim.
- **Dois contadores por Técnica:** descartada; não guarda qual Finalização.
- **Um único radar com todas as Técnicas:** descartado; ilegível com muitas pontas. Os chips dividem por Tipo, e o Geral dá a visão de equilíbrio.

## Modelo de dados

- `TipoTecnica = "guarda" | "passagem" | "contencao" | "raspagem" | "finalizacao"`, lista fixa. Rótulos com acento (Guarda, Passagem, Contenção, Raspagem, Finalização) ficam em um mapa próprio, na ordem dos chips.
- `LinhaFinalizacao { finalizacaoId: string; vezes: number }`, em que `finalizacaoId` aponta para uma Técnica do Tipo `finalizacao` e `vezes` é inteiro maior ou igual a 1.
- `Tecnica { id, nome, tipo: TipoTecnica, confianca: number, finalizacoesSofridas?: LinhaFinalizacao[], finalizacoesAplicadas?: LinhaFinalizacao[] }`. Lista ausente equivale a vazia. Técnica do Tipo `finalizacao` nunca tem as listas.
- `DadosApp.tecnicas: Tecnica[]`; `criarDadosNovos` em `src/lib/storage.ts` começa com `[]`.
- Cada lista tem no máximo uma linha por Finalização.
- Backup (`parseBackup` em `src/lib/backup.ts`):
  - Backup sem `tecnicas` vira `[]`.
  - Descarta Técnica com `id` repetido, `nome` vazio, Tipo desconhecido ou Confiança que não seja inteiro de 0 a 10.
  - Em um segundo passo, descarta linha cuja Finalização não exista ou não seja do Tipo Finalização, e linha com `vezes` inválido.
  - Linhas repetidas da mesma Finalização são somadas.
  - Listas em Técnica do Tipo Finalização são descartadas.
  - Nomes repetidos no mesmo Tipo são mantidos: a regra de nome único vale só ao cadastrar e editar.

## Regras (funções puras em `src/lib/jiujitsu.ts` e `src/lib/radar.ts`)

- **Nome único dentro do Tipo:** compara `normalizarTexto(nome)` (já existe em `src/lib/mercado-produtos.ts`, ignora maiúsculas e acentos). O mesmo nome pode existir em Tipos diferentes. Ao editar, a própria Técnica não conta como duplicada.
- **Confiança:** inteiro de 0 a 10; o valor atual sobrescreve o anterior.
- **Média por Tipo:** média aritmética das Confianças das Técnicas do Tipo. Tipo sem Técnica vale 0 no radar Geral.
- **Radar Geral:** 5 eixos fixos, na ordem Guarda, Passagem, Contenção, Raspagem, Finalização. Sem nenhuma Técnica cadastrada, mostra uma mensagem em vez do radar.
- **Radar de um Tipo:** um eixo por Técnica, no máximo 10. Com mais de 10, entram as 10 de maior Confiança (desempate pelo nome normalizado), desenhadas em ordem alfabética, e um aviso diz que há mais na lista. Com menos de 3 Técnicas, mostra uma mensagem em vez do radar.
- **Escala:** fixa de 0 a 10 (não se ajusta aos dados), com anéis de referência.
- **Geometria:** `radar.ts` converte valores em coordenadas, com o primeiro eixo no topo e sentido horário; recebe a lista de valores, o raio e a escala máxima.
- **Linhas de Finalização:** escolher uma Finalização cria a linha com 1 vez ou soma 1 na linha existente. Baixar para 0 remove a linha.
- **Totais de uma Finalização:** soma das `vezes` de todas as linhas, nas listas de todas as Técnicas, que apontam para ela, separando Aplicada e Sofrida.
- **Uso de uma Finalização:** número de linhas, nas duas listas de todas as Técnicas, que a citam. Com uso maior que zero, ela não pode ser excluída nem trocar de Tipo (o mesmo padrão de `categoriaEmUso`).
- **Mudar o Tipo para Finalização:** apaga as listas da Técnica, depois de confirmação se elas tinham linhas. Mudar entre os outros Tipos mantém as listas.

## Telas

- **Jiu-jitsu** (`app/jiujitsu.tsx`, tela de pilha com título "Jiu-jitsu", registrada em `app/_layout.tsx`): chips no topo, radar e lista. Aberta por uma nova linha "Jiu-jitsu" em `app/(tabs)/mais.tsx`, ao lado de Carro.
  - **Chips:** Geral, Guarda, Passagem, Contenção, Raspagem, Finalização (componente `Chips`).
  - **Geral:** o radar de 5 eixos e, abaixo, uma linha por Tipo com a média da Confiança e o número de Técnicas.
  - **Um Tipo:** o radar e, abaixo, todas as Técnicas do Tipo com a Confiança, mais o botão "Nova técnica".
- **Folha de edição** (como `FolhaCalibragem`, em `ModalFormulario`), aberta ao tocar numa Técnica e pelo botão "Nova técnica", que já vem com o Tipo do chip:
  - Nome, Tipo e Confiança (0 a 10, com ajuste rápido).
  - Para Tipos que não são Finalização: as duas listas, **Fui finalizada** e **Finalizei**, cada linha com a Finalização, o número de vezes (mais e menos), e botão para escolher uma Finalização.
  - Para uma Finalização já cadastrada: os totais calculados, "Aplicada N vezes" e "Sofrida N vezes".
  - "Excluir" ao editar, com confirmação; bloqueado se a Técnica for uma Finalização em uso.
- **Mensagens:** nome repetido no Tipo; Finalização em uso ("Usada em N registros", ao excluir ou trocar de Tipo); sem Finalização cadastrada ao tentar escolher uma ("Cadastre uma Técnica do tipo Finalização primeiro").

## Store

- `gravarJiujitsu`, no padrão de `gravarCarro`: aplica no estado, salva e volta ao estado anterior se o salvamento falhar.
- Ações: `adicionarTecnica`, `editarTecnica`, `excluirTecnica`.
- `adicionarTecnica` e `editarTecnica` devolvem `"ok"` ou `"duplicado"`, como `renomearProdutoMercado`. `editarTecnica` também devolve `"em-uso"` ao trocar o Tipo de uma Finalização citada, e `excluirTecnica` devolve `"ok"` ou `"em-uso"`. A tela mostra a mensagem correspondente.

## Restrições

- Nenhuma dependência nova: o radar usa `react-native-svg`, que o Carro já exige.
- Testes unitários só de funções puras em `src/lib`: média por Tipo, escolha das 10 pontas, nome único, soma de linhas, totais e uso de uma Finalização, geometria do radar e normalização do backup (`backup.test.ts`). Nada de teste de repositório. Store, radar e telas são verificados em aparelho.
- Comentários curtos, no máximo 2 linhas, conforme a convenção do dono.

## Suposições a conferir

- A Confiança de uma Técnica nova começa em 0 e o usuário ajusta ao criar.
- Mudar o Tipo para Finalização apaga as listas da Técnica (com confirmação quando houver linhas).
- O seletor de Finalização só lista as já cadastradas; não cria uma Finalização na hora.
- Backup com Confiança não inteira (ex.: 7,5) descarta a Técnica, além da Confiança fora de 0 a 10.

## Deixado ao construtor

- Cores, espessuras e anéis do radar, dentro do tema existente (`useCores`).
- Rótulos dos eixos (abreviar nomes longos) e, se couber, destacar uma ponta ao tocar, como no `GraficoConsumo`.
- Forma do ajuste rápido da Confiança (botões de mais e menos ou uma fileira de 0 a 10).
- Ícone da linha em Mais e texto exato das mensagens e dos estados vazios.
