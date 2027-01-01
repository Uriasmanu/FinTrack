# FinTrack — Requisitos Funcionais

## Visão geral

O FinTrack é um aplicativo pessoal (uso individual, sem múltiplos usuários nem servidor — os dados ficam só no aparelho) de controle financeiro, com três grupos de funcionalidades:

1. **Financeiro**: painel inicial, transações, contas, cartões, categorias, mercado (lista de compras, compras e preços), investimentos em FII e o carro (combustível e calibragem) — tudo isso entra ou pode entrar no saldo e no extrato. Metas existem na camada de dados e no backup, mas hoje não têm tela (ver seção 5).
2. **Treino físico**: Jiu-jitsu (técnicas, confiança, sessões) e Academia (treinos, séries, execuções, fadiga muscular) — não afetam o saldo.
3. **Suporte**: configurações, lembretes/notificações e backup (exportação/importação) dos dados.

Este documento descreve o comportamento esperado de cada módulo do ponto de vista do usuário, com base no código atual. Não cobre stack técnica nem arquitetura.

---

## 1. Transações e Extrato

- O sistema deve permitir cadastrar uma transação com descrição, valor, data, tipo (receita ou despesa), categoria, conta, e opcionalmente subtipo, cartão vinculado, litros/km/preço por litro (quando a categoria for Combustível) e observações decorrentes de outros módulos (compra de mercado, FII, fatura de cartão, transferência).
- O sistema deve impedir salvar uma transação sem descrição, sem valor maior que R$ 0,01, sem data, sem categoria ou sem conta.
- As categorias padrão Investimentos e Depósito valem para receita e despesa (aporte e resgate, depósito e saque); o app ajusta sozinho a categoria Investimentos de quem já a tinha só como receita, e cria Depósito se não existir.
- Uma transação pode ser do tipo de recorrência: única, recorrente (mensal, fixa), recorrente personalizada (intervalo de dias definido pelo usuário) ou parcelada (número fixo de parcelas).
  - Recorrente: o sistema deve gerar automaticamente 12 meses de ocorrências futuras a partir da data inicial, sempre mantendo essa janela de 12 meses à frente de hoje conforme o tempo passa (preenchimento incremental, sem duplicar).
  - Parcelada: o sistema deve gerar uma transação por parcela, com a descrição sem sufixo de parcela (o "N/Total" aparece como selo no Extrato), ligadas pelo mesmo `grupoParcelaId`; deve ser possível recalcular o número total de parcelas de um grupo já existente, refazendo as parcelas a partir da primeira.
  - No formulário, ao escolher Parcelada, o valor digitado é o da parcela e o sistema deve mostrar o total calculado ("Nx de R$ A = R$ B"), atualizando enquanto o usuário digita.
  - Recorrente personalizada: o sistema deve gerar ocorrências a cada N dias (mínimo 1) por um horizonte de meses fixo, a partir da data inicial.
  - O sistema deve permitir excluir só as parcelas futuras de um grupo (a partir de uma data limite), preservando as passadas.
- Uma transação tem o estado Confirmada (já aconteceu, entra no saldo) ou Próxima/Pendente (ainda não aconteceu).
- O sistema deve permitir "Efetivar" uma transação pendente (pelo Extrato ou pelo painel inicial): abre uma confirmação que pergunta valor e data (sugerindo hoje) e altera só aquela ocorrência. Para despesas de Combustível, a mesma confirmação pergunta também litros, preço por litro, km rodados e a marca "Não foi perto da reserva"; litros, preço e km, se preenchidos, devem ser maiores que zero.
- Ao excluir uma transação, o sistema deve: pedir confirmação simples quando ela é avulsa; perguntar "Só esta" ou "Todas as seguintes" quando ela pertence a um grupo de parcelas/recorrência; e perguntar "Só a despesa" ou "Despesa e compra" quando ela veio de uma compra de mercado.
- Uma Transferência entre duas contas do usuário deve gerar duas transações ligadas pelo mesmo `transferenciaId` (uma despesa na conta de origem, uma receita na de destino), de categoria especial que não entra nos totais de receita/despesa nem no extrato financeiro comum; valor, data e confirmação de uma perna devem se propagar automaticamente para a outra ao editar.
- Excluir uma ponta de transferência (pelo Extrato) deve pedir confirmação e excluir também a outra ponta.
- Transferência exige conta de origem diferente da conta de destino e valor maior que R$ 0,01.
- O sistema deve calcular, para cada conta corrente, o saldo atual (saldo inicial + transações confirmadas, exceto compras no cartão, que só afetam o saldo no pagamento da fatura) e o saldo previsto no fim do mês (saldo confirmado antes do mês + todas as transações do mês, confirmadas ou não).
- O Extrato deve mostrar um mês por vez (com seletor de mês) e permitir filtrar por busca textual na descrição, tipo, categoria, conta e intervalo de datas, com botão para limpar os filtros; filtros que apontem para conta ou categoria que não existe mais voltam para "todas".
- O Extrato deve oferecer duas vistas: "Por dia" (lançamentos agrupados por dia, do mais antigo ao mais recente, com o saldo líquido do dia, o rótulo "Hoje", a sinalização "Pendente" em cada lançamento não efetivado e os lançamentos já efetivados esmaecidos) e "Por categoria" (grupos ordenados pelo maior movimento, com o total com sinal de cada categoria e seus lançamentos do mais antigo ao mais recente, também esmaecidos quando efetivados).
- O Extrato deve calcular o saldo acumulado (total e só confirmado) a cada lançamento e exibir ao final o "Saldo final (projetado)" e, quando diferente, o "Efetivado". Só entram no saldo contas correntes e lançamentos que não sejam compra no cartão; o saldo inicial de uma conta criada depois do início do período não é somado.
- Sem nenhuma conta cadastrada, o sistema não deve permitir lançar transação: deve avisar e levar o usuário à tela de Contas.
- No formulário de transação, a repetição é escolhida por um interruptor "Repetir esta transação" (desligado = transação única); ligado, o usuário escolhe entre "Todo mês", "Parcelada" e "A cada N dias" e vê um resumo em frase (dia do mês, quantidade de repetições e data final, ou o intervalo em dias) que se atualiza enquanto digita.
- No formulário de transação, o seletor "Conta" lista as contas e, em despesas, também os cartões de crédito; escolher um cartão registra a compra no cartão (ligada à conta que a fatura debita) e escolher uma conta registra a transação direto nela. Em receitas só aparecem contas.
- No formulário de transação, a categoria é escolhida num campo que abre uma tela cheia com busca (ignorando acento e maiúscula) e lista vertical com ícone e nome completo, mostrando só as categorias do tipo escolhido (despesa ou receita) e marcando a atual.
- O sistema deve oferecer sugestão automática de descrição ao digitar uma nova transação, baseada em lançamentos anteriores.

## 2. Contas

