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

- [x] qual vc acabou de implementar? sempre use rem e não px lembre de usar ui e ux. siga o mockup treinos-lista-combinado.html

# O que foi feito

**Resposta:** a última implementação foi a tela de lista de treinos da Academia (aba "Treinos"), em `src/components/academia/tela-academia.tsx`: 3 cards de resumo, o título "Seus treinos", um card por treino com barrinhas de frequência e o botão tracejado "Novo treino". Ela já seguia o layout do mockup `treinos-lista-combinado.html`, mas usava `px` nos tamanhos.

**Linha de raciocínio:** o projeto usa NativeWind (Tailwind). As classes prontas (`p-4`, `h-12`, `text-base`) já são em rem por baixo. Só os valores "customizados" entre colchetes, como `text-[19px]`, estavam em px. Troquei só esses, dividindo por 16 (1rem = 16px no mockup), então o visual continua igual ao mockup. Analogia: é como trocar "20 centímetros" por "meio palmo": o tamanho é o mesmo, mas agora acompanha a escala da mão (a fonte do sistema) em vez de ser fixo.

| Antes | Depois | Onde |
|---|---|---|
| `py-[13px]` | `py-[0.8125rem]` | card de resumo |
| `text-[19px]` | `text-[1.1875rem]` | número do resumo |
| `text-[9.5px]` / `text-[9px]` | `text-[0.59375rem]` / `text-[0.5625rem]` | rótulo do resumo |
| `rounded-[20px]` | `rounded-[1.25rem]` | card do treino e "Novo treino" |
| `rounded-[14px]` | `rounded-[0.875rem]` | ícone do treino |
| `text-[17px]` | `text-[1.0625rem]` | nome do treino |
| `mt-[7px]`, `h-[5px]`, `rounded-[3px]` | `mt-[0.4375rem]`, `h-[0.3125rem]`, `rounded-[0.1875rem]` | barrinhas de frequência |
| `text-[15px]` | `text-[0.9375rem]` | seta ›  |
| `border-[1.5px]`, `text-[14.5px]` | `border-[0.09375rem]`, `text-[0.90625rem]` | "Novo treino" |

**Correção 2 (tela não ficou igual ao mock):** no celular os valores `[..rem]` entre colchetes não foram aplicados (cantos quadrados, sem barrinhas, sem borda tracejada, fontes erradas). Além disso, uma edição minha tinha comido o espaço entre `rounded-...` e `bg-marca` nas barrinhas, deixando as duas classes coladas e inválidas. Solução: os valores em rem agora são tokens em `tailwind.config.js` (`text-stat-num`, `rounded-card-treino`, `border-tracejado`, `h-1.25`, `mt-1.75`, `py-3.25` etc.), do mesmo jeito que `text-base` já funciona. Para validar: reiniciar o Metro com cache limpo (`npx expo start -c`), porque mudou o config do Tailwind, e comparar de novo com o mockup.

**Correção 3 (tamanhos exatos do mockup):** no NativeWind nativo 1rem valia 14px por padrão, então tudo saía ~12% menor que o HTML. Configurei `inlineRem: 16` no `metro.config.js`, e agora 1rem = 16px, igual ao mockup. Atenção: esse valor é fixado na compilação, então o rem do NativeWind NÃO acompanha a fonte do sistema do aparelho (o que eu disse antes sobre isso estava errado). Isso vale para todas as telas do app: as classes padrão (`p-4`, `text-base`, `h-12`) passam a ser 14% maiores que antes. Conferi a lista valor a valor contra o HTML (resumo, título da seção, card, ícone, barrinhas, seta e "Novo treino") e todos batem. Para validar: `npx expo start -c` e comparar as telas, principalmente as que não são a lista de treinos.

Fora do escopo (ainda em px, outras telas/abas): detalhe do treino, aba Histórico (`text-[12.5px]`, `p-[3px]`...), catálogo e `painel-execucao.tsx`. Posso converter também se quiser.

**Como validar:**
1. Rodar o app, abrir Academia > aba Treinos.
2. Comparar com `mockup/treinos-lista-combinado.html` aberto no navegador: resumo de 3 cards, card do treino com ícone, nome, subtítulo e barrinhas, card tracejado "Novo treino".
3. Conferir que não sobrou `px` na lista: buscar `\[[0-9.]+px\]` entre as linhas da aba Treinos (linhas ~150-195) em `tela-academia.tsx`.

