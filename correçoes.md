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
pq vc exolheu essa estrutura de efiar abas em todas as telas? Veja qual a melhor arquitetura para apps