- O sistema deve permitir cadastrar, editar e excluir contas com nome do banco, saldo inicial e tipo (corrente, poupança, investimento ou ticket).
- Só contas do tipo corrente entram no cálculo de saldo movimentável pelo Extrato e pelo painel inicial; poupança e investimento entram no cálculo das metas predefinidas "Viver de Renda" e "Reserva de Emergência" (ver seção 5).
- O sistema deve exigir banco preenchido; saldo inicial, se preenchido, deve ser um número válido (vazio vale zero).
- Uma conta pode ter uma "Meta de saldo" opcional (valor maior que zero, ou em branco): o card da conta mostra uma barra de progresso do saldo atual em relação a essa meta (saldo negativo conta como zero, limitado a 100%); sem meta, o card convida a editá-la.
- O card de cada conta deve mostrar o saldo atual (confirmado até hoje) e o saldo previsto do mês selecionado.

## 3. Cartões de crédito

- O sistema deve permitir cadastrar, editar e excluir cartões com nome, bandeira, limite, dia de fechamento, dia de vencimento e conta debitada no vencimento.
- O sistema deve exigir nome e conta debitada; o limite, se preenchido, deve ser um número válido não negativo.
- Dia de fechamento e dia de vencimento devem ser inteiros entre 1 e 31 (ajustados automaticamente para o último dia do mês quando o mês não tiver esse dia).
- Uma compra no cartão não deve afetar o saldo da conta imediatamente; o sistema deve calcular o ciclo de fatura (do dia seguinte ao fechamento anterior até o fechamento atual) e gerar automaticamente, assim que existir compra no ciclo (sem esperar o vencimento), uma transação de despesa única na conta vinculada, com o valor total das compras daquele ciclo (toda compra no cartão, inclusive cada parcela e ocorrência futura, nasce efetivada no cartão: não tem estado Pendente, aparece esmaecida no Extrato e entra na fatura do ciclo da sua data). A despesa "Fatura" nasce pendente, datada no vencimento, e tem o valor atualizado sozinha enquanto estiver pendente (nova compra, edição ou exclusão); depois de efetivada não é mais alterada, e some se o ciclo ficar sem compras; para pagar, abra-a no Extrato ou no painel inicial e use Efetivar. A sincronização roda ao abrir o app e a cada alteração de transação, para todos os ciclos que tenham compras, e não gera nada se o total do ciclo for zero.
- A tela de Cartões deve mostrar o limite disponível do cartão: limite cadastrado menos o total de todas as compras (inclusive parcelas futuras) cuja fatura ainda não foi efetivada. Contas repetidas "Todo mês" no cartão não consomem o limite, mas entram na fatura normalmente (as "A cada N dias" consomem). Ao efetivar a fatura, o valor correspondente volta ao limite; limite negativo aparece em vermelho. Também mostra a fatura aberta do ciclo atual, identificada pelo mês de vencimento (ex.: "Fatura de Fevereiro/2027 (aberta)"), com as datas do ciclo e o vencimento.
- O sistema deve mostrar o valor da fatura em aberto (ciclo corrente) a qualquer momento, somando as compras confirmadas já lançadas nesse ciclo.

## 4. Categorias

- O sistema deve permitir cadastrar, editar e excluir categorias com nome, cor e ícone, classificadas como válidas para receita, despesa ou ambas.
- Nome e cor são obrigatórios ao salvar uma categoria.
- O sistema não deve permitir excluir uma categoria usada por alguma transação (como categoria principal ou subtipo); categorias padrão do app têm tratamento especial de proteção contra exclusão.

## 5. Metas

- Situação atual: nenhuma tela do app expõe Metas. O modelo de dados, as ações da base de dados, o cálculo das metas predefinidas e o backup existem, mas o usuário não consegue criar, ver nem ajustar metas, o salário, a moeda ou os multiplicadores pela interface. O comportamento abaixo descreve o que a lógica implementa. A única "meta" visível hoje é a Meta de saldo opcional de cada conta (seção 2).
- O sistema deve permitir criar metas personalizadas (valor alvo, meses, parcela mensal, data início/fim, conta vinculada opcional) e ativar metas predefinidas (Viver de Renda, Reserva de Emergência, Guardar por Mês, Conta Fixa, Lazer).
- Para metas predefinidas, o valor alvo deve ser calculado automaticamente como o salário mensal médio do usuário multiplicado por um multiplicador configurável por tipo de meta (padrões: Viver de Renda ×200, Reserva de Emergência ×6, Guardar por Mês ×0,1, Conta Fixa ×0,6, Lazer ×0,3).
- O salário mensal deve ser calculado como a média mensal das receitas das categorias-base configuradas (por padrão, todas as categorias de receita exceto "Guardar"), usando todos os meses com pelo menos uma receita lançada; sem nenhuma receita lançada, o salário é zero e a meta não é calculada.
- O valor atual de cada meta predefinida deve ser calculado de forma própria por tipo: Viver de Renda e Reserva de Emergência usam o saldo total das contas de poupança; Guardar por Mês usa o total lançado na categoria "Guardar" no mês corrente; Conta Fixa usa o total de despesas recorrentes/parceladas no mês corrente; Lazer usa o total de despesas recorrentes/parceladas da categoria Lazer no mês corrente.
- Uma meta personalizada com conta vinculada deve ter seu valor atual recalculado automaticamente pelo saldo dessa conta; sem conta vinculada, o valor atual é digitado manualmente.
- Uma meta deve ter status: em andamento, concluída ou cancelada.

## 6. Mercado

### 6.1 Catálogo de produtos
- O sistema deve identificar um Produto pela combinação normalizada de nome + marca (sem diferenciar maiúsculas, acentos ou espaços); duas linhas com o mesmo nome e marca sempre resolvem para o mesmo Produto.
- O sistema deve criar produtos automaticamente a partir dos itens de uma Compra de Mercado registrada, e também permitir cadastrar um Produto manualmente (sem nenhuma compra ainda) marcado como "Repõe Regularmente".
- Um Produto marcado como "Repõe Regularmente" deve entrar como candidato toda vez que o usuário monta uma nova Rodada de Compra, independente de já ter marca, embalagem ou preço definidos.
- O sistema não oferece mesclar produtos; um produto duplicado se corrige renomeando (ou excluindo, se não tiver compra).
- O sistema não deve permitir excluir do catálogo um produto que já aparece em alguma compra registrada; produtos sem nenhuma compra e sem a marca "Repõe Regularmente" devem ser removidos automaticamente do catálogo quando deixarem de ser referenciados.
- O sistema deve impedir renomear/recadastrar um produto para um nome+marca que já exista em outro produto (duplicado).
- A tela de Produtos deve listar um item por nome de produto, independente da marca (as marcas do mesmo nome ficam dentro do mesmo item), mostrando nome, categoria, "N marcas" ou a marca única, número de compras, a última compra (marca, quantidade comprada), o preço por unidade base (kg, L ou un) e o selo de variação; item sem compra mostra "Sem compra ainda".
- A tela de Produtos deve ter um campo "Buscar produto" que filtra os itens pelo nome (ignorando acento e maiúscula, com os que começam pelo texto primeiro) e mostra "Nenhum produto encontrado." quando nada combina.
- Ao tocar num item da tela de Produtos, o sistema deve abrir o detalhe do item, com: resumo (nome, categoria, número de marcas, último preço por unidade base, selo de variação e preço anterior, comparando sempre com a compra anterior do item mesmo que de outra marca), o cartão "Mais barata" quando há duas ou mais marcas comparáveis, o interruptor "Repõe regularmente", a linha do tempo única das compras (data, marca, origem, quantidade, valor pago, preço por unidade base e variação) e os botões Editar e Excluir fixos no rodapé da tela, fora da rolagem (Excluir só para item sem compra).
- No detalhe do item, ligar "Repõe regularmente" marca apenas a marca da última compra (para a Lista de Compras ter uma entrada só por item); desligar tira a marcação de todas as marcas. Editar altera nome e categoria de todas as marcas do item; renomear para um nome que colidiria com outro produto de mesmo nome e marca é bloqueado.
- O sistema deve oferecer busca de produtos por nome (prefixo tem prioridade) e sugestão de produtos com nome parecido (substring de pelo menos 3 caracteres) ao detectar um possível produto novo.