**Requisito funcional (lista de treinos):**
- Mostra o total de treinos, o total de execuções concluídas e o rótulo do último treino (ou "—").
- Lista cada treino com nome, nº de aparelhos, nº de execuções e barrinhas de frequência (máx. 7).
- Tocar no card abre o detalhe do treino.
- Botão "Novo treino" abre a folha de criação.
- Mostra mensagem quando não há treinos.
- Não edita nem exclui treino direto da lista (isso é feito no detalhe).
- Não roda testes nem altera dados.

Pendências para você: posso apagar o mockup `treinos-lista-combinado.html` depois que você validar? E os testes: quer que eu rode agora?
---

- [x] Jiu-jitsu, tela "Treino de hoje": o botão "Ver catálogo de técnicas BJJ" levava para "Nova técnica" em vez de mostrar o catálogo.

**Causa:** o botão abria o formulário "Nova técnica" já pedindo para abrir a lista de técnicas dentro dele (um modal dentro de outro, aberto na hora). O formulário aparecia e a lista não, então parecia que o botão só abria "Nova técnica".

**Linha de raciocínio:** em vez de depender de um modal dentro de outro, a própria tela do Jiu-jitsu abre a lista (`EscolhaProduto`, o mesmo componente que já era usado no formulário, então nada novo foi criado). Analogia: antes você pedia o cardápio e o garçom te levava até a cozinha para pegar o cardápio lá dentro; agora ele entrega o cardápio na mesa e só depois que você escolhe o prato abre a comanda.

**O que mudou:**
- `tela-jiujitsu.tsx`: novo estado `catalogoAberto`; o botão fecha a folha da sessão e abre a lista do catálogo. Ao escolher uma técnica, abre "Nova técnica" já com nome e tipo preenchidos.
- `folha-tecnica.tsx`: a prop `abrirCatalogo` foi trocada por `nomeInicial`. O link "Escolher de uma lista de técnicas comuns" dentro do formulário continua funcionando.

**Como validar:** Jiu-jitsu > Treino de hoje, sem técnicas cadastradas > "Ver catálogo de técnicas BJJ". Deve abrir a lista; ao escolher uma, abre "Nova técnica" com nome e tipo preenchidos; salvar deve adicioná-la.

**Requisito funcional:**
- Abre o catálogo de técnicas comuns do BJJ a partir do treino de hoje.
- Escolher uma técnica abre o cadastro com nome e tipo preenchidos, e o usuário ainda pode ajustar antes de salvar.
- Não salva a técnica automaticamente e não altera o catálogo.

---

- [x] Investimentos: o "Ranking por DY" tem que ficar em outra tela.

**Linha de raciocínio:** a tela principal ficou pesada (resumo, filtros, ativos e ranking). O ranking só serve para comparar, então virou uma tela própria. Analogia: é como tirar a tabela de classificação do placar principal e colocá-la numa página à parte, com um botão "ver classificação" no placar.

**O que mudou:**
- Nova tela `app/investimentos/ranking.tsx` (rota `/investimentos/ranking`), com a mesma lista de antes. Reaproveita `rankingPorDy` de `calculos-fii.ts`, sem lógica nova.
- `app/investimentos.tsx`: o ranking saiu; no lugar entrou o botão "Ver ranking por DY" (só aparece com ativos cadastrados).
- `app/_layout.tsx`: título "Ranking por DY" registrado para a nova tela.

**Atenção (comportamentos que mudaram):**
- O ranking na nova tela considera todos os ativos ativos; ele não segue mais o filtro de segmento (Tijolo/Papel/Híbrido) da tela principal.
- As linhas do ranking não abrem mais os detalhes do ativo. Para ver detalhes, volte para a lista "Seus ativos".
- O código movido ainda usa `px` entre colchetes (`rounded-[14px]` etc.), igual ao que já existia. Posso converter para tokens em rem se quiser.

