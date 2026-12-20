# Cartão de crédito

Cartão de crédito vinculado a uma conta, com fatura que acumula as compras e só debita a conta no vencimento — no padrão dos apps de gestão financeira (Mobills, Organizze etc.), não no padrão antigo do `web-legacy` (que descontava a conta na hora da compra, dobrando o efeito).

## Decisões de design

- **Fatura fecha e só debita no vencimento:** uma compra no cartão (`cartaoId` setado numa `Transacao`) não move o saldo da conta vinculada — só soma na fatura do ciclo. Quando o ciclo fecha e o vencimento chega, o app gera sozinho **uma transação normal de despesa** na conta vinculada (`contaId = cartao.contaId`), com `data = vencimento do ciclo`, `valor = soma das compras do ciclo` e `confirmada: false`. Ela aparece em "Próximas transações" como qualquer outra e pode ser efetivada antes do vencimento sem mudar a data — reaproveita o fluxo que já existia (`useEfetivar`/`editarTransacao`).
- **Compra no cartão nasce confirmada:** o gasto já é certo no momento da compra (mesmo a conta só sendo debitada depois), então toda compra no cartão (inclusive cada parcela de uma parcelada) é criada com `confirmada: true`. Só a transação de pagamento da fatura nasce `confirmada: false`.
- **Marcação da transação de pagamento:** novo campo `pagamentoFaturaCartaoId` em `Transacao` (distinto de `cartaoId`, que marca as compras) identifica a transação gerada como o pagamento da fatura de um cartão, para não duplicar a geração e para excluí-la da soma da fatura aberta. Ela usa a categoria `Transferência` (mesma das transferências entre contas) para não contar de novo como despesa do mês — a compra original já conta.
- **Sincronização automática, não botão manual:** ao abrir o app e a cada alteração de transação, `sincronizarPagamentosFaturas` garante uma despesa de fatura pendente por vencimento com compras (cria, atualiza o valor ou remove se esvaziou), sem esperar o vencimento chegar. Fatura já efetivada nunca é alterada.
- **Parcelamento:** reaproveita o `tipoRecorrencia: "parcelado"` já existente — cada parcela é uma `Transacao` com `cartaoId`, uma por mês, e cada uma entra na fatura do ciclo correspondente à sua própria data.
- **Lançamento:** no mesmo formulário de Transação (seletor "Cartão (opcional)", só em despesas). Selecionar um cartão trava o seletor de Conta no valor de `cartao.contaId` e esconde o toggle de "efetivada" (fica sempre confirmada).

## Onde fica

- Regras puras, com teste: `src/lib/fatura-cartao.ts` (ciclo, vencimento, soma da fatura, geração do pagamento).
- Saldo de conta ignora compra no cartão: `src/lib/saldos.ts`, `src/lib/extrato.ts` (filtro `!t.cartaoId`); store: `obterSaldoConta`, `obterSaldoAtual`, `obterSaldoAtualSemTicket`.
- Validação: `src/lib/validacao.ts` (`validarCartao`).
- Telas: `app/cartoes.tsx`, link em "Mais"; componentes em `src/components/cartoes/`.
- Formulário de transação: `src/components/transacoes/formulario.tsx` (seletor de cartão).
- Proteção: `app/contas.tsx` não deixa excluir conta com cartão vinculado.

## Limitação conhecida

Se você mudar a data de uma fatura pendente, a sincronização não a reconhece mais (ela casa por data de vencimento) e cria outra no vencimento correto.

## Só verificado em código/testes

Toda a regra de ciclo, vencimento e geração de pagamento tem teste unitário (`src/lib/fatura-cartao.test.ts`) e o app foi verificado com `npx tsc --noEmit`, `npm test` e `npx expo export --platform android`. Fluxo de UI (seletor de cartão travando a conta, toggle sumindo, tela Cartões, folha de ações) só testado lendo o código — falta verificar em aparelho/emulador.