### 6.1.1 Lista de Compras (Rodada de Compra)
- O sistema deve oferecer uma Lista de Compras com duas fases, alternadas por um seletor no topo: Planejar e No mercado. A lista da compra começa vazia: só os itens escolhidos aparecem nela, agrupados por categoria (Sem categoria por último). Os produtos com "Repõe regularmente" que ainda não foram escolhidos ficam em cartões de destaque no topo, com o botão Adicionar, e saem do destaque ao entrarem na compra.
- Na fase Planejar, o sistema deve mostrar a estimativa da compra (soma dos subtotais dos itens escolhidos, que usam o último preço comprado), o número de itens e quantos estão sem histórico (ficam fora da soma); um cartão de destaque "Sugeridos agora" com os produtos cujo estoque estimado pede reposição, dizendo em quantos dias devem acabar; um cartão de destaque igual, "Repõe regularmente", com os demais produtos de reposição recorrente e seu último preço por unidade base e selo de variação, ambos com o botão Adicionar. Item escolhido fica destacado e mostra o subtotal e um seletor de quantidade (mínimo 1).
- Na fase No mercado, o sistema deve mostrar o progresso (itens no carrinho de total e o valor anotado contra a estimativa), os itens que faltam pegar agrupados por categoria, cada um com um campo de preço rápido (grava o preço da linha da compra), e os itens já pegos, riscados, na seção "No carrinho". Tocar num item alterna entre falta pegar e no carrinho (campo "pego" da linha do rascunho).
- Na fase Planejar, tocar num produto ainda não escolhido inclui-o na compra; tocar num item escolhido tira-o, sem alterar o catálogo nem a marca "Repõe Regularmente". Um produto não pode entrar duas vezes na mesma rodada.
- Ao incluir um produto, a linha da compra deve vir preenchida com o último item comprado (embalagem, quantidade e preço); se ainda não houver compra, usa a quantidade costumeira do produto, quando definida, e deixa o preço em branco.
- Produtos cujo estoque estimado pede reposição devem aparecer com a etiqueta "acabando" e na seção "Sugeridos agora".
- Segurar o dedo num produto deve abrir as ações: editar produto (nome, marca, departamento), definir a quantidade costumeira (valor e unidade) e "Tirar da lista" (remove a marca "Repõe Regularmente").
- O botão fixo no rodapé ("Ir para a compra (N)" no Planejar e "Fechar compra em casa" no mercado) só fica habilitado com itens na compra e leva ao formulário de Compra de Mercado com as linhas já montadas.
- Ao adicionar à lista (botão +), o sistema deve mostrar os itens do catálogo (um por nome, com as marcas dentro) em uma lista de marcar com um card por item, agrupados por categoria, com o nome, a marca (ou o número de marcas) e o último preço por unidade base; conforme o usuário digita, ficam só os que contêm o texto. Tocar marca ou desmarca sem fechar a tela, e "Adicionar N itens" coloca todos os marcados na lista da compra (com embalagem, quantidade e preço da última compra), sem marcar "Repõe Regularmente" e sem criar produto duplicado; itens já na compra aparecem como "Já na compra" e não podem ser marcados. A tela não permite escolher quantidade. Cancelar descarta as marcações. Se nenhum serve, o usuário pode criar um item novo (nome, marca opcional e categoria), que entra na lista da compra junto com os itens marcados e só passa a existir no catálogo quando a compra é salva. A categoria já vem sugerida pelos produtos de nome igual ou parecido (um contendo o outro, com pelo menos 3 letras), podendo ser trocada. Itens adicionados manualmente não entram no destaque "Repõe regularmente"; esse destaque só contém produtos marcados no detalhe do produto.
- A rodada em andamento (rascunho da compra) deve ser guardada no aparelho enquanto o usuário monta a compra, para não se perder ao sair da tela; linhas em branco são descartadas ao incluir produtos e ao converter o rascunho em compra.