**Como validar:** Investimentos com ao menos um ativo: a tela não deve mais mostrar o ranking e deve ter o botão "Ver ranking por DY". Tocar abre a tela com posição, ticker, barra e DY; o voltar do sistema retorna a Investimentos.

**Requisito funcional:**
- Mostra o ranking de DY de todos os ativos ativos, do maior para o menor, com barra proporcional ao maior.
- Mostra mensagem quando não há ativo com dividendo esperado.
- Não filtra por segmento, não abre detalhes do ativo e não altera dados.

- [x] Ranking por DY: adicionada uma explicação curta do que é DY no topo da tela (`app/investimentos/ranking.tsx`).

**Raciocínio:** o texto descreve a conta real do app (`dyAnualAtual`: último dividendo por cota ÷ preço atual × 12), para não prometer um cálculo diferente do exibido. Analogia: DY é o "juros" da cota, quanto ela rende por ano em relação ao que custa.

**Como validar:** abrir Investimentos > Ver ranking por DY e ler o texto abaixo do título; o valor de um ativo deve bater com (último dividendo ÷ preço) × 12.

**Requisito funcional:** a tela explica o que é DY e como o valor é calculado; não altera dados.

- [x] Ranking por DY: informação para decidir se compra mais do ativo no mês (escolhido: tendência do dividendo + DY, na tela do ranking).

**Raciocínio:** o DY sozinho engana (um dividendo atípico infla a porcentagem). Cada linha do ranking agora mostra também a variação do último dividendo contra o anterior, reaproveitando `variacaoDividendo`, `textoVariacaoFii` e `classeVariacaoFii` (os mesmos do cartão do ativo). Um texto curto explica como ler os dois juntos. Analogia: DY é a nota da prova; a variação do dividendo mostra se a nota é consistente ou foi sorte de um dia.

**Como validar:** Investimentos > Ver ranking por DY. Cada linha deve ter, abaixo, "Dividendo vs mês anterior" com valor e cor (verde subiu, vermelho desceu) igual ao do cartão do ativo; ativo com um só dividendo mostra o texto de "primeira".

**Requisito funcional:**
- Cada item do ranking mostra o DY e a variação do último dividendo contra o anterior.
- Explica que DY alto com dividendo caindo merece cautela.
- Não diz "compre" ou "não compre", não é recomendação, e não altera dados.

- [x] Ranking por DY: itens distinguidos por cores.

**Raciocínio:** a cor resume a leitura "DY + tendência do dividendo" para você bater o olho, como um semáforo. Verde: dividendo estável ou subindo. Vermelho: dividendo caindo (cautela). Amarelo: sem histórico suficiente. A cor vale para a borda do card, a barra e o número do DY. Usa só cores do tema (`receita`, `despesa`, `alerta`), sem cor nova, e há uma legenda no topo para não depender só da cor (o texto da variação continua em cada linha).

**Como validar:** Investimentos > Ver ranking por DY. Ativo com dividendo subindo/estável aparece verde, caindo vermelho, com um só dividendo amarelo; a legenda deve bater com as cores.

**Requisito funcional:**
- Cada item do ranking é colorido pela tendência do último dividendo (verde, vermelho ou amarelo).
- Legenda explica as três cores.
- A cor não indica recomendação de compra e não altera dados.

---

- [x] Histórico da Academia: a lista de exercícios só mostra os que têm histórico.

**Raciocínio:** o seletor listava todo o catálogo de aparelhos, e o primeiro vinha escolhido mesmo sem nenhuma série. Agora a lista é o catálogo filtrado pelos aparelhos que têm ao menos uma série registrada (`aparelhosComHistorico`). Se o aparelho escolhido não tiver mais histórico (ou nenhum foi escolhido), usa o primeiro da lista. Sem nenhum histórico, aparece uma mensagem no lugar do seletor, estatísticas e gráfico. Analogia: é como o índice de um caderno que só lista as páginas que você já escreveu.

**Como validar:** Academia > Histórico. Com séries em apenas alguns aparelhos, tocar em "Aparelho" deve listar só esses. Sem nenhuma série, deve aparecer "Nenhum exercício com histórico ainda...". A aba Catálogo continua listando todos.

