Diretrizes: 
- Seu comportamento deve sempre ser igual ao de um Programador Senior
- Antes de fazer qualquer alteração verifique qual é o padrão do projeto
- quando fizer uma alteração explique a linha de raciocinio que você teve para aplicar essa implementação.
- Leve em consideração que eu sou dev Jr. quando for explicar
- as explicações devem ser escritas nesse .md
- apos as correçoes edite esse documento com o que foi feito e como faz para validar
- sempre faça uma marcação nos itens que ja foram corrigidos nesse .md
- antes de sair implmentando logicas novas veja se ja existe uma logica que possa ser reaproveitada, mas tem que me pergunta antes de sair implementando
- mockups devem ser salvos em uma pasta chamada mockup e na liguagem html

quero adicionar cartão de credito que desconta de uma conta escolhida, funciona parecido com o contas, mas é focado cartão de credito, e quero no padrão que os app de gestão usam hoje em dia

## [corrigido 16/12/2026] Cartão de crédito vinculado a conta

**O que foi feito:** cartão de crédito agora tem conta vinculada. Uma compra no cartão aparece no extrato e já conta como confirmada/gasta (o dinheiro já está comprometido), mas **não desconta a conta na hora** — ela só acumula na fatura do ciclo. Quando o ciclo fecha e chega o dia de vencimento, o app gera sozinho uma transação de despesa na conta vinculada, no valor total da fatura, com data = vencimento e **ainda não confirmada** — ela aparece em "Próximas transações" e você pode efetivar antes do vencimento sem mudar a data, do mesmo jeito que já funcionava para qualquer transação. Parcelamento no cartão usa o parcelamento que já existia (cada parcela entra na fatura do mês dela).

**Raciocínio (por que ficou assim):** no app antigo (web, já abandonado) uma compra no cartão descontava a conta na hora E contava na fatura — dobrava o efeito no saldo, o que não é como cartão de crédito funciona de verdade. Para corrigir isso sem reescrever a forma como o app já calcula saldo de conta (`saldos.ts`/`extrato.ts`, que somam toda transação confirmada da conta), a solução foi: toda compra no cartão passou a ser ignorada nesse cálculo de saldo (ela só existe para alimentar a fatura), e quem efetivamente debita a conta é uma transação separada e automática, igual a qualquer outra transação futura do sistema — isso evitou criar uma lógica de saldo paralela só para cartão.

**Onde ficou:** `src/lib/fatura-cartao.ts` (regra pura, com teste: calcula o ciclo de fechamento, o vencimento e gera o pagamento), tela `app/cartoes.tsx` (cadastro de cartão, igual à tela de Contas), seletor de cartão dentro do formulário de transação (Mais > nova transação). Detalhes completos em `implementado/cartao-credito.md`.

**Como validar:** `npm test` (todos os testes de `saldos`, `extrato` e `fatura-cartao` cobrem o comportamento) e `npx tsc --noEmit`. Na prática: cadastre um cartão vinculado a uma conta em Mais > Cartões, lance uma despesa escolhendo esse cartão — repare que o saldo da conta não muda, só a "fatura aberta" do cartão sobe. Depois de passar a data de fechamento+vencimento (ou simulando no código), confira que aparece uma transação de pagamento na conta, ainda não confirmada.