### 6.2 Compra de Mercado
- O sistema deve permitir registrar uma Compra de Mercado com data, origem (iFood, presencial ou outra), uma ou mais linhas de item, taxas (ex.: entrega) e descontos (ex.: cupom), e observações opcionais.
- Cada item (linha) deve ter: produto (nome + marca opcional), departamento opcional, embalagem (valor numérico + unidade un/kg/g/L/ml), quantidade, preço pago pela embalagem e, opcionalmente, a sobra (quanto ainda havia em casa antes dessa compra).
- Um item "Vendido por Peso" (ex.: açougue) deve ter a embalagem igual ao peso pesado, quantidade sempre 1, e o preço deduzido automaticamente a partir de dois quaisquer entre peso, preço por kg e total pago.
- A tela de Compra deve ser uma tela só: data, origem, um card fechado por item (nome e marca, embalagem, subtotal, preço por unidade base e variação, ou o aviso "sem preço"), botão Adicionar item, taxas e descontos, observações, a Despesa gerada resumida numa linha (conta ou cartão, categoria e situação, com Alterar para editar; ao editar, conta e cartão são um único seletor, como na tela de transação) e o total com o botão Salvar fixos no rodapé.
- Ao tocar num card de item (ou em Adicionar item), o sistema deve abrir a tela cheia do item, com produto, marca, categoria, o seletor "Por embalagem" / "Por quilo", e os campos de cada modo (por embalagem: tamanho, unidade, quantidade e preço por embalagem; por quilo: peso, preço por quilo e total, calculando o que faltar), o preço por unidade base com a variação, e os botões Concluir item e Remover item. Concluir um item totalmente em branco o descarta.
- O sistema deve calcular o total da compra como soma dos subtotais dos itens, mais taxas, menos descontos.
- O sistema deve calcular, por item com embalagem definida, o Preço por Unidade Base (preço por kg, por L ou por unidade), convertendo g→kg e ml→L, para permitir comparação entre embalagens diferentes do mesmo produto; itens sem embalagem ficam fora dessa comparação.
- Ao registrar uma Compra de Mercado, o sistema deve gerar automaticamente uma Despesa vinculada a ela (categoria e conta escolhidas pelo usuário, com conta padrão sugerida sendo a última usada), com o valor igual ao total da compra; editar a compra deve atualizar valor e data dessa despesa automaticamente, sem alterar a categoria/conta já escolhidas.
- O sistema deve permitir excluir só a despesa (mantendo a compra) ou excluir compra e despesa juntas; excluir a compra deve remover produtos do catálogo que ficarem sem nenhuma compra e sem "Repõe Regularmente".
- Se a data da despesa vinculada for editada diretamente no módulo de Transações, a data da Compra de Mercado correspondente deve se alinhar automaticamente.
- O sistema deve oferecer importação de uma compra a partir de um JSON (tipicamente gerado por IA a partir de foto/print de nota fiscal), com instruções prontas para a IA que listam os produtos já cadastrados e as regras de formato; ao importar, o sistema deve: validar formato e campos obrigatórios, avisar sobre itens sem marca, avisar sobre possíveis produtos novos (sugerindo parecidos já cadastrados), comparar o total calculado com o total informado na nota (tolerância de R$ 0,01) e avisar quando a soma não bater, e detectar uma possível compra duplicada (mesma origem, mesma data, mesmo total calculado, tolerância de R$ 0,005).

### 6.3 Consulta de Preço
- O sistema deve mostrar, por nome de produto, o histórico de preço por unidade base pago em cada marca, destacando o último preço, a variação percentual em relação à compra anterior da mesma origem e dimensão (considerado estável se a variação for menor que 1%), e qual marca está mais barata entre as comparáveis (mesma dimensão e origem do ponto mais recente, com pelo menos duas marcas).
- A consulta de preço por nome (tela de comparação de marcas) continua existindo no código, mas deixou de ser acessada pela tela principal; hoje a comparação entre marcas fica no detalhe do produto.
- A tela principal de Mercado deve dar acesso à Lista de Compras, à Nova compra, ao histórico de Compras, ao catálogo de Produtos e à Importação, e mostrar apenas o resumo do mês (gasto, número de compras e produto mais comprado) e os gráficos de gasto por dia e por categoria, com seletor de mês. Não lista produtos nem tem busca; sem nenhuma compra registrada, mostra uma mensagem pedindo a primeira compra.

### 6.3.1 Resumo do mês
- O sistema deve mostrar, para o mês escolhido: gasto no mês (soma dos totais das compras, com taxas e descontos), número de compras e o "Mais comprado", que é o produto presente no maior número de compras do mês (não o de maior quantidade).
- O sistema deve mostrar o gasto por dia do mês (dias sem compra valem zero) e o gasto por departamento, calculado só sobre os itens (taxas e descontos ficam de fora), com valor e percentual, do maior para o menor; itens de produtos sem departamento entram num grupo "sem departamento".
- Os gráficos só aparecem quando já existe ao menos uma compra registrada.

### 6.4 Estoque / duração do produto
- O sistema deve estimar, a partir de compras sucessivas de um mesmo produto (quantidade comprada e sobra informada), o consumo médio por dia e a duração esperada da quantidade comprada.
- O sistema deve estimar o estoque atual de um produto projetando o consumo diário médio desde a última compra até hoje.
- O sistema deve sinalizar a necessidade de reposição quando o estoque restante estimado cair a 10% ou menos da duração média do ciclo, e calcular a data prevista em que isso deve acontecer.
- O sistema deve sugerir a quantidade a comprar no próximo ciclo como o consumo do último ciclo menos a sobra informada atualmente (nunca negativa).

## 7. Investimentos (Fundos Imobiliários — FII)

- O sistema deve permitir cadastrar um Ativo FII com ticker, segmento (Tijolo, Papel, Híbrido ou Fundo de Fundos), dia do mês em que o dividendo cai, conta que recebe o dividendo, observações, e campos editáveis manualmente de preço atual da cota e dividendo esperado por cota (ambos substituindo, quando preenchidos, o cálculo automático a partir do histórico). A conta vem preenchida com a da compra mais recente ou, sem compras, com a conta padrão; ao trocá-la, as receitas de dividendo pendentes mudam junto e as efetivadas permanecem. Ela faz parte do backup.
- O sistema deve permitir registrar compras de cotas (data, quantidade, preço por cota — podendo ficar sem preço quando o usuário não lembra o valor pago de uma cota antiga). Não há registro manual de dividendo: o histórico vem da brapi.dev.
- Ao registrar uma compra de cotas com preço conhecido, o sistema deve gerar automaticamente uma Despesa vinculada (categoria Investimentos); compra sem preço conhecido fica só registrada, sem despesa.
- A lista "Seus ativos" deve mostrar, em cada ativo, o ticker com o tipo do fundo (Tijolo, Papel etc.), a posição total, a quantidade de cotas e o preço por cota (atual ou, na falta, o preço médio de compra). Quando a última sincronização com a brapi.dev trouxe o mínimo e o máximo de 12 meses, mostra também uma barra com a posição do preço atual entre eles e os dois valores; sem essa faixa, a barra não aparece. A faixa faz parte do backup.
- O sistema deve permitir editar uma compra de cotas já registrada (data, quantidade, preço, conta e efetivação): a despesa vinculada é recalculada na mesma transação, sem duplicar; se o preço passar a ser desconhecido, a despesa vinculada é removida. Os dividendos já registrados não são recalculados.
- Ao abrir o app, para cada ativo com cotas cujo dia do dividendo já chegou, o sistema deve criar uma Receita pendente (uma única vez por ativo e mês, sem recriar se for apagada), na categoria Investimentos e na conta do ativo. Usa data e valor do dividendo do histórico; sem ele, o dia do dividendo e o dividendo esperado, corrigidos quando o real aparecer e a receita ainda estiver pendente. Não efetiva sozinho (ao efetivar, o sistema pede o valor e a data do recebimento), não roda com o app fechado e não cria meses antigos (só o atual e os últimos 7 dias).
- Excluir uma compra ou dividendo deve excluir também a transação financeira vinculada a ele; excluir o ativo inteiro deve excluir todas as transações ligadas a todas as suas compras e dividendos.
- O sistema deve calcular: quantidade total de cotas (soma das compras), preço médio de compra (média ponderada só das compras com preço conhecido), valor da posição (quantidade × preço atual, usando o preço editado manualmente ou o preço médio de compra), dividendo mensal e anual atual (baseado no último dividendo recebido), Dividend Yield mensal e anual, e a variação do último dividendo e do último preço de compra em relação ao anterior (estável se a variação for menor que 1%).
- O sistema deve calcular o Dividend Yield médio ponderado da carteira inteira pelo valor de cada posição, ignorando ativos sem valor de posição conhecido.
- O sistema deve exigir ticker e dia do dividendo (inteiro de 1 a 31, limitado ao último dia do mês quando necessário) ao cadastrar um ativo; o preço atual da cota, se preenchido, deve ser válido. A compra exige data e quantidade maior que zero, e preço maior que zero e conta apenas quando o preço é informado.
- A tela de Investimentos deve mostrar, para os ativos ativos: o dividendo esperado do mês (soma, por ativo, do dividendo esperado por cota vezes as cotas, usando o valor editado ou o último dividendo), o ativo de maior dividendo esperado, o DY médio da carteira e a posição conhecida; deve permitir filtrar a lista por segmento quando houver mais de um segmento presente.
- A visão de um ativo deve mostrar cota atual, quantidade de cotas, posição, DY anual, dividendo esperado, o gráfico mensal de preço e dividendo, as ações Comprar, Editar e Excluir, os campos editáveis de preço atual e dividendo esperado, e as listas de compras e de dividendos (do mais recente ao mais antigo) com exclusão individual mediante confirmação. Excluir um ativo avisa quantas transações ligadas serão removidas.
- O sistema deve oferecer um Ranking por DY em tela própria, aberta pelo botão "Ver ranking por DY" da tela de Investimentos (visível só com ativos cadastrados), com um texto curto explicando o que é DY e como o valor é calculado e orientando a ler o DY junto com a variação do dividendo. O ranking considera todos os ativos ativos (não segue o filtro de segmento), as linhas não abrem o detalhe do ativo, e ele lista os ativos ativos, do maior DY anual para o menor (ativos sem preço ou sem dividendo ficam de fora), com a barra proporcional ao maior DY e um sinal pela variação do último dividendo: estável ou subindo, caindo (cautela) ou sem histórico suficiente.
- O sistema deve montar uma série mensal (6 meses por padrão) de preço da cota e dividendo por cota, usando o último preço conhecido até o fim de cada mês (o mês corrente usa o preço atual editado, se houver).
- O sistema deve permitir configurar um token gratuito da brapi.dev para buscar automaticamente, ao abrir a tela de Investimentos, o preço atual de cada ticker e o histórico de dividendos pagos; falha de rede, token ausente ou falha de um ticker específico não deve impedir os demais de atualizar.