**Requisito funcional:**
- O seletor de exercícios do Histórico mostra só aparelhos com ao menos uma série registrada.
- Abre já no primeiro aparelho com histórico.
- Sem histórico algum, mostra mensagem orientando a registrar séries.
- Não altera o Catálogo nem os dados.

---

- [x] Jiu-jitsu, Treino de hoje: não aparecia a opção da parte do corpo que fadigou.

**Causa:** o seletor de grupos musculares só aparecia depois de marcar uma técnica e ficava no fim da folha, abaixo de toda a lista, então passava despercebido.

**Raciocínio:** o seletor passou a ficar sempre visível, em um cartão logo acima da lista de técnicas ("Onde você sentiu fadiga hoje?"). A regra de salvar não mudou: sem técnica marcada, os grupos não são salvos (`selecionadas.length ? gruposMusculares : []`), e o cartão avisa isso. Analogia: antes o campo "onde doeu" ficava no verso da ficha; agora está na frente.

**Como validar:** Jiu-jitsu > Treino de hoje. O cartão "Onde você sentiu fadiga hoje?" deve aparecer de imediato, com chips de grupos. Marque uma técnica e um grupo, salve, abra Academia > Visão e confira o grupo com fadiga. Reabrir o treino do dia deve manter os grupos marcados.

**Requisito funcional:**
- A folha Treino de hoje mostra sempre a escolha de grupos musculares com fadiga.
- Os grupos só são salvos se ao menos uma técnica estiver marcada.
- Os grupos salvos alimentam a fadiga exibida na aba Visão da Academia.
- Não cria grupos por técnica; a escolha é por treino.

---

- [x] Academia, aba Visão: volume de treino por grupo muscular, medido em quantidade de séries.

**Raciocínio:** na primeira versão o volume era carga × repetições (kg). Você corrigiu: volume é a quantidade de séries. Por isso a função virou `seriesPorGrupo` (`src/lib/academia.ts`), que apenas conta as séries por grupo muscular, na mesma janela de `JANELA_FADIGA_DIAS` dias da fadiga; o grupo vem do aparelho do catálogo. O card fica na Visão, abaixo de "Fadiga por grupo". Analogia: em vez de pesar a mala (kg), contamos quantas malas (séries) cada grupo carregou.

**Como validar:** Academia > Visão, card "Volume por grupo muscular". Registre 3 séries em aparelhos de peitoral: Peitoral deve mostrar "3 séries" com a barra cheia; os demais "0 séries". Séries fora da janela de dias não entram. O número deve ser o mesmo que alimenta o nível de fadiga.

**Requisito funcional:**
- Mostra, por grupo muscular, a quantidade de séries dos últimos `JANELA_FADIGA_DIAS` dias.
- A barra é proporcional ao grupo com mais séries.
- Não considera carga nem repetições, séries de aparelhos fora do catálogo, nem o Jiu-jitsu.
- Não altera dados.

---

- [x] Fadiga muscular: acumula entre Academia e Jiu-jitsu (cor escurece) e cai um nível por dia sem treinar o grupo.

**Antes:** o nível de cada fonte era calculado separado e combinado pelo MAIOR (então perna no Jiu + perna na Academia não escurecia). Além disso, o nível ficava igual por 3 dias e depois sumia de uma vez.

**Raciocínio:** agora cada estímulo vira "pontos" por grupo e por dia (`CargaDia` em `src/lib/corpo.ts`): 1 série da Academia = 1 ponto; 1 treino de Jiu-jitsu marcado = 7 pontos no grupo (o equivalente a fadiga média sozinha, como era antes). As fontes são somadas ANTES de virar nível (`fadigaAcumulada`), então se acumulam. As faixas continuam as mesmas (1-6 verde, 7-12 amarelo, 13+ vermelho). O decaimento (`nivelFadiga`): pega o dia do estímulo mais recente, soma os pontos dele e dos 2 dias anteriores (janela `JANELA_FADIGA_DIAS`), calcula o nível e subtrai 1 por dia parado desde esse estímulo. Assim vermelho vira amarelo depois de 1 dia, verde no 2º dia e some no 3º. Treinar o grupo de novo recalcula a partir do estímulo novo. Analogia: é um copo de água com um furo; cada treino enche, e a cada dia o nível desce uma marca.

