# Diretrizes: 
- Seu comportamento deve sempre ser igual ao de um Programador Senior
- Antes de fazer qualquer alteração verifique qual é o padrão do projeto
- quando fizer uma alteração explique a linha de raciocinio que você teve para aplicar essa implementação.
- Leve em consideração que eu sou dev Jr. quando for explicar
- as explicações devem ser escritas nesse .md
- apos as correçoes edite esse documento com o que foi feito e como faz para validar
- sempre faça uma marcação nos itens que ja foram corrigidos nesse .md
- antes de sair implmentando logicas novas veja se ja existe uma logica que possa ser reaproveitada, mas tem que me pergunta antes de sair implementando
- mockups devem ser salvos em uma pasta chamada mockup e na liguagem html
- entendo explicações em forma de analogia
- so rodar os testes depois que você me pergunta se ja acabou todas as implmentações


# minhas orientações

cade a imagem da execução do exercicio?
separe em mais abas as coisa para de enfiar tudo em uma tela só

- [x] Feito — ver "Ajustes 2026-12-19 (tarde)" abaixo.

# Implementações

## Ajustes 2026-12-19 (tarde)

**1. Mais abas, em vez de tudo numa tela só**

A tela Academia agora tem 3 abas (igual ao Jiu-jitsu, que já separa "Geral" de "Placar"): **Visão** (corpo + fadiga por grupo), **Treinos** (seus treinos e registro de série) e **Catálogo** (lista de aparelhos).

**2. Imagem de execução do exercício**