## 8. Carro

- O sistema assume um único carro (Peugeot 208 1.0, tanque de 47 litros), movido só a gasolina, identificado por uma placa editável livremente (sem formato fixo; vazia remove a placa).
- Um Abastecimento é uma Despesa comum da categoria Combustível com litros e o km do hodômetro (total do painel do carro) anotados; os km rodados são calculados pela diferença para o hodômetro do abastecimento anterior. O primeiro abastecimento com hodômetro não tem consumo; abastecimentos antigos com "km rodados" digitados continuam valendo. Hodômetro menor ou igual ao anterior não gera consumo.
- O sistema deve deduzir automaticamente o terceiro valor entre valor pago, litros e preço por litro quando dois forem informados; com os três informados, o valor pago prevalece.
- O sistema deve calcular o consumo de cada abastecimento (km rodados ÷ litros) assumindo que todo abastecimento enche o tanque, a média ponderada de consumo dos últimos 5 abastecimentos e de todos os abastecimentos, e a tendência (subiu/desceu/estável, com limite de 1% para "estável") comparando a média dos últimos 5 com a média de todos os anteriores a eles (só calculada com mais de 5 abastecimentos no histórico).
- O sistema deve calcular o Ciclo do Tanque (dias entre abastecimentos consecutivos, e os km rodados quando conhecidos), permitir marcar um abastecimento como "fora da reserva" (não encheu perto de zero) para excluí-lo da referência do ciclo, calcular a referência do tanque como a média dos últimos 3 ciclos válidos, e mostrar o nível estimado do tanque (normal/atenção a partir de 80%/reserva a partir de 100%) comparando dias e km percorridos desde o último abastecimento com essa referência — usando o que chegar primeiro entre dias e km.
- O app não pergunta o km atual do carro: o nível do tanque é estimado só pelos dias desde o último abastecimento, comparados com a média dos 3 últimos ciclos válidos (o usuário costuma abastecer na reserva, então cada ciclo é um tanque). Não existe mais o botão "Atualizar km".
- A tela do Carro deve mostrar o nível do tanque em porcentagem e uma mensagem ("Tanque tranquilo", "Chegando perto da reserva" ou "Hora de abastecer") com a estimativa de dias que faltam, além do consumo do último abastecimento, a média dos últimos 5, a tendência, o preço por litro, o custo por km, o gráfico dos últimos abastecimentos e uma linha do tempo com os 8 eventos mais recentes entre abastecimentos e calibragens.
- O sistema deve sugerir, para a recorrência personalizada de Combustível, um novo intervalo em dias igual à média dos últimos 3 ciclos válidos, que o usuário pode aceitar ou recusar.
- O sistema deve estimar a autonomia do tanque cheio (consumo médio × capacidade de 47 litros).
- Uma Calibragem registra data e, opcionalmente, a pressão (PSI) com que os pneus foram calibrados; não gera despesa nem afeta o saldo.
- O sistema deve calcular o status da calibragem (sem registro, em dia com os dias restantes ou "vence hoje", ou atrasada com os dias de atraso) a partir da última calibragem registrada mais um intervalo configurável (15 dias por padrão), listar as 5 calibragens mais recentes e permitir excluir uma delas mediante confirmação.

## 9. Lembretes e Notificações

- O sistema deve permitir ativar/desativar lembretes locais no aparelho, configurar o horário diário do aviso (formato HH:MM) e o intervalo de calibragem (inteiro maior que zero).
- Com lembretes ativos, o sistema deve agendar automaticamente notificações locais para: despesas pendentes que vencem num dia (agrupando o total do dia, numa janela de até 60 dias à frente), calibragem de pneus (do vencimento até 14 dias de atraso), produtos de mercado estimados para acabar (do aviso de reposição até 14 dias de atraso) e dias em que um FII ativo deve pagar dividendo (até 60 dias à frente) e treino da Academia deixado em andamento — até um máximo de 60 lembretes agendados de cada vez, só os que ainda vão ocorrer depois do momento do agendamento.
- Para treino em andamento, o aviso "Ainda treinando?" deve disparar 2 horas depois do início da execução, lembrando de finalizá-la para guardar a duração; os demais avisos disparam no horário diário configurado.
- Cada lembrete deve levar, ao ser tocado, à tela do módulo correspondente (Transações, Carro, Mercado, Investimentos ou Academia).
- Se as notificações estiverem bloqueadas no aparelho com os lembretes ativos, a tela de Configurações deve avisar para permiti-las.