**Como validar:** Academia > Visão. Faça, num mesmo dia, 6 séries de peitoral (verde) e marque peitoral no Treino de hoje do Jiu-jitsu: o peitoral deve ir a vermelho. No dia seguinte sem treinar o grupo, vermelho vira amarelo; no outro, verde; no terceiro, sem cor. Os testes de `fadigaPorGrupo`, `fadigaAcumulada` e `fadigaJiujitsuPorGrupo` cobrem esses casos.

**Requisito funcional:**
- A fadiga de um grupo soma séries da Academia e treinos de Jiu-jitsu que marcaram o grupo.
- Quanto mais estímulo recente, mais escuro o nível (verde, amarelo, vermelho).
- Cada dia sem treinar o grupo baixa um nível; após 3 dias parado, o grupo fica sem fadiga.
- Não altera dados salvos nem o card de volume por séries.
- Os pesos (1 ponto por série, 7 por sessão de Jiu-jitsu) e as faixas são calibrados e podem ser ajustados.

---

- [x] Academia: mostrar hora de início e de fim do treino, além da duração. (Fadiga mantida como está; Jiu-jitsu fica sem horário por decisão sua.)

**Raciocínio:** cada execução já guardava `inicio` e `fim` (instantes completos) e `duracaoSegundos`; só não eram exibidos. Não precisou de dado novo nem mexer em backup. Criei `formatarHorario` (`src/lib/academia.ts`) que converte o instante para "HH:mm" no fuso do aparelho. Analogia: o cronômetro já anotava a hora de entrada e de saída no caderno, faltava mostrar a página.

**O que mudou:**
- `tela-academia.tsx`: no "Histórico de execuções", abaixo da data aparece "18:30 – 19:35".
- `painel-execucao.tsx`: durante o treino, abaixo do cronômetro aparece "Início às 18:30".

**Como validar:** Academia > Treinos > abrir um treino > Começar treino: deve aparecer "Início às HH:mm" sob o cronômetro. Finalize e confira, no histórico de execuções, data com "início – fim" e a duração à direita (fim - início deve bater com a duração). Execuções sem fim mostram só o início.

**Requisito funcional:**
- Mostra a hora de início do treino em andamento.
- O histórico de execuções mostra data, hora de início e fim, e duração.
- Horários no fuso local do aparelho; não altera dados salvos nem o Jiu-jitsu.

---

- [x] Jiu-jitsu: tela reorganizada seguindo a opção 5 do mockup (`mockup/jiujitsu-v2-opcao5-semana.html`) e novo campo "Lutei".

**Raciocínio:** a tela tinha blocos demais e os controles do radar ficavam soltos longe do radar. Agora a ordem é: Treino de hoje (com "Só posição" / "Lutei"), card da Semana (Seg a Dom, posição e luta), os 3 números de resumo, e o radar com os controles Execução/Defesa e Contexto dentro do próprio card, depois a lista de tipos. O card "Mais treinada na semana" saiu da tela (a semana ocupa o lugar dele; a função `resumoJiujitsu` continua existindo). Analogia: antes os botões do controle remoto estavam espalhados pela sala; agora ficam no controle.

**"Lutei":** campo opcional `lutei` na sessão (`SessaoJiujitsu`). Fica no cartão do Treino de hoje (toca e grava na hora, se já há técnicas marcadas; se não há, abre a folha) e também na folha "Treino de hoje". Luta pesa mais na fadiga: 10 pontos por grupo marcado contra 7 só de posição (`PONTOS_FADIGA_SESSAO_JIU_COM_LUTA`, número calibrado por mim, ajustável). A exportação já leva o dado (grava o objeto inteiro) e o `parseBackup` agora lê `lutei`.

**O que mudou nos arquivos:** `types/index.ts`, `lib/jiujitsu.ts` (`registrarSessao`, `semanaJiujitsu`, pesos), `lib/backup.ts`, `stores/useFinanceStore.ts`, `components/jiujitsu/tela-jiujitsu.tsx` e `folha-sessao.tsx`; testes em `jiujitsu.test.ts` e `backup-completo.test.ts`.

