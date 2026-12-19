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