## 10. Backup (Exportação e Importação)

- O sistema deve permitir exportar todos os dados do app como um único arquivo JSON (nomeado `fintrack-AAAA-MM-DD.json`), compartilhável por qualquer app do aparelho.
- O sistema deve permitir importar um arquivo de backup JSON, validando antes se é um backup reconhecível do FinTrack; backup inválido deve ser rejeitado sem alterar nada.
- Importar um backup deve substituir integralmente os dados atuais do aparelho; antes de confirmar, o sistema deve avisar que isso substitui tudo e oferecer as opções "Exportar e substituir", "Substituir" e "Cancelar". Ao escolher exportar primeiro, a importação só prossegue depois de uma segunda confirmação; falha na exportação interrompe o processo.
- Concluída a importação, o sistema deve recarregar os dados do aparelho e informar o sucesso; falha de leitura do arquivo ou de gravação deve avisar que nada foi alterado.
- A importação deve ser tolerante a campos desconhecidos ou de versões antigas (descartando o que não reconhece) e preencher valores ausentes com padrões seguros, para backups de versões anteriores do app continuarem importáveis sem migração manual.
- Se dados salvos no aparelho forem encontrados corrompidos/ilegíveis ao abrir o app, o sistema deve preservar uma cópia bruta deles e oferecer exportá-la, em vez de simplesmente descartá-los.

## 11. Configurações

- O sistema deve permitir trocar o tema (claro/escuro) na aba "Mais", e não na tela de Configurações; a escolha fica salva.
- A moeda, o salário e os multiplicadores das metas predefinidas fazem parte da configuração e do backup, mas hoje não são editáveis por nenhuma tela (valem os padrões ou o que veio de um backup).
- A tela de Configurações deve concentrar: ativação dos lembretes, horário do aviso (HH:MM) e intervalo de calibragem em dias, com botão para salvar e mensagens de erro de formato; o token da brapi.dev (exibido mascarado, só os 4 últimos caracteres, com botão para salvar); os botões de exportar/importar backup; e, quando houver dados ilegíveis guardados, o botão para exportar a cópia deles (`fintrack-ilegivel-AAAA-MM-DD.json`).
- A aba "Mais" deve dar acesso a Contas, Cartões, Investimentos, Carro, Jiu-jitsu, Academia, Categorias e Configurações, além do seletor de tema.

## 12. Jiu-jitsu

- O sistema deve permitir cadastrar uma Técnica com nome, tipo (Chamada para guarda, Guarda, Passagem, Controle, Raspagem, Queda ou Finalização), confiança (nota inteira de 0 a 10, referente à execução contra faixa branca e parceiro leve), notas de confiança opcionais por contexto (parceiro pesado, faixa azul, roxa, marrom ou preta) e nota de defesa opcional (0 a 10, única, sem contexto, válida para qualquer tipo).
- Na tela de cadastro/edição da técnica, o tipo deve ser escolhido num seletor de uma linha (sem rolagem horizontal) e cada nota (Faixa branca, cada contexto e Defesa) deve ser dada tocando numa fileira de 0 a 10, com a explicação "0 = não sei fazer, 10 = faço com qualquer um". A Faixa branca sempre tem valor; contextos e Defesa permitem remover a nota tocando de novo na nota escolhida. A seção "Outros contextos" começa recolhida e mostra quantas notas existem. Com "Só defesa" ligado, só a nota de Defesa é editável. Salvar, Cancelar e Excluir ficam fixos no rodapé.
- O sistema deve impedir cadastrar duas técnicas com o mesmo nome dentro do mesmo tipo.
- Uma técnica pode ser marcada como "Só Defesa" (o usuário não a executa, só defende); técnicas assim marcadas devem ficar fora das médias e do radar de confiança.
- Uma técnica do tipo Finalização deve ter dois contadores independentes, que só aumentam (sem desconto cruzado entre si): "Finalizei" (quantas vezes o usuário finalizou alguém com ela) e "Finalizaram" (quantas vezes foi finalizado por ela); o sistema deve avisar e confirmar antes de apagar esses contadores quando uma edição tirar a técnica do tipo Finalização.
- O sistema deve considerar uma técnica "Dominada" quando sua confiança no contexto "pesado" for 6 ou mais.
- Para agilizar o cadastro, o sistema deve oferecer um catálogo fixo de 42 técnicas comuns do Jiu-jitsu Brasileiro (ex.: Armlock, Triângulo, Mata-leão, Kimura, De La Riva, Montada, Passagem torreando), cada uma já associada ao tipo correto; escolher uma do catálogo só preenche nome e tipo no formulário — a técnica só passa a existir de fato quando o usuário confirma e define a confiança. O mesmo catálogo também é oferecido dentro do "Treino de hoje" (ver abaixo).
- A tela principal (aba Geral) deve mostrar, nesta ordem: o cartão "Treino de hoje" (com as opções "Só posição" e "Lutei"), o cartão "Semana", um resumo (total de técnicas, confiança média ignorando técnicas só de defesa e há quantos dias foi o último treino: Hoje, Ontem, "há N dias"), o radar geral com seus controles dentro do próprio cartão e a lista de tipos com média e quantidade de técnicas. A tela não mostra mais a técnica "mais treinada na semana".
- O cartão "Semana" deve mostrar de segunda a domingo da semana de hoje, um quadrado por dia: sem treino, só posição ou com luta, com o dia de hoje destacado, uma legenda e o total de treinos e de treinos com luta da semana.
- O sistema deve mostrar um radar geral (um eixo por tipo de técnica) com dois modos: Execução e Defesa. Em Execução, o contexto selecionável é "Faixa branca" (a nota principal de confiança; antes chamada Base) ou um dos contextos (Pesado, faixa azul, roxa, marrom, preta); os controles Execução/Defesa e Contexto ficam dentro do cartão do radar.
  - No contexto Faixa branca o radar mostra duas séries: a média de confiança por tipo e o Domínio por tipo (proporção de técnicas dominadas sobre o total do tipo, numa escala de 0 a 10).
  - Nos demais contextos e na Defesa, o radar compara a média do contexto com a média da Faixa branca (ou Execução, no caso da Defesa); só entram na média as técnicas que têm nota naquele contexto, e a tela informa quantas foram avaliadas de quantas.
