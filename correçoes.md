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
quero que pode anotar meu treinos na academia e ver qual musculo foi impactado e ver a fadiga e a imaghem igual os apps udam para marcar a parte do corpo e ver como faz as execuções, quero que tenha os aparelhos que a academia bluefit costuma ter

- [x] Feito — ver seção "Academia" abaixo.

# Implementações

## Academia (treino de academia) — feito em 2026-12-19

**O que foi pedido:** anotar treinos, ver o músculo impactado e a fadiga numa imagem do corpo (igual apps de treino), com aparelhos da Bluefit e explicação de execução.

**O que foi feito:**
1. A tela "Jiu-jitsu" virou "Treino", com duas opções por cima: **Jiu** (o que já existia) e **Academia** (novo).
2. Dentro de Academia:
   - **Meus treinos**: você monta quantos treinos quiser (ex: "Treino A — Peito e tríceps"), escolhendo os aparelhos de um catálogo fixo.
   - Ao abrir um treino, toca num aparelho pra **registrar uma série** (carga, repetições, nº da série).
   - **Corpo com fadiga**: um boneco (biblioteca `react-native-body-highlighter`, a mesma usada em apps de treino de verdade) pinta cada grupo muscular de verde/amarelo/vermelho conforme a fadiga.
   - **Catálogo de aparelhos**: nome, grupo muscular e explicação de execução de cada aparelho comum de academia Bluefit.

**Raciocínio (analogia):** pensa na fadiga de um músculo como o nível de combustível de um tanque. Cada série que você registra naquele grupo "abastece" um pouco o tanque. Automaticamente, o tanque esvazia sozinho com o tempo — usei uma janela de **3 dias**: só conta o que foi treinado nesse período. Contei quantas séries caíram nessa janela e separei em 3 faixas: 1 a 6 séries = fadiga baixa, 7 a 12 = média, 13 ou mais = alta. Isso é um ponto de partida; ajustamos os números depois de você usar na prática.

Reaproveitei a estrutura que já existia no Jiu-jitsu (tela + lógica separada e testada + ações no "banco de dados" do app), só trocando o assunto, e usei a biblioteca pronta do boneco em vez de desenhar um corpo do zero.

**Como validar:**
1. Rodar o app (`npx expo start`) e abrir a aba "Mais" → "Treino".
2. Confirmar que aparecem as opções "Jiu" e "Academia" no topo, e que "Jiu" continua funcionando como antes.
3. Em "Academia": criar um treino, escolher 2-3 aparelhos, abrir o treino e registrar uma série num aparelho.
4. Confirmar que o boneco e a barra "Fadiga por grupo" mudam de cor pro grupo daquele aparelho.
5. Fechar e abrir o app de novo (ou exportar/importar backup em Configurações) pra confirmar que o treino e a série continuam salvos.

**Pendente de testar por mim (preciso da sua confirmação antes):** os testes automatizados (`vitest`) de `src/lib/academia.test.ts` e a checagem de tipos (`tsc`) ainda não foram rodados — combinamos que eu só rodo depois que você confirmar que todas as implementações terminaram.