**Como validar:**
1. Jiu-jitsu > Geral: Treino de hoje no topo, depois Semana, resumo, radar (com Execução/Defesa e Contexto dentro) e tipos.
2. Marque técnicas no Treino de hoje, salve, e toque em "Lutei" no cartão: o dia de hoje na Semana fica vermelho. Em "Só posição" fica roxo.
3. Sem técnica marcada, tocar em "Lutei" abre a folha (não há sessão para gravar).
4. Marque um grupo (ex.: abdômen) com "Lutei": na Academia > Visão a fadiga dele deve pesar mais que só posição.
5. Exporte e importe o backup: o "Lutei" continua marcado.

**Requisito funcional:**
- A tela mostra Treino de hoje, a semana (Seg a Dom) com cada dia como sem treino, só posição ou luta, resumo, radar com controles e lista de tipos.
- Cada sessão pode ser marcada como "Lutei"; sessão com luta pesa mais na fadiga muscular.
- O "Lutei" vai no backup e volta na importação.
- Não permite marcar luta sem técnica marcada, não mostra "Mais treinada na semana" e não altera o Placar.

---

- [x] Jiu-jitsu: o contexto "Base" do radar passou a se chamar "Faixa branca".

**Raciocínio:** "Base" é a nota de Confiança medida contra faixa branca e parceiro leve; o nome não dizia isso. Troquei o rótulo no único lugar onde ele é definido (`ROTULOS_CONTEXTO.base` em `src/lib/jiujitsu.ts`), e a legenda do radar que escrevia "Base" na mão agora usa o mesmo rótulo, para os dois nunca divergirem. O valor interno `"base"` não mudou, então nenhum dado salvo é afetado.

**Como validar:** Jiu-jitsu > Geral, seletor Contexto: a primeira opção deve ser "Faixa branca". Escolha "Faixa azul": a legenda do radar deve mostrar "Faixa branca" e "Faixa azul".

**Requisito funcional:** o contexto padrão do radar aparece como "Faixa branca"; não altera notas nem dados salvos.

---

- [x] Jiu-jitsu, Treino de hoje: ficou óbvio onde adicionar mais uma posição, e o Treino de hoje é o único lugar para isso.

**Causa:** o único caminho para uma posição nova era o botão do catálogo, que só aparecia com a lista vazia; com técnicas já cadastradas não havia nada visível, e o botão antigo fechava a folha (perdendo o que estava marcado).

**Raciocínio:** botão fixo "Adicionar posição" logo abaixo da instrução, com borda roxa para chamar atenção. Ele abre um painel dentro da própria folha, sem fechá-la: escolher do catálogo de posições do BJJ (só as ainda não cadastradas) ou criar uma nova (nome + tipo). A posição é cadastrada e já vem marcada; se já existia, só é marcada. Posições criadas assim entram com Confiança 0; a nota se ajusta depois na técnica. Como tudo acontece na folha, tirei o fluxo antigo que fechava a folha e abria o catálogo na tela. Analogia: antes, para pôr mais um prato na mesa você tinha que sair da cozinha e voltar; agora o botão está ao lado do prato.

**Mudanças:** `folha-sessao.tsx` (botão, painel, catálogo, `onCriarTecnica`), `tela-jiujitsu.tsx` (removido o catálogo avulso; passa `adicionarTecnica`), `folha-tecnica.tsx` (removida a prop `nomeInicial`, sem uso). O botão "Nova técnica" nas telas de tipo continua, para cadastro/edição completa.

**Como validar:** Jiu-jitsu > Treino de hoje com técnicas já cadastradas: o botão "Adicionar posição" deve estar visível no topo. Toque, escolha do catálogo: a posição aparece marcada na lista. Crie uma nova digitando nome e tipo: aparece marcada. Repita para marcar mais de uma no mesmo dia e salve; a Semana e o contador "N técnicas marcadas" devem refletir. Nome já existente apenas marca a existente.

**Requisito funcional:**
- O Treino de hoje permite marcar várias posições no mesmo dia.
- Há um botão "Adicionar posição" sempre visível na folha, que escolhe do catálogo do BJJ ou cria uma nova e já a marca.
- Posição nova entra com Confiança 0 e sem notas de contexto.
- Não duplica posição existente (mesmo nome e tipo): só marca.
- Não permite nome vazio.