Cada aparelho do Catálogo agora mostra uma imagem de execução ao expandir, vinda do **wger.de** (banco de exercícios aberto, licença Creative Commons). Fiz isso manualmente, exercício por exercício, e descartei as imagens erradas ou com marca de empresa:
- Conferi visualmente cada imagem antes de usar (trocaram 2: a de "Rosca na polia" estava mostrando halteres em vez de polia, e a de "Tríceps na polia" tinha uma marca d'água de uma empresa de equipamentos — troquei as duas por versões corretas e sem marca).
- "Abdominal (máquina)" ficou **sem imagem** por enquanto: só achei abdominal no chão, não numa máquina — prefiro deixar sem a trocar por uma errada.
- Cada imagem mostra o crédito do autor (exigência da licença CC), pequeno, embaixo do texto de execução.

**Raciocínio:** em vez de desenhar os exercícios eu mesmo (mesmo erro que o corpo da fadiga), usei um banco de imagens já pronto e de uso livre, e conferi cada uma à mão — como quem compara a embalagem com a nota fiscal antes de aceitar a entrega.

**Como validar:**
1. Abrir Treino → Academia → aba Catálogo.
2. Tocar em qualquer aparelho e ver a imagem de execução aparecer acima do texto, com o crédito embaixo.
3. Conferir que "Abdominal (máquina)" aparece só com texto (sem imagem), de propósito.
4. Abrir Treino → Academia e ver as 3 abas (Visão / Treinos / Catálogo) em vez de tudo numa tela.

**Arquivos novos:** `assets/exercicios/*` (12 imagens), `src/components/academia/imagens-aparelhos.ts`.

- [x] Feito — ver "Ajustes 2026-12-19 (noite)" abaixo.

## Ajustes 2026-12-19 (noite) — desfazer a tela "Treino"

**Sua pergunta:** por que empilhei abas dentro de abas, e qual a melhor arquitetura.

**O que tinha de errado:** eu só copiei o padrão de abas (`Segmento`) que o Jiu-jitsu já usava, sem perceber que colocar Academia como "irmã" dele na mesma tela criava 2 níveis de aba empilhados: Mais → Treino → (Jiu/Academia) → (Visão/Treinos/Catálogo). É como guardar uma gaveta dentro de outra gaveta: funciona, mas fica difícil de achar as coisas rápido. Nenhuma outra tela do app (Carro, Investimentos, Mercado) tem mais de 1 nível de aba — então isso quebrava o padrão do projeto, não seguia ele.

**O que mudou:** desfiz a tela `app/treino.tsx`. Agora "Jiu-jitsu" e "Academia" voltam a ser 2 entradas separadas no menu "Mais" (`app/jiujitsu.tsx` e `app/academia.tsx`), cada uma com só 1 nível de abas internas (Jiu-jitsu: Geral/Placar; Academia: Visão/Treinos/Catálogo) — igual ao resto do app.

**Sobre juntar a fadiga dos dois depois:** você perguntou se dá pra contar a fadiga que as posições de Jiu-jitsu causam, junto com a da Academia, mais pra frente. Dá sim — isso é independente de como as telas estão organizadas. O cálculo de fadiga da Academia já é por `GrupoMuscular` (peito, costas, pernas...); no futuro, basta mapear cada posição do Jiu-jitsu pra um ou mais desses grupos e somar as duas fontes numa função só. Separar as telas agora não atrapalha isso depois.

**Como validar:**
1. Abrir "Mais" e ver "Jiu-jitsu" e "Academia" como 2 itens separados (não mais "Treino").
2. Abrir cada um e confirmar que o conteúdo é o mesmo de antes, só sem o nível de aba extra por cima.

**Arquivos:** removido `app/treino.tsx`; novos `app/jiujitsu.tsx` e `app/academia.tsx`; atualizados `app/_layout.tsx` e `app/(tabs)/mais.tsx`.

- [x] Feito — ver "Ajustes 2026-12-19 (madrugada)" abaixo.

## Ajustes 2026-12-19 (madrugada) — grupo muscular, não parte do corpo

**Sua observação:** eu tinha agrupado os aparelhos por "parte do corpo" (Peito, Costas, Ombros, Braços, Abdômen, Pernas) em vez de por músculo de verdade. É a diferença entre dizer "dor na perna" (vago, qualquer coisa ali) e "dor no quadríceps" (o músculo específico que foi trabalhado) — "Braços", por exemplo, escondia que Rosca (bíceps) e Tríceps na polia são músculos opostos, que não cansam juntos; "Pernas" escondia que Leg press/Cadeira extensora (quadríceps) e Mesa flexora (posterior de coxa) também são músculos diferentes.

**O que mudou:** troquei os 6 grupos por região para 8 grupos por músculo real, mapeados conforme o que cada aparelho do catálogo realmente trabalha:
- Peito → **Peitoral**
- Braços → **Bíceps** (rosca na polia) e **Tríceps** (tríceps na polia), separados
- Pernas → **Quadríceps** (leg press, cadeira extensora) e **Posterior de coxa** (mesa flexora), separados
- Costas, Ombros e Abdômen continuam (só esses três aparelhos já representam o músculo certo).

Isso também deixou o corpo (aba Visão) mais preciso: cada grupo agora acende só a parte real do boneco (ex: bíceps não acende mais o antebraço, só porque estavam juntos antes).

**Como validar:**
1. Abrir Academia → aba Catálogo e ver "Peitoral", "Bíceps", "Tríceps", "Quadríceps", "Posterior de coxa" em vez dos nomes antigos.
2. Abrir aba Visão e ver 8 linhas em "Fadiga por grupo" em vez de 6.
3. Registrar uma série em "Rosca na polia" e conferir que só o Bíceps sobe de fadiga (Tríceps continua "sem treino").

**Arquivos:** só `src/lib/academia.ts` (tipos, catálogo e mapeamento do corpo); nada mudou em `tela-academia.tsx` nem no store, porque já liam os grupos de forma genérica.

- [x] Feito — ver "Ajustes 2026-12-19 (madrugada 2)" abaixo.

## Ajustes 2026-12-19 (madrugada 2) — menu "Novo treino"

**Seus dois pedidos:** (1) os botões Voltar/Salvar não apareciam na tela de criar treino; (2) poder expandir um aparelho e ver o exemplo de execução enquanto escolhe quais entram no treino.

**Por que o botão "sumia":** o botão sempre existiu (Salvar/Cancelar ficam no fim do formulário, como em todo formulário do app), só que a lista de 13 aparelhos empurrava os botões pra muito longe — era preciso rolar bastante a tela toda pra achá-los. É como um formulário de papel em que a assinatura fica na última folha de um anexo enorme: ela está lá, só difícil de alcançar.

**O que mudou:**
1. A lista de aparelhos agora tem rolagem própria, com altura limitada — então "Salvar" e "Cancelar" ficam sempre visíveis logo abaixo dela, sem precisar rolar o formulário inteiro.
2. Cada aparelho da lista ganhou uma setinha (▶) pra expandir e mostrar a imagem de execução + o texto, igual já existe na aba Catálogo — sem misturar com o toque de marcar/desmarcar o checkbox, que continua sendo clicar no nome.

**Como validar:**
1. Academia → aba Treinos → "+ Novo treino".
2. Ver que "Salvar" e "Cancelar" aparecem logo abaixo da lista de aparelhos, sem precisar rolar até o fim da tela.
3. Tocar na setinha de um aparelho (ex: Supino reto) e ver a imagem/execução abrir ali mesmo, sem desmarcar o checkbox.

**Arquivos:** `src/components/academia/folha-treino.tsx`.

- [x] Feito — ver "Ajustes 2026-12-19 (madrugada 3)" abaixo.

## Ajustes 2026-12-19 (madrugada 3) — aproveitar melhor a tela do "Novo treino"

**Seu apontamento:** depois do ajuste anterior, sobrava bastante espaço vazio embaixo dos botões Salvar/Cancelar — eu tinha dado uma altura fixa (320) pra lista de aparelhos, então em telas maiores sobrava vazio, e em telas menores talvez ainda faltasse espaço.

**O que mudou:** troquei a altura fixa por um layout que se adapta ao tamanho real da tela: título e campo "Nome" ficam fixos no topo, a lista de aparelhos ocupa **todo o espaço que sobra** no meio (ela que cresce ou encolhe, não os botões), e Salvar/Cancelar ficam fixos embaixo, sempre colados à lista — como uma gaveta com divisórias fixas em cima e embaixo, e só o espaço do meio é elástico. Tecnicamente troquei de "tudo dentro de uma lista que rola" para "só a lista de aparelhos rola, dentro de um quadro de tamanho fixo".

**Como validar:**
1. Academia → aba Treinos → "+ Novo treino".
2. Ver que não sobra espaço vazio embaixo de "Cancelar" — a lista de aparelhos ocupa o restante da tela.
3. Rolar a lista de aparelhos: título, campo Nome e os botões continuam parados no lugar.

**Arquivos:** `src/components/academia/folha-treino.tsx`.

- [x] Feito — ver "Ajustes 2026-12-19 (madrugada 4)" abaixo.

## Ajustes 2026-12-19 (madrugada 4) — fadiga do Jiu-jitsu, por checkbox

**Sua pergunta:** dá pra saber qual grupo muscular uma posição de Jiu-jitsu afeta? Ou melhor, dar checkbox na posição pra você mesmo marcar.

**Minha resposta:** não dá pra eu adivinhar com confiança — cada técnica depende de como você mesmo executa (uma raspagem pode puxar mais perna ou mais core dependendo do seu jeito). Sua ideia é o caminho certo, e foi isso que implementei. Decidimos juntos (nas perguntas que te fiz):
- Marcar o grupo muscular **por técnica individual** (não por tipo), já que técnicas do mesmo tipo podem fadigar músculos diferentes.
- Registrar "treinei isso hoje" com um **checklist diário** de técnicas, parecido com a série da Academia.
- Mostrar a fadiga **junta** (Jiu-jitsu + Academia) só na tela Academia, que já tem o corpo.

**O que mudou:**
1. Cada técnica cadastrada (editar/nova) agora tem uma lista de "chips" pra marcar quais grupos musculares ela fadiga — fica salvo na própria técnica, é opcional, você preenche no seu ritmo.
2. Na tela Jiu-jitsu, um cartão novo no topo "Treino de hoje" abre um checklist com todas as técnicas (agrupadas por tipo); você marca as que treinou/rolou hoje e salva. Isso fica guardado com a data (um registro por dia, editável).
3. Toda técnica marcada no "treino de hoje" conta uma fadiga **fixa, nível médio** (não soma por volume, como é na Academia) pros grupos musculares que ela afeta, válida pelos mesmos 3 dias da janela da Academia.
4. Na aba Visão da Academia, o corpo e a barra "Fadiga por grupo" agora mostram o **maior nível entre Academia e Jiu-jitsu** por grupo — ex: se o Jiu deixou o abdômen em "média" e a Academia não trabalhou abdômen, aparece "média"; se a Academia já tiver deixado "alta", prevalece "alta".

**Raciocínio técnico (pra você entender a decisão, não só o resultado):** o conceito de "grupo muscular" e "fadiga" deixou de ser exclusivo da Academia — criei um arquivo novo, `src/lib/corpo.ts`, só com isso (tipos, níveis, o mapeamento pro desenho do corpo), e tanto `academia.ts` quanto `jiujitsu.ts` agora bebem dessa fonte única. É como ter uma régua só, usada pelos dois lados, em vez de cada um inventar a sua.

**Como validar:**
1. Jiu-jitsu → abrir uma técnica (ou criar uma nova) → marcar 1 ou 2 grupos musculares em "Grupos musculares que esta técnica fadiga" → Salvar.
2. Jiu-jitsu → tocar em "Treino de hoje" (card no topo) → marcar essa técnica → Salvar.
3. Abrir Academia → aba Visão → ver que o(s) grupo(s) marcado(s) aparecem com fadiga "média", mesmo sem registrar nenhuma série na Academia.
4. Registrar séries na Academia num grupo que dê nível "alta" e conferir que ele continua "alta" mesmo que o Jiu-jitsu só desse "média" pro mesmo grupo (o maior dos dois prevalece).

**Arquivos novos:** `src/lib/corpo.ts`, `src/components/chips-multi.tsx`, `src/components/jiujitsu/folha-sessao.tsx`.
**Arquivos alterados:** `src/types/index.ts` (campo `gruposMusculares` em Tecnica, tipo `SessaoJiujitsu`, `sessoesJiujitsu` em DadosApp), `src/lib/jiujitsu.ts` (`registrarSessao`, `fadigaJiujitsuPorGrupo`), `src/lib/academia.ts` (passou a importar os conceitos de `corpo.ts`), `src/lib/storage.ts`, `src/lib/backup.ts`, `src/lib/backup-completo.test.ts`, `src/lib/metas-predefinidas.test.ts`, `src/stores/useFinanceStore.ts` (`registrarSessaoJiujitsu`), `src/components/jiujitsu/folha-tecnica.tsx`, `src/components/jiujitsu/tela-jiujitsu.tsx`, `src/components/academia/corpo-academia.tsx`, `src/components/academia/tela-academia.tsx`.

- [x] Feito — ver "Ajustes 2026-12-19 (madrugada 5)" abaixo.

## Ajustes 2026-12-19 (madrugada 5) — conferi seu backup real + barra de navegação embaixo

**Pergunta 1 — o catálogo de técnicas integra com o que você já tem?** Sim, sem precisar de migração. Abri o `fintrack-2026-12-16.json` (seu export real) e conferi: você tem 29 técnicas cadastradas (Aranha, De La Riva, Triângulo, Armlock, etc.), todas com `tipo` batendo certinho com os 7 tipos que o app usa hoje. Nenhuma tem `gruposMusculares` ainda — e isso é esperado, porque criei esse campo como **opcional**: é como adicionar uma coluna nova numa planilha antiga, as linhas antigas só ficam em branco nela até você preencher. Suas técnicas já aparecem normalmente no catálogo e no checklist "Treino de hoje"; você só vai marcando o grupo muscular de cada uma no seu ritmo.

**Pergunta 2 — por que abas no topo em vez de um menu fixo embaixo, como a tela inicial?** Antes eu tinha só copiado o padrão de "pílulas" (`Segmento`) que já existe em outras telas (Mercado, o próprio Jiu-jitsu). Você preferiu o visual de barra fixa embaixo, como a navegação principal do app (Início/Extrato/Mercado/Mais). Isso eu implementei:

**O que mudou:** criei um componente novo, `BarraInferiorAbas`, com a mesma aparência da barra de navegação principal (ícone + texto, destaque de cor no item ativo, fixa embaixo da tela). As telas Jiu-jitsu (Geral/Placar) e Academia (Visão/Treinos/Catálogo) agora usam essa barra fixa embaixo em vez do `Segmento` no topo. Tecnicamente, isso significou reestruturar as duas telas: o conteúdo rola dentro de uma área própria por cima, e a barra fica fixa, sempre visível, por baixo dela — como uma TV com controle remoto sempre no mesmo lugar embaixo da tela, não misturado com o que está passando.

**Raciocínio:** essa barra nova é só visual — parece com a barra de navegação principal do app, mas não é "a mesma": a de baixo da tela inicial é controlada pelo Expo Router (as rotas de verdade); essa aqui troca só um estado local dentro da própria tela, porque Jiu-jitsu/Academia são uma única tela cada, não rotas separadas por seção.

**Como validar:**
1. Abrir Jiu-jitsu: ver "Geral" e "Placar" como uma barra fixa embaixo, com ícone, em vez das pílulas no topo.
2. Abrir Academia: ver "Visão", "Treinos" e "Catálogo" na mesma barra fixa embaixo.
3. Rolar o conteúdo de qualquer uma: a barra de baixo não se move, continua sempre visível e clicável.

**Arquivos novos:** `src/components/barra-inferior-abas.tsx`.
**Arquivos alterados:** `app/jiujitsu.tsx`, `app/academia.tsx`, `src/components/jiujitsu/tela-jiujitsu.tsx`, `src/components/academia/tela-academia.tsx`.

- [x] Feito — ver "Ajustes 2026-12-19 (madrugada 6)" abaixo.

## Ajustes 2026-12-19 (madrugada 6) — corrigi o bug + mudei onde o grupo muscular é marcado

**O bug:** ao tocar em "Treino de hoje", a lista de técnicas não aparecia. A causa: eu tinha construído essa tela com um `Modal` montado à mão por mim (`Modal` + `SafeAreaProvider` + um layout flexível que eu mesmo escrevi), em vez de usar o `ModalFormulario` que toda outra ficha do app usa (inclusive a de técnica, que funciona direitinho). Esse "molde" próprio tinha algo de errado na forma como divide o espaço da tela, que fazia a lista ficar com altura zero — por isso a tela abria, mas o conteúdo "sumia". Troquei pelo `ModalFormulario` já comprovado, que resolve o bug na raiz.

**Sua correção de design:** você explicou que a ideia real é: depois do treino, marcar o que foi treinado (reaproveitando a listagem de técnicas que já existe) **mais** marcar os grupos musculares que você sentiu afetados — e isso deve ser feito **a cada treino do dia**, não uma vez só guardado na ficha da técnica (porque o mesmo movimento pode cansar músculos diferentes dependendo do dia).

**O que mudou:**
1. Tirei o checklist de grupo muscular que eu tinha colocado na ficha de criar/editar técnica — ele não existe mais lá.
2. Em "Treino de hoje", depois de marcar as técnicas treinadas, aparece um checklist único de grupos musculares pro treino do dia inteiro (não um por técnica) — você marca o que sentiu, e salva junto.
3. A fadiga de Jiu-jitsu agora é calculada direto da sessão do dia (`gruposMusculares` ali dentro), não mais precisa olhar a ficha de cada técnica.

**Como validar:**
1. Jiu-jitsu → tocar em "Treino de hoje" → confirmar que a lista de técnicas aparece, agrupada por tipo.
2. Marcar 1+ técnicas → aparece o checklist "Grupos musculares que você sentiu afetados hoje" → marcar 1-2 grupos → Salvar.
3. Abrir Academia → aba Visão → conferir que esses grupos aparecem com fadiga "média".
4. Abrir a ficha de uma técnica (criar/editar): confirmar que não tem mais nenhum campo de grupo muscular ali.

**Arquivos alterados:** `src/types/index.ts` (gruposMusculares saiu de Tecnica, entrou em SessaoJiujitsu), `src/lib/jiujitsu.ts` (`registrarSessao` e `fadigaJiujitsuPorGrupo` usam o grupo da sessão, não mais da técnica), `src/lib/backup.ts`, `src/lib/backup-completo.test.ts`, `src/stores/useFinanceStore.ts`, `src/components/jiujitsu/folha-tecnica.tsx` (campo removido), `src/components/jiujitsu/folha-sessao.tsx` (reescrita com `ModalFormulario` + checklist de grupo muscular do dia), `src/components/jiujitsu/tela-jiujitsu.tsx`, `src/components/academia/tela-academia.tsx`.

## Ajustes 2026-12-19 (madrugada 7) — separei treino montado de treino executado

**O pedido:** "na academia tem que separa a parte do treino montado e a do treino executado" — com um botão "Começar" que conta o tempo, podendo adicionar ou remover exercício só naquele dia (sem bagunçar o treino salvo), guardando tudo pra acompanhar o progresso de carga/série/repetição.

**Analogia pra entender a separação:** pense no "Treino A" que você monta (`TreinoAcademia`) como a *receita* de um prato, e cada vez que você efetivamente cozinha como uma *execução* daquela receita (`ExecucaoTreino`, tipo novo). Numa certa noite você pode trocar um ingrediente ou pular outro — isso não reescreve a receita original, só aquela noite específica foi diferente. É exatamente isso: a `ExecucaoTreino` nasce como uma cópia da lista de aparelhos do treino, mas depois de nascida ela vive a vida dela — pode ganhar ou perder aparelho sem tocar no treino salvo.

**O que mudou:**
1. **Novo tipo `ExecucaoTreino`** (`src/types/index.ts`): `{ id, treinoId, data, aparelhoIds, inicio, fim?, duracaoSegundos? }`. Fica numa lista nova em `DadosApp.execucoesTreino`.
2. **`SerieAcademia` ganhou `execucaoId?`** — opcional pra não quebrar séries antigas (de antes dessa funcionalidade existir), e pra saber a qual execução cada série pertence.
3. **Funções novas em `src/lib/academia.ts`:** `iniciarExecucao` (copia os aparelhos do treino pro dia), `finalizarExecucao` (calcula a duração pela diferença de horário), `adicionarAparelhoExecucao`/`removerAparelhoExecucao` (só na execução do dia), `execucaoAtivaDoTreino` (acha a execução em andamento, se houver), `ultimaSerie` (acha a última vez que você fez esse aparelho, pra comparação), `formatarDuracao` (formata segundos em "48 min" ou "1h 05min"). `proximaSerie` passou a contar dentro da execução (antes contava por treino+data, que não fazia mais sentido com múltiplas execuções possíveis).
4. **Tela Academia → aba Treinos:** abrir um treino agora mostra o plano (lista só de leitura, não dá mais pra registrar série direto por ali) + botão "Começar treino". Isso é a parte literal de "separar": enquanto não existe uma execução ativa, você só vê o que foi planejado, não registra nada.
5. **Componente novo `PainelExecucao`:** aparece só quando o treino aberto tem uma execução em andamento. Mostra cronômetro ao vivo (atualiza a cada segundo), a lista de aparelhos daquela execução (que pode já ter sido editada), um botão "+ Adicionar exercício" (escolhe entre os aparelhos do catálogo que ainda não estão na execução), um "x" pra remover aparelho da execução, e "Finalizar treino" (pede confirmação, calcula e salva a duração). Tocar num aparelho abre a ficha de série de sempre (`FolhaSerie`), agora mostrando "Última vez: Xkg × Y (série Z)" acima dos campos, pra você comparar com o treino anterior nesse mesmo aparelho.
6. **Histórico:** quando não há execução ativa, a tela mostra as execuções já finalizadas daquele treino (data + duração).

**Por que isso não quebra nada:** `treinosAcademia` (o "montado") nunca é alterado por essas ações — só li o `aparelhoIds` dele pra criar a cópia inicial da execução. Séries e execuções antigas continuam existindo mesmo sem `execucaoId`; `ultimaSerie` ainda as enxerga normalmente.

**Como validar:**
1. Academia → Treinos → abrir um treino → confirmar que a lista aparece só pra leitura (sem o ícone de "+" de antes) e tem um botão "Começar treino".
2. Tocar "Começar treino" → ver o cronômetro rodando, a lista de aparelhos virar clicável de novo, e os botões "+ Adicionar exercício"/"Finalizar treino".
3. Tocar "+ Adicionar exercício" → escolher um aparelho que não estava no treino → confirmar que ele aparece na lista da execução (mas não no treino salvo, feche e abra de novo o treino sem execução ativa pra conferir).
4. Tocar o "x" de um aparelho → confirmar que ele some da execução daquele dia.
5. Registrar uma série de um aparelho que você já tinha feito antes → conferir que aparece "Última vez: ..." na ficha.
6. Tocar "Finalizar treino" → confirmar → voltar pro treino: deve mostrar de novo o plano (sem execução ativa) + a execução recém-terminada no "Histórico de execuções", com a duração certa.

**Arquivos novos:** `src/components/academia/painel-execucao.tsx`.
**Arquivos alterados:** `src/types/index.ts`, `src/lib/academia.ts`, `src/lib/academia.test.ts`, `src/lib/storage.ts`, `src/lib/backup.ts`, `src/lib/backup-completo.test.ts`, `src/stores/useFinanceStore.ts`, `src/components/academia/tela-academia.tsx`, `src/components/academia/folha-serie.tsx`.

## Ajustes 2026-12-19 (madrugada 8) — catálogo de técnicas BJJ + UI/UX do treino executado

**Pedido 1 — "Treino de hoje" vazio não pode só mostrar 'nenhuma técnica cadastrada':** você pediu técnicas pré-registradas do Jiu-jitsu Brasileiro, além das que você já cadastra. Perguntei como isso deveria se comportar e você escolheu o modelo "catálogo de sugestão": não vira dado seu automaticamente (pra não inventar confiança/estatística por você), mas fica disponível na hora de criar uma técnica nova.

**O que mudou:**
1. `src/lib/jiujitsu.ts`: novo `CATALOGO_TECNICAS_BJJ`, uma lista fixa com ~40 técnicas comuns (Armlock, Triângulo, Mata-leão, Kimura, De La Riva, Montada, Passagem torreando, etc.), cada uma já com o `tipo` certo (guarda/passagem/controle/raspagem/queda/finalização/chamada de guarda). É o mesmo padrão do `CATALOGO_APARELHOS` da Academia: uma referência fixa, não dado do usuário.
2. `FolhaTecnica` (criar técnica nova): link "Escolher de uma lista de técnicas comuns do BJJ" acima do campo Nome. Ao escolher uma, preenche nome e tipo automaticamente — você ainda define a confiança e salva como sempre, então continua sendo 100% sua técnica, só economiza a digitação.
3. `FolhaSessao` ("Treino de hoje"): melhorei o estado vazio (quando não há nenhuma técnica cadastrada) — antes só tinha uma frase seca; agora tem um quadro com ícone explicando onde cadastrar e que dá pra escolher da lista pronta. Também adicionei uma "pílula" mostrando quantas técnicas estão marcadas, pra dar feedback visual.

**Pedido 2 — melhorar a tela do treino sendo executado e da Academia (UI/UX):**
1. **Cronômetro mais visível:** antes era um texto pequeno ao lado de um título; agora é um bloco centralizado, com ícone de relógio e número grande, mais fácil de ler de relance (igual um app de corrida/treino).
2. **Indicador de progresso:** mostra "X/Y com série" no canto do cartão do cronômetro, pra você saber de relance quantos aparelhos já fez hoje sem precisar rolar a lista toda.
3. **Ícone de check:** cada aparelho da execução troca o ícone de "+" por um "✓" verde-azulado assim que tem pelo menos 1 série registrada — feedback visual imediato do que já foi feito.
4. **Tag "extra de hoje":** se você adicionou um aparelho que não estava no treino planejado, ele ganha uma etiqueta discreta — assim fica claro, olhando a lista, o que é do plano original e o que foi decisão do dia.
5. **Tela do treino fechado (sem execução ativa):** cada aparelho do plano agora tem um iconezinho de "barbell", e o cabeçalho mostra "Último treino: {data}" quando já existe histórico — contexto útil antes de apertar "Começar".
6. **Botão de começar mais chamativo:** troquei o texto por "▶ Começar treino" (mesmo padrão de prefixo visual que "+ Novo treino" já usa no app).

**Como validar:**
1. Jiu-jitsu → Geral → "+ Nova técnica" → tocar "Escolher de uma lista de técnicas comuns do BJJ" → escolher uma → conferir que nome e tipo vieram preenchidos.
2. Com zero técnicas cadastradas, abrir "Treino de hoje" → ver o quadro novo explicando onde cadastrar (em vez da frase seca de antes).
3. Marcar 2 técnicas → ver a pílula "2 marcadas" ao lado do título.
4. Academia → abrir um treino com histórico → conferir "Último treino: ..." no cabeçalho e os ícones de barbell nos aparelhos do plano.
5. Começar o treino → conferir cronômetro grande centralizado, contador "X/Y com série", e que adicionar um aparelho novo mostra a tag "extra de hoje"; registrar uma série nele e ver o ícone virar check verde.

**Arquivos alterados:** `src/lib/jiujitsu.ts`, `src/components/jiujitsu/folha-tecnica.tsx`, `src/components/jiujitsu/folha-sessao.tsx`, `src/components/academia/painel-execucao.tsx`, `src/components/academia/tela-academia.tsx`.

## Ajustes 2026-12-19 (madrugada 9) — tela própria de histórico com gráfico de evolução por exercício

**O pedido:** "o histórico de treino da academia tem que ter uma tela própria pois quero gráfico de evolução por exercício" — até aqui, o histórico de execuções vivia dentro de cada treino, sem jeito nenhum de ver a evolução de carga de um aparelho específico ao longo do tempo. Perguntei duas coisas antes de implementar: como chegar nessa tela (você escolheu virar uma 4ª aba fixa embaixo, "Histórico", independente de abrir um treino) e o que o gráfico deveria mostrar no eixo vertical (você escolheu carga máxima por dia).

**Raciocínio técnico:** o app não tem nenhuma biblioteca de gráficos instalada (tipo Victory ou Recharts) — mas já existe um gráfico radar desenhado à mão com `react-native-svg` em `src/components/jiujitsu/radar.tsx`. Então, em vez de trazer uma dependência nova pra um gráfico simples, segui o mesmo padrão: desenhei um gráfico de linha à mão, com os mesmos blocos (`Svg`, `Polyline`, `Circle`, `Text`), igual quem já desenha um gráfico de pizza não vai instalar uma lib só pra isso se já sabe desenhar círculos.

**O que mudou:**
1. `src/lib/academia.ts`: nova função `evolucaoPorAparelho(series, aparelhoId)` — agrupa as séries por data e pega a maior carga do dia, em ordem cronológica. Isso vira a base do gráfico.
2. `src/components/academia/grafico-evolucao.tsx` (novo): gráfico de linha desenhado com `react-native-svg`, com eixo, pontos tocáveis (mostra data + carga ao tocar, igual o radar já faz) e mensagem própria quando não há nenhuma série ainda.
3. Academia ganhou uma 4ª aba fixa embaixo, "Histórico": nela você escolhe o aparelho (mesmo seletor usado em "Adicionar exercício" durante a execução) e vê o gráfico de evolução, mais uma lista de todos os registros daquele aparelho (data, carga, reps, série), mais recente primeiro.

**Como validar:**
1. Academia → aba "Histórico" (ícone de seta subindo) → tocar no seletor de aparelho → escolher um que você já tenha registrado série.
2. Conferir que o gráfico mostra um ponto por dia treinado, com a carga máxima daquele dia, crescendo/descendo conforme o esperado.
3. Tocar num ponto do gráfico → ver a legenda com data + carga aparecer embaixo.
4. Rolar pra baixo → conferir a lista "Registros" com todas as séries daquele aparelho, mais recente primeiro.
5. Trocar pra um aparelho sem nenhuma série → ver a mensagem "Nenhuma série registrada ainda nesse aparelho." em vez de um gráfico vazio ou quebrado.

**Arquivos novos:** `src/components/academia/grafico-evolucao.tsx`.
**Arquivos alterados:** `src/lib/academia.ts`, `src/lib/academia.test.ts`, `src/components/academia/tela-academia.tsx`.

## Ajustes 2026-12-19 (madrugada 10) — registro de série virou acordeão com steppers (sem modal)

**O pedido:** reformular a tela de treino em execução pra ser mais prático registrar. Fiz 6 mockups em HTML diferentes (`mockup/academia-execucao*.html`) e você escolheu o primeiro: cada exercício expande dentro da própria lista (acordeão), com botões −/+ pra peso e repetições, já vindo preenchido com a última série. Os outros 5 mockups foram apagados, só o escolhido ficou.

**O que mudou de verdade na tela de execução (`PainelExecucao`):**
1. Cada aparelho agora é uma "linha" que expande ao tocar — não abre mais nenhuma tela separada (`FolhaSerie`) pra registrar série. Como ela não é mais usada em lugar nenhum, apaguei o arquivo (`src/components/academia/folha-serie.tsx`) — código morto não fica no projeto.
2. Dentro do exercício expandido: "Última vez" de referência, lista das séries já feitas hoje (com lixeira pra apagar cada uma), e dois blocos de −/+ (peso em passos de 2,5kg, repetição em passos de 1) que já começam com o valor da última série feita (hoje, ou historicamente se é a primeira série do dia) — assim a maioria das vezes você só toca "Registrar série" sem digitar nada.
3. Adicionei uma barra de progresso visual (além do "X/Y com série" que já existia) no cartão do cronômetro.

**Por que isso é mais rápido:** antes, cada série = abrir modal → preencher 3 campos de texto → salvar → fechar. Agora, cada série depois da primeira = tocar "Registrar série" direto, porque os valores já estão certos (o peso raramente muda série a série). É o mesmo princípio de apps de treino como Strong/Hevy: menos telas, mais toques diretos.

**Como validar:**
1. Academia → abrir um treino → "Começar treino".
2. Tocar num exercício → ele expande, mostrando "Última vez" (se houver) e os steppers de peso/reps.
3. Tocar "Registrar série 1" → confirmar que vira uma linha na lista de séries de hoje, e que o botão agora diz "Registrar série 2".
4. Ajustar o peso com −/+ e registrar de novo → conferir que o valor novo aparece certo na lista.
5. Tocar a lixeira de uma série → confirmar que ela some da lista e a numeração das próximas séries se ajusta.
6. Finalizar o treino normalmente, como antes.

**Arquivos novos:** nenhum.
**Arquivos removidos:** `src/components/academia/folha-serie.tsx` (não usado mais em nenhum lugar).
**Arquivos alterados:** `src/components/academia/painel-execucao.tsx` (reescrito).
**Mockups:** mantido só `mockup/academia-execucao.html` (os outros 5 foram descartados).

## Ajustes 2026-12-19 (madrugada 11) — lembrete de treino esquecido em andamento

**O pedido:** "o app tem que me lembrar de finalizar o treino" — se você começa um treino e esquece de apertar "Finalizar", ele fica pendurado pra sempre (sem duração salva, "em andamento" travado na tela).

**Raciocínio:** o app já tem um sistema de lembretes/notificações locais pronto (usado hoje pra avisar despesa vencendo, pneu pra calibrar, produto do mercado acabando e dividendo de FII caindo) — é só um "calendário de avisos" que recalcula sempre que os dados mudam. Em vez de inventar um sistema novo, só ensinei esse calendário a também avisar sobre treino: pensa nele como um despertador que você reprograma automaticamente toda vez que algo relevante muda nos seus dados; eu só adicionei mais um tipo de evento que ele sabe colocar no despertador.

**O que mudou:**
1. `src/lib/lembretes.ts`: pra toda `ExecucaoTreino` sem `fim` (ou seja, ainda em andamento), agenda um aviso pra **2 horas depois do início** dela, com o título "Ainda treinando?" e um toque nele leva direto pra tela Academia.
2. `src/lib/notificacoes.ts`: o recálculo automático dos lembretes agora também é disparado quando `execucoesTreino` muda (começar ou finalizar um treino), e tocar o aviso agora sabe abrir `/academia`.
3. Esse lembrete usa a mesma chave geral "Lembretes ativos" que já existe em Configurações (hoje reaproveitada por todos os tipos de aviso) — se você desligar lembretes, esse também para.
4. Se você finalizar o treino antes das 2 horas, o próprio recálculo automático cancela o aviso (porque a execução deixa de estar "sem fim"). Se você começar um treino novo, um aviso novo entra na lista.

**Como validar:**
1. Em Configurações, conferir que "Lembretes ativos" está ligado (e que o app já tem permissão de notificação).
2. Academia → começar um treino → esperar a notificação chegar 2h depois (ou, pra testar mais rápido, ajustar `HORAS_LEMBRETE_TREINO` temporariamente pra um valor bem menor e depois devolver).
3. Tocar na notificação → confirmar que abre a tela Academia.
4. Finalizar o treino antes do horário do aviso → confirmar (no código/teste) que ele some da lista de agendados.

**Arquivos alterados:** `src/lib/lembretes.ts`, `src/lib/lembretes.test.ts`, `src/lib/notificacoes.ts`.

## Ajustes 2026-12-19 (madrugada 12) — tela de treino fechado com estatísticas (mockup 1, sem emoji)

**O pedido:** entre os 5 mockups de melhoria pra tela de "treino fechado" (planejado, sem execução ativa), você escolheu o 1 (estatísticas no topo), mas sem usar emoji — o app já usa ícones de verdade (biblioteca Ionicons) em tudo, então troquei os emojis do mockup (🏋️ etc.) por esses ícones.

**O que mudou em `tela-academia.tsx`, aba Treinos → treino aberto (sem execução ativa):**
1. Nome do treino virou um título maior, fora de cartão, com o lápis de editar ao lado — mais limpo que antes.
2. Nova fileira de 3 estatísticas: **Execuções** (quantas vezes esse treino foi finalizado), **Duração média** (média da duração das execuções já finalizadas) e **Último treino** ("Hoje"/"Ontem"/a data, usando a nova função `rotuloUltimoTreino`).
3. Cada exercício do plano agora mostra, junto do grupo muscular, a **última carga feita** nesse aparelho (`ultimaSerie`), ex: "Peitoral · última vez 42.5kg × 8" — assim você já sabe o que esperar antes de apertar "Começar".
4. O histórico de execuções ganhou uma barrinha de duração relativa ao lado de cada data (a mais longa fica 100% da barra), pra bater o olho e ver qual treino durou mais sem precisar ler os números.

**Como validar:**
1. Academia → Treinos → abrir um treino sem execução ativa.
2. Conferir as 3 estatísticas no topo (se nunca finalizou esse treino, "Duração média" e "Último treino" mostram "—").
3. Conferir que cada exercício do plano mostra "última vez" quando já existe série registrada nele.
4. Rolar até "Histórico de execuções" e ver a barra de duração ao lado de cada execução passada.

**Arquivos alterados:** `src/lib/academia.ts` (nova `rotuloUltimoTreino`), `src/lib/academia.test.ts`, `src/components/academia/tela-academia.tsx`.

- [ ] Pendente: rodar `vitest` e `npx tsc --noEmit` (só depois que você confirmar que terminei tudo) e testar esse fluxo no app de verdade.