- Cada tipo de técnica deve ter um radar próprio (um eixo por técnica) no contexto selecionado. O radar só aparece com pelo menos 3 técnicas avaliadas, mostra no máximo 10 eixos (as de maior nota, em ordem alfabética) e informa quando houve truncamento.
- O sistema deve mostrar uma aba "Placar" com um radar das Finalizações com duas séries (Finalizei e Finalizaram), exibindo as 8 de maior contagem somada e exigindo pelo menos 3 finalizações com contagem; abaixo, a lista de todas as finalizações com contagem.
- O sistema deve permitir registrar, uma vez por dia (upsert — reabrir e editar o registro do mesmo dia substitui o anterior, nunca duplica), quais técnicas foram treinadas/roladas ("Treino de hoje") e quais grupos musculares o usuário sentiu afetados naquele treino (checklist único para o dia inteiro, não por técnica); marcar zero técnicas remove o registro daquele dia, e os grupos musculares só são salvos se houver ao menos uma técnica marcada. Podem ser marcadas várias posições no mesmo dia.
- O "Treino de hoje" deve permitir marcar se o treino foi "Só posição" ou com "Lutei" (um valor para o dia todo), tanto na folha do treino quanto direto no cartão da tela principal; no cartão, o botão só grava se já houver técnica marcada hoje, senão abre a folha. O dado "lutei" faz parte da exportação e da importação do backup.
- O "Treino de hoje" deve ter, sempre visíveis, os botões "Adicionar posição" e "Catálogo". "Adicionar posição" permite digitar um nome e escolher o tipo, com até 5 sugestões do catálogo que contenham o texto digitado (tocar numa sugestão preenche nome e tipo); a posição é cadastrada com confiança 0 e já marcada, e se já existir uma com mesmo nome e tipo, apenas é marcada. O nome vazio é recusado.
- O "Catálogo" do "Treino de hoje" deve listar as 42 posições comuns do BJJ mais as técnicas já cadastradas pelo usuário (identificadas como "sua"), agrupadas por tipo, com a quantidade de posições por tipo e quantas estão marcadas, cada tipo recolhível (todos abertos no início), busca por nome (que mantém abertos os tipos com resultado) e um indicador de marcada hoje; tocar numa posição a marca ou desmarca, cadastrando-a antes se for nova. Não há lista de catálogo separada das técnicas.
- O "Treino de hoje" deve mostrar as técnicas da última sessão anterior a hoje e oferecer "Repetir as mesmas técnicas", que adiciona essas técnicas às já marcadas e, se nenhum grupo muscular estiver marcado, copia também os grupos da sessão anterior.
- Essa marcação de grupos musculares deve alimentar o cálculo de fadiga muscular (ver módulo Academia): cada grupo marcado soma 7 pontos no dia da sessão (10 pontos quando a sessão foi marcada como "Lutei", por gastar mais energia), o que equivale sozinho ao nível "média" (ou perto de "alta" com luta somada às séries da Academia), e esses pontos se acumulam com as séries da Academia.

## 13. Academia

### 13.1 Catálogo de aparelhos
- O sistema deve manter um catálogo fixo de 72 exercícios comuns de academia (estilo rede Bluefit): aparelhos de musculação, exercícios com barra livre, halteres e peso corporal, e 3 de cardio (Bicicleta, Escada e Corda de pular). Cada um tem nome, grupo muscular real (peitoral, costas, ombros, bíceps, tríceps, abdômen, quadríceps, posterior de coxa, glúteos, panturrilhas ou adutores), texto de instrução de execução e, quando disponível, imagem de execução com crédito da fonte (banco aberto wger.de).
- Os exercícios de cardio devem ser identificados como tal no catálogo. A Bicicleta envolve quadríceps e posterior de coxa; a Escada envolve também glúteos.
- Exercícios de peso corporal (Flexão de braço, Barra fixa, Barra fixa supinada, Elevação de pernas e Abdominal infra) usam a carga como peso extra, com valor inicial zero, e o rótulo "Carga extra (kg)".
- A Corda de pular é cardio e envolve panturrilhas e quadríceps. Cadeira abdutora e Elevação pélvica têm glúteos como grupo principal; a Cadeira adutora, adutores; as Panturrilhas em pé e sentado, panturrilhas.
- Cada exercício de musculação deve ter um grupo principal e, quando for multiarticular, músculos secundários cadastrados. Exemplos: supino soma 1 no peitoral e 0,5 em tríceps e ombros; puxadas e remadas, 0,5 no bíceps; leg press e agachamento livre, 0,5 em glúteos e posterior de coxa; Levantamento terra (principal posterior de coxa), 0,5 em glúteos, costas e quadríceps; Terra sumô (principal posterior de coxa), 0,5 em glúteos, quadríceps e adutores; Agachamento sumô (principal quadríceps), 0,5 em glúteos e adutores. Os mesmos pesos valem para o volume semanal e para a fadiga.
- Exercícios parecidos devem contar os mesmos secundários: hack squat, agachamento búlgaro e avanço contam glúteos e posterior de coxa; os três stiffs contam glúteos e costas; terra sumô conta também costas. Agachamento livre, agachamento sumô, terra e terra sumô contam abdômen como estabilizador (0,5), e as remadas curvadas (barra e barra W) contam posterior de coxa (0,5). Os demais estabilizadores isométricos não são contados.

### 13.2 Treino montado (modelo)
- O sistema deve permitir criar, editar e excluir um Treino com nome e uma lista de aparelhos escolhidos do catálogo. A lista pode ser filtrada por parte do corpo (grupo muscular principal) ou Cardio; o filtro não desmarca os aparelhos já escolhidos.
- Um treino deve ter pelo menos um aparelho; o sistema deve impedir dois treinos com o mesmo nome (comparação sem diferenciar maiúsculas/espaços).

### 13.3 Treino executado (separado do montado)
- O sistema deve permitir "Começar" um treino montado, criando uma Execução separada daquele dia: ela nasce como uma cópia da lista de aparelhos do treino montado, mas o treino montado em si nunca é alterado por isso.
- Durante uma execução em andamento, o sistema deve: mostrar um cronômetro ao vivo contando o tempo decorrido desde o início, o horário de início e quantos aparelhos já têm série registrada; permitir adicionar um aparelho do catálogo que não fazia parte do plano original, só para aquele dia (identificado como "extra de hoje"); permitir remover um aparelho da execução daquele dia, sem alterar o treino montado. Enquanto houver execução em andamento, o treino não pode ser editado.
- O sistema deve permitir finalizar a execução, mediante confirmação, calculando e salvando a duração total (diferença entre início e fim); as séries registradas continuam no histórico, e uma execução já finalizada não pode ser finalizada de novo.
- O sistema deve manter um histórico das execuções já finalizadas de cada treino, com data, horário de início e fim e duração, e mostrar por treino a quantidade de execuções, a duração média e o último treino ("Hoje", "Ontem" ou a data). A tela de treinos deve mostrar o total de treinos, o total de execuções finalizadas e a data do último treino.
- Em qualquer aparelho da execução ativa, o sistema deve permitir registrar uma Série com carga (kg, ajustada de 2,5 em 2,5, nunca negativa) e número de repetições (de 1 em 1, no mínimo 1), com o número da série atribuído automaticamente, vinculada ao treino, ao aparelho, à data e à execução em questão. Os valores iniciais vêm da última série feita no aparelho na própria execução ou, se não houver, da última de uma execução anterior (10 repetições e carga zero quando nunca houve).
- Em um exercício de cardio, o sistema deve permitir registrar, no lugar de carga e repetições, o tempo em minutos (de 5 em 5, mínimo 5, 20 por padrão) e o nível da máquina (de 1 em 1, a partir de 0), com o número do registro atribuído automaticamente. Os valores iniciais vêm do último registro do exercício.
- O sistema deve mostrar, ao abrir o aparelho, a última vez em que ele foi registrado em outra execução (data, carga e repetições, ou minutos e nível no cardio), para comparação simples de progresso, listar as séries já feitas hoje no aparelho e permitir excluir uma série individualmente.