---

- [x] Jiu-jitsu, Treino de hoje: botão Catálogo fora do painel, sugestões ao digitar e posições próprias dentro do catálogo.

**Raciocínio:** o botão "Catálogo" agora fica ao lado de "Adicionar posição", sempre visível, e abre a lista direto (sem precisar abrir o painel). Ao digitar o nome no painel, aparecem até 5 sugestões do catálogo que contêm o texto; tocar numa sugestão preenche nome e tipo (não adiciona sozinha). O "catálogo" passou a ser a união das posições comuns do BJJ com as que você já cadastrou: as suas aparecem com "· sua" e escolher uma apenas a marca hoje. Assim toda posição adicionada entra no catálogo sem criar uma segunda lista para manter, já que ela já é uma técnica salva e entra no backup. Analogia: o catálogo é a prateleira da loja; o que você cria passa a ficar na mesma prateleira.

**Como validar:** Treino de hoje: o botão Catálogo aparece ao lado de Adicionar posição. Toque: a lista mostra as posições do BJJ e as suas ("· sua"). Em Adicionar posição, digite "guarda": surgem sugestões; toque numa e confira nome e tipo preenchidos. Crie uma posição nova (ex.: "Minha entrada"), e reabra o Catálogo: ela está lá com "· sua".

**Requisito funcional:**
- O botão Catálogo abre a lista de posições direto da folha do Treino de hoje.
- Ao digitar o nome, mostra até 5 sugestões do catálogo; tocar preenche nome e tipo.
- O catálogo inclui as posições comuns do BJJ e as cadastradas pelo usuário (marcadas como "sua").
- Escolher no catálogo marca a posição hoje, cadastrando-a se for nova.
- Não mantém uma lista de catálogo separada das técnicas.

---

- [x] Jiu-jitsu: catálogo de posições exibido agrupado por tipo (opção 1 do mockup `mockup/catalogo-opcao1-agrupado-por-tipo.html`).

**Raciocínio:** o popup de lista única virou uma visão dentro da própria folha do Treino de hoje (sem abrir outro modal por cima, o que já deu problema neste projeto). Ela tem botão de voltar, busca e uma seção por tipo (Guarda, Passagem, Queda, Finalização, Controle) com a contagem de posições. Cada linha mostra o nome, o selo "sua" quando foi cadastrada por você, e um botão redondo: roxo com "+" se não está marcada hoje, verde com check se está. Tocar marca ou desmarca; se a posição ainda não existe como técnica sua, ela é cadastrada e marcada. A busca esconde as seções sem resultado. As marcações feitas ali ficam ao voltar para o treino. Analogia: antes era uma lista corrida de nomes; agora é uma estante com uma prateleira por tipo.

**Como validar:** Jiu-jitsu > Treino de hoje > botão "Catálogo". Deve aparecer a busca e as seções por tipo. Toque numa posição: ela fica com check verde; toque de novo: desmarca. Digite parte de um nome na busca: somem as seções sem resultado. Volte e confira o contador "N marcadas" e a posição na lista de técnicas; salve e veja a Semana.

**Requisito funcional:**
- O catálogo mostra as posições do BJJ e as cadastradas pelo usuário, agrupadas por tipo, com a contagem por tipo.
- Busca por nome filtra as posições e oculta tipos sem resultado.
- O selo "sua" identifica posições do usuário; o check verde indica marcada hoje.
- Tocar marca ou desmarca; uma posição nova do catálogo é cadastrada com Confiança 0 e marcada.
- Não salva o treino sozinho (o salvamento continua no botão Salvar) e não cria lista de catálogo separada.

---

- [x] Jiu-jitsu, catálogo de posições: tipos recolhíveis.

**Raciocínio:** com o catálogo agrupado por tipo a lista ficava longa. Agora cada tipo é um cabeçalho que se toca para abrir ou recolher, com seta (› recolhido, v aberto). Começam todos recolhidos, e o cabeçalho mostra "N posições" e, quando há, "· M marcadas", para você saber o que já escolheu sem abrir. Quando há texto na busca, os tipos com resultado abrem sozinhos, senão o resultado ficaria escondido. O estado aberto/fechado fica só na tela (não salva nada).