### 13.4 Histórico e evolução
- O sistema deve ter uma seção própria de Histórico onde o usuário escolhe um aparelho do catálogo que já tenha série registrada e vê: o recorde de carga, a variação percentual da carga máxima do primeiro dia para a do último ("Desde o início", só com pelo menos 2 dias de registro e carga inicial maior que zero) e o número de sessões (dias com registro).
- O Histórico deve exibir um gráfico de linha, em ordem cronológica, alternável entre "Carga máxima" do dia e "Volume total" do dia (soma de carga × repetições das séries do dia), e a lista de todos os registros de série daquele aparelho, do mais recente para o mais antigo (data, carga, repetições, número da série).
- Para exercícios de cardio, o Histórico deve trocar "Carga máxima" por "Nível máximo" e "Volume total" por "Tempo total" (soma de minutos do dia), e listar cada registro com minutos e nível.
- O sistema deve mostrar uma aba de Catálogo com os aparelhos, o grupo muscular, o texto de execução, a imagem (quando houver) e o crédito da imagem.

### 13.5 Fadiga muscular
- O sistema deve calcular a fadiga de cada grupo muscular somando pontos de estímulo: cada série de musculação vale 1 ponto no grupo principal do aparelho e 0,5 ponto em cada músculo secundário, no dia em que foi feita; cada registro de cardio vale 1 ponto a cada 10 minutos (arredondando para cima, no mínimo 1) em cada grupo que ele envolve (Bicicleta: quadríceps e posterior de coxa; Escada: também glúteos); e cada grupo marcado numa sessão de Jiu-jitsu vale 7 pontos no dia da sessão (10 se a sessão teve luta). As duas fontes se somam antes de classificar (não se usa o maior nível entre elas).
- O sistema deve tomar o dia do estímulo mais recente (até hoje) de cada grupo, somar os pontos desse dia e dos 2 dias anteriores a ele, e classificar em 4 níveis: sem treino (0 pontos), baixa (1 a 6), média (7 a 12) ou alta (13 ou mais). Cada dia decorrido desde esse estímulo mais recente até hoje baixa 1 nível, até chegar a "sem treino".
- O sistema deve exibir essa fadiga combinada visualmente sobre um boneco anatômico (frente/costas), colorindo cada grupo muscular conforme o nível de fadiga, além de uma lista com barra de progresso por grupo.
- O sistema deve mostrar também o volume semanal por grupo muscular: a quantidade de séries de musculação feitas nos últimos 7 dias (incluindo hoje; o cardio não entra nessa contagem), com barra de progresso até a meta de 15 a 20 séries por grupo (cor padrão abaixo de 15, verde de 15 a 20, alerta acima de 20) e o texto "n/15-20".
- O volume semanal deve usar contagem fracionada: cada série de musculação vale 1 série no grupo principal do aparelho e meia série (0,5) em cada músculo secundário cadastrado no aparelho (ex.: supino soma 1 no peitoral e 0,5 em tríceps e ombros; puxada e remada somam 0,5 no bíceps). O valor pode ser decimal e é exibido com vírgula. Os mesmos pesos (1 e 0,5) valem para a fadiga.
- Critério adotado pelo usuário: para hipertrofia, 15 a 20 séries semanais por grupo muscular, bem executadas, com carga adequada e até a falha mecânica. A faixa de 15 a 20 é a referência do usuário, não um resultado direto dos artigos abaixo.
- Referências do critério de volume:
  - Schoenfeld, Ogborn e Krieger (J Sports Sci, 2016), meta-análise: mais séries semanais, mais hipertrofia (testado até cerca de 10 séries por grupo). https://pubmed.ncbi.nlm.nih.gov/27433992/
  - Pelland e colaboradores (2024), meta-regressão em preprint (sem revisão por pares): a contagem fracionada de séries teve o maior respaldo entre os métodos testados. https://sportrxiv.org/index.php/server/preprint/view/460
  - Revisão sobre volumes moderados (12 a 20 séries) versus altos (mais de 20). https://pmc.ncbi.nlm.nih.gov/articles/PMC8884877
  - O peso de 0,5 por secundário é convenção prática, não valor medido por exercício.

## 14. Início (painel do mês)

### Faz

- Mostra um seletor de mês (anterior, próximo e "Voltar para hoje") que governa todo o painel, e um atalho para Configurações.
- Mostra no topo o saldo em conta corrente de hoje e as receitas, despesas e sobra do mês.
- Divide o restante em duas abas, que ficam visíveis ao rolar: Resumo e Categorias.
- Resumo: média de gasto por dia, maior transação, economia, e a maior categoria de despesa.
- Categorias: todas as categorias com despesa no mês, da maior para a menor, com valor e percentual (abaixo de 1% aparece "menos de 1%"). Tocar numa categoria lista os lançamentos dela no mês.
- Abaixo das abas, sempre visíveis: as 3 próximas transações pendentes do mês (no mês atual, de hoje em diante), cada uma com "Efetivar", e o atalho "Ver extrato".

### Não faz

- Não mostra mais o anel e o selo de ritmo de gasto.
- Não abre o Extrato já filtrado pela categoria.
- Não mostra pendências atrasadas em Próximas transações no mês atual.

## Observações sobre o levantamento

- Este documento substitui, em escopo e atualidade, o `docs/REQUISITOS.md` existente — aquele descreve uma versão anterior e tecnologicamente diferente do projeto (React + Vite + Express) e foi mantido intacto, sem edição, por não ser desta tarefa decidir removê-lo.
- Os requisitos acima vêm da leitura direta do código (`src/lib/*.ts`, `src/types/index.ts`, `src/components/**`, `app/**`); números e fórmulas citados (percentuais de "estável", janelas de dias, multiplicadores padrão etc.) são os valores atualmente vigentes no código. Hoje nenhum desses valores é ajustável pela interface, exceto horário e ativação dos lembretes, intervalo de calibragem e tema.
- Última revisão contra o código em 19/12/2026. Divergências relevantes encontradas nessa revisão: Metas, moeda, salário e multiplicadores existem nos dados mas não têm tela; o tema fica na aba "Mais"; a fadiga muscular passou a somar pontos de Academia e Jiu-jitsu com decaimento diário, em vez de usar o maior nível entre as duas fontes.