**Como validar:** Treino de hoje > Catálogo: os 5 tipos aparecem recolhidos. Toque em Guarda: abre; toque de novo: recolhe. Marque uma posição e recolha: o cabeçalho mostra "1 marcada". Digite na busca: os tipos com resultado abrem sozinhos.

**Requisito funcional:**
- Cada tipo do catálogo abre e recolhe ao tocar; começam recolhidos.
- O cabeçalho mostra a quantidade de posições e quantas estão marcadas hoje.
- Com busca preenchida, os tipos com resultado ficam abertos.
- Não altera dados salvos.

- [x] Catálogo de posições: os tipos agora começam abertos (antes começavam recolhidos). O estado guarda os tipos FECHADOS (`tiposFechados`), então o padrão é tudo aberto e você recolhe o que não quer ver. Com busca preenchida, continuam todos abertos. Para validar: Treino de hoje > Catálogo, todos os tipos abertos; toque num cabeçalho para recolher.

---

- [x] Jiu-jitsu, tela "Editar técnica / Nova técnica": opção 6 do mockup (`mockup/tecnica-opcao6-tipo-em-seletor.html`), sem scroll horizontal.

**Raciocínio:** os 7 chips de tipo ocupavam 3 linhas (e a primeira versão tinha rolagem lateral, que você não gosta). Agora o tipo é uma linha "Tipo" que abre a lista (reaproveita o componente `Seletor` do app). As notas viraram uma fileira 0 a 10 em que se toca direto na nota (antes eram − e + e um "Limpar" sempre visível). A Faixa branca fica à vista na seção "Execução"; "Outros contextos" (Pesado e faixas azul a preta) começa recolhido e mostra quantas notas existem; nos contextos e na Defesa, tocar na nota já escolhida remove a nota. Salvar, Cancelar e Excluir ficam num rodapé fixo (nova prop opcional `rodape` do `ModalFormulario`; as outras folhas não mudam). A linha "Base" aparece como "Faixa branca" e há uma explicação da escala. Analogia: antes cada nota era um controle de volume com botões; agora é uma régua de 0 a 10 em que você aponta o valor.

**O que mudou:** `src/components/jiujitsu/folha-tecnica.tsx` (Seletor de tipo, componente `EscalaNota`, seções Execução/Defesa; removidos `Passo` e `NotaContexto`) e `src/components/modal-formulario.tsx` (prop `rodape`). A forma de salvar e calcular as notas não mudou.

**Como validar:** Jiu-jitsu > abrir uma técnica. O tipo é um seletor de uma linha. Toque em um número da Faixa branca: ele fica roxo. Abra "Outros contextos", dê uma nota em "Faixa azul" e toque nela de novo: a nota some ("sem nota"). Ligue "Só defesa": só a seção Defesa fica. Salvar, Cancelar e Excluir ficam visíveis embaixo mesmo rolando. Reabra a técnica e confira que as notas persistiram e que o radar reflete.

**Requisito funcional:**
- O tipo da técnica é escolhido em um seletor, sem rolagem horizontal.
- Faixa branca, contextos e Defesa recebem nota de 0 a 10 tocando na fileira; contextos e Defesa permitem remover a nota tocando nela de novo.
- Faixa branca sempre tem valor.
- Outros contextos ficam recolhidos por padrão e mostram a quantidade de notas.
- Com "Só defesa" ligado, só a Defesa é editável.
- Salvar, Cancelar e Excluir ficam fixos embaixo.
- Não muda como as notas são salvas nem calculadas.

---

- [x] Requisito funcional consolidado: `docs/REQUISITOS-FUNCIONAIS.md` atualizado (seções 7, 12 e 13) com tudo desta sessão: ranking por DY em tela própria, "Lutei" e peso de fadiga 10/7, cartão Semana, nova ordem da tela do Jiu-jitsu, "Faixa branca" no lugar de "Base", "Adicionar posição" e catálogo agrupado e recolhível no Treino de hoje, e a nova tela de edição da técnica. Os requisitos listados em cada item acima continuam como resumo por mudança. O `docs/REQUISITOS.md` é do app web antigo e não foi alterado.
