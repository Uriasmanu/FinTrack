# FinTrack — Requisitos Funcionais

## Visão geral

O FinTrack é um aplicativo pessoal (uso individual, sem múltiplos usuários nem servidor — os dados ficam só no aparelho) de controle financeiro, com três grupos de funcionalidades:

1. **Financeiro**: transações, contas, cartões, categorias, metas, mercado (compras e preços), investimentos em FII e o carro (combustível e calibragem) — tudo isso entra ou pode entrar no saldo e no extrato.
2. **Treino físico**: Jiu-jitsu (técnicas, confiança, sessões) e Academia (treinos, séries, execuções, fadiga muscular) — não afetam o saldo.
3. **Suporte**: configurações, lembretes/notificações e backup (exportação/importação) dos dados.

Este documento descreve o comportamento esperado de cada módulo do ponto de vista do usuário, com base no código atual. Não cobre stack técnica nem arquitetura.

---

## 1. Transações e Extrato

- O sistema deve permitir cadastrar uma transação com descrição, valor, data, tipo (receita ou despesa), categoria, conta, e opcionalmente subtipo, cartão vinculado, litros/km/preço por litro (quando a categoria for Combustível) e observações decorrentes de outros módulos (compra de mercado, FII, fatura de cartão, transferência).
- O sistema deve impedir salvar uma transação sem descrição, sem valor maior que R$ 0,01, sem data, sem categoria ou sem conta.
- Uma transação pode ser do tipo de recorrência: única, recorrente (mensal, fixa), recorrente personalizada (intervalo de dias definido pelo usuário) ou parcelada (número fixo de parcelas).
  - Recorrente: o sistema deve gerar automaticamente 12 meses de ocorrências futuras a partir da data inicial, sempre mantendo essa janela de 12 meses à frente de hoje conforme o tempo passa (preenchimento incremental, sem duplicar).
  - Parcelada: o sistema deve gerar uma transação por parcela, com a descrição recebendo o sufixo "N/Total", ligadas pelo mesmo `grupoParcelaId`; deve ser possível recalcular o número total de parcelas de um grupo já existente, refazendo as parcelas a partir da primeira.
  - Recorrente personalizada: o sistema deve gerar ocorrências a cada N dias (mínimo 1) por um horizonte de meses fixo, a partir da data inicial.
  - O sistema deve permitir excluir só as parcelas futuras de um grupo (a partir de uma data limite), preservando as passadas.
- Uma transação tem o estado Confirmada (já aconteceu, entra no saldo) ou Próxima/Pendente (ainda não aconteceu).
- Uma Transferência entre duas contas do usuário deve gerar duas transações ligadas pelo mesmo `transferenciaId` (uma despesa na conta de origem, uma receita na de destino), de categoria especial que não entra nos totais de receita/despesa nem no extrato financeiro comum; valor, data e confirmação de uma perna devem se propagar automaticamente para a outra ao editar.
- Transferência exige conta de origem diferente da conta de destino e valor maior que R$ 0,01.
- O sistema deve calcular, para cada conta corrente, o saldo atual (saldo inicial + transações confirmadas, exceto compras no cartão, que só afetam o saldo no pagamento da fatura) e o saldo previsto no fim do mês (saldo confirmado antes do mês + todas as transações do mês, confirmadas ou não).
- O Extrato deve permitir filtrar por busca textual na descrição, tipo, categoria, conta e intervalo de datas, mostrando os lançamentos agrupados por dia com saldo acumulado (total e só confirmado) ao final de cada dia, sinalizando dias com lançamento pendente.
- O sistema deve oferecer sugestão automática de descrição ao digitar uma nova transação, baseada em lançamentos anteriores.

## 2. Contas

- O sistema deve permitir cadastrar, editar e excluir contas com nome do banco, saldo inicial e tipo (corrente, poupança, investimento ou ticket).
- Só contas do tipo corrente entram no cálculo de saldo movimentável pelo Extrato e pelo Dashboard; poupança e investimento entram no cálculo das metas predefinidas "Viver de Renda" e "Reserva de Emergência".
- O sistema deve exigir banco preenchido; saldo inicial, se preenchido, deve ser um número válido.

## 3. Cartões de crédito

- O sistema deve permitir cadastrar, editar e excluir cartões com nome, bandeira, limite, dia de fechamento, dia de vencimento e conta debitada no vencimento.
- Dia de fechamento e dia de vencimento devem ser inteiros entre 1 e 31 (ajustados automaticamente para o último dia do mês quando o mês não tiver esse dia).
- Uma compra no cartão não deve afetar o saldo da conta imediatamente; o sistema deve calcular o ciclo de fatura (do dia seguinte ao fechamento anterior até o fechamento atual) e, ao chegar o vencimento, gerar automaticamente uma transação de despesa única na conta vinculada, com o valor total das compras confirmadas daquele ciclo — essa geração deve rodar olhando até 12 ciclos fechados para trás, parando ao encontrar um pagamento já gerado para aquele vencimento, e não gerando nada se o total do ciclo for zero.
- O sistema deve mostrar o valor da fatura em aberto (ciclo corrente) a qualquer momento, somando as compras confirmadas já lançadas nesse ciclo.

## 4. Categorias

- O sistema deve permitir cadastrar, editar e excluir categorias com nome, cor e ícone, classificadas como válidas para receita, despesa ou ambas.
- Nome e cor são obrigatórios ao salvar uma categoria.
- O sistema não deve permitir excluir uma categoria usada por alguma transação (como categoria principal ou subtipo); categorias padrão do app têm tratamento especial de proteção contra exclusão.

## 5. Metas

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
- O sistema deve permitir mesclar dois produtos (um absorve o outro), migrando todas as compras do absorvido para o mantido, e impedir mesclar um produto com ele mesmo ou com um id inexistente.
- O sistema não deve permitir excluir do catálogo um produto que já aparece em alguma compra registrada; produtos sem nenhuma compra e sem a marca "Repõe Regularmente" devem ser removidos automaticamente do catálogo quando deixarem de ser referenciados.
- O sistema deve impedir renomear/recadastrar um produto para um nome+marca que já exista em outro produto (duplicado).
- O sistema deve oferecer busca de produtos por nome (prefixo tem prioridade) e sugestão de produtos com nome parecido (substring de pelo menos 3 caracteres) ao detectar um possível produto novo.

### 6.2 Compra de Mercado
- O sistema deve permitir registrar uma Compra de Mercado com data, origem (iFood, presencial ou outra), uma ou mais linhas de item, taxas (ex.: entrega) e descontos (ex.: cupom), e observações opcionais.
- Cada item (linha) deve ter: produto (nome + marca opcional), departamento opcional, embalagem (valor numérico + unidade un/kg/g/L/ml), quantidade, preço pago pela embalagem e, opcionalmente, a sobra (quanto ainda havia em casa antes dessa compra).
- Um item "Vendido por Peso" (ex.: açougue) deve ter a embalagem igual ao peso pesado, quantidade sempre 1, e o preço deduzido automaticamente a partir de dois quaisquer entre peso, preço por kg e total pago.
- O sistema deve calcular o total da compra como soma dos subtotais dos itens, mais taxas, menos descontos.
- O sistema deve calcular, por item com embalagem definida, o Preço por Unidade Base (preço por kg, por L ou por unidade), convertendo g→kg e ml→L, para permitir comparação entre embalagens diferentes do mesmo produto; itens sem embalagem ficam fora dessa comparação.
- Ao registrar uma Compra de Mercado, o sistema deve gerar automaticamente uma Despesa vinculada a ela (categoria e conta escolhidas pelo usuário, com conta padrão sugerida sendo a última usada), com o valor igual ao total da compra; editar a compra deve atualizar valor e data dessa despesa automaticamente, sem alterar a categoria/conta já escolhidas.
- O sistema deve permitir excluir só a despesa (mantendo a compra) ou excluir compra e despesa juntas; excluir a compra deve remover produtos do catálogo que ficarem sem nenhuma compra e sem "Repõe Regularmente".
- Se a data da despesa vinculada for editada diretamente no módulo de Transações, a data da Compra de Mercado correspondente deve se alinhar automaticamente.
- O sistema deve oferecer importação de uma compra a partir de um JSON (tipicamente gerado por IA a partir de foto/print de nota fiscal), com instruções prontas para a IA que listam os produtos já cadastrados e as regras de formato; ao importar, o sistema deve: validar formato e campos obrigatórios, avisar sobre itens sem marca, avisar sobre possíveis produtos novos (sugerindo parecidos já cadastrados), comparar o total calculado com o total informado na nota (tolerância de R$ 0,01) e avisar quando a soma não bater, e detectar uma possível compra duplicada (mesma origem, mesma data, mesmo total calculado, tolerância de R$ 0,005).

### 6.3 Consulta de Preço
- O sistema deve mostrar, por nome de produto, o histórico de preço por unidade base pago em cada marca, destacando o último preço, a variação percentual em relação à compra anterior da mesma origem e dimensão (considerado estável se a variação for menor que 1%), e qual marca está mais barata entre as comparáveis (mesma dimensão e origem do ponto mais recente, com pelo menos duas marcas).
- O sistema deve permitir filtrar a consulta por origem da compra (iFood, presencial, outra ou todas) e por texto de busca do nome do produto.

### 6.4 Estoque / duração do produto
- O sistema deve estimar, a partir de compras sucessivas de um mesmo produto (quantidade comprada e sobra informada), o consumo médio por dia e a duração esperada da quantidade comprada.
- O sistema deve estimar o estoque atual de um produto projetando o consumo diário médio desde a última compra até hoje.
- O sistema deve sinalizar a necessidade de reposição quando o estoque restante estimado cair a 10% ou menos da duração média do ciclo, e calcular a data prevista em que isso deve acontecer.
- O sistema deve sugerir a quantidade a comprar no próximo ciclo como o consumo do último ciclo menos a sobra informada atualmente (nunca negativa).

## 7. Investimentos (Fundos Imobiliários — FII)

- O sistema deve permitir cadastrar um Ativo FII com ticker, segmento (Tijolo, Papel, Híbrido ou Fundo de Fundos), dia do mês em que o dividendo cai, observações, e campos editáveis manualmente de preço atual da cota e dividendo esperado por cota (ambos substituindo, quando preenchidos, o cálculo automático a partir do histórico).
- O sistema deve permitir registrar compras de cotas (data, quantidade, preço por cota — podendo ficar sem preço quando o usuário não lembra o valor pago de uma cota antiga) e dividendos recebidos (competência AAAA-MM, data de recebimento, valor por cota).
- Ao registrar uma compra de cotas com preço conhecido, o sistema deve gerar automaticamente uma Despesa vinculada (categoria Investimentos); compra sem preço conhecido fica só registrada, sem despesa.
- Ao registrar um dividendo, o sistema deve gerar (ou substituir, em upsert por competência, nunca duplicando) uma Receita vinculada com valor igual ao valor por cota vezes a quantidade de cotas possuída.
- Excluir uma compra ou dividendo deve excluir também a transação financeira vinculada a ele; excluir o ativo inteiro deve excluir todas as transações ligadas a todas as suas compras e dividendos.
- O sistema deve calcular: quantidade total de cotas (soma das compras), preço médio de compra (média ponderada só das compras com preço conhecido), valor da posição (quantidade × preço atual, usando o preço editado manualmente ou o preço médio de compra), dividendo mensal e anual atual (baseado no último dividendo recebido), Dividend Yield mensal e anual, e a variação do último dividendo e do último preço de compra em relação ao anterior (estável se a variação for menor que 1%).
- O sistema deve calcular o Dividend Yield médio ponderado da carteira inteira pelo valor de cada posição, ignorando ativos sem valor de posição conhecido.
- O sistema deve montar uma série mensal (6 meses por padrão) de preço da cota e dividendo por cota, usando o último preço conhecido até o fim de cada mês (o mês corrente usa o preço atual editado, se houver).
- O sistema deve permitir configurar um token gratuito da brapi.dev para buscar automaticamente, ao abrir a tela de Investimentos, o preço atual de cada ticker e o histórico de dividendos pagos; falha de rede, token ausente ou falha de um ticker específico não deve impedir os demais de atualizar.

## 8. Carro

- O sistema assume um único carro, movido só a gasolina, identificado por uma placa editável livremente (sem formato fixo).
- Um Abastecimento é uma Despesa comum da categoria Combustível com litros e km rodados (desde o abastecimento anterior, lidos no hodômetro parcial) anotados.
- O sistema deve deduzir automaticamente o terceiro valor entre valor pago, litros e preço por litro quando dois forem informados; com os três informados, o valor pago prevalece.
- O sistema deve calcular o consumo de cada abastecimento (km rodados ÷ litros) assumindo que todo abastecimento enche o tanque, a média ponderada de consumo dos últimos 5 abastecimentos e de todos os abastecimentos, e a tendência (subiu/desceu/estável, com limite de 1% para "estável") comparando a média dos últimos 5 com a média de todos os anteriores a eles (só calculada com mais de 5 abastecimentos no histórico).
- O sistema deve calcular o Ciclo do Tanque (dias e km entre abastecimentos consecutivos), permitir marcar um abastecimento como "fora da reserva" (não encheu perto de zero) para excluí-lo da referência do ciclo, calcular a referência do tanque como a média dos últimos 3 ciclos válidos, e mostrar o nível estimado do tanque (normal/atenção a partir de 80%/reserva a partir de 100%) comparando dias e km percorridos desde o último abastecimento com essa referência — usando o que chegar primeiro entre dias e km.
- O sistema deve sugerir, para a recorrência personalizada de Combustível, um novo intervalo em dias igual à média dos últimos 3 ciclos válidos, que o usuário pode aceitar ou recusar.
- O sistema deve estimar a autonomia do tanque cheio (consumo médio × capacidade de 47 litros).
- Uma Calibragem registra data e, opcionalmente, a pressão (PSI) com que os pneus foram calibrados; não gera despesa nem afeta o saldo.
- O sistema deve calcular o status da calibragem (em dia ou atrasada) a partir da última calibragem registrada mais um intervalo configurável (15 dias por padrão).

## 9. Lembretes e Notificações

- O sistema deve permitir ativar/desativar lembretes locais no aparelho, configurar o horário diário do aviso (formato HH:MM) e o intervalo de calibragem (inteiro maior que zero).
- Com lembretes ativos, o sistema deve agendar automaticamente notificações locais para: despesas pendentes que vencem num dia (agrupando o total do dia, numa janela de até 60 dias à frente), calibragem de pneus (do vencimento até 14 dias de atraso), produtos de mercado estimados para acabar (do aviso de reposição até 14 dias de atraso) e dias em que um FII ativo deve pagar dividendo (até 60 dias à frente) — até um máximo de 60 lembretes agendados de cada vez, só os que ainda vão ocorrer depois do momento do agendamento.
- Cada lembrete deve levar, ao ser tocado, à tela do módulo correspondente (Transações, Carro, Mercado ou Investimentos).

## 10. Backup (Exportação e Importação)

- O sistema deve permitir exportar todos os dados do app como um único arquivo JSON (nomeado `fintrack-AAAA-MM-DD.json`), compartilhável por qualquer app do aparelho.
- O sistema deve permitir importar um arquivo de backup JSON, validando antes se é um backup reconhecível do FinTrack; backup inválido deve ser rejeitado sem alterar nada.
- Importar um backup deve substituir integralmente os dados atuais do aparelho; antes de confirmar, o sistema deve avisar que isso substitui tudo e oferecer a opção de exportar o estado atual primeiro, como segurança.
- A importação deve ser tolerante a campos desconhecidos ou de versões antigas (descartando o que não reconhece) e preencher valores ausentes com padrões seguros, para backups de versões anteriores do app continuarem importáveis sem migração manual.
- Se dados salvos no aparelho forem encontrados corrompidos/ilegíveis ao abrir o app, o sistema deve preservar uma cópia bruta deles e oferecer exportá-la, em vez de simplesmente descartá-los.

## 11. Configurações

- O sistema deve permitir configurar tema (claro/escuro) e moeda.
- O sistema deve permitir ajustar os multiplicadores usados nas metas predefinidas.
- O sistema deve concentrar nesta tela: horário e ativação de lembretes, intervalo de calibragem, token da brapi.dev, e os botões de exportar/importar backup.

## 12. Jiu-jitsu

- O sistema deve permitir cadastrar uma Técnica com nome, tipo (Chamada para guarda, Guarda, Passagem, Controle, Raspagem, Queda ou Finalização), confiança (nota inteira de 0 a 10, referente à execução contra faixa branca e parceiro leve), notas de confiança opcionais por contexto (parceiro pesado, faixa azul, roxa, marrom ou preta) e nota de defesa opcional (0 a 10, única, sem contexto, válida para qualquer tipo).
- O sistema deve impedir cadastrar duas técnicas com o mesmo nome dentro do mesmo tipo.
- Uma técnica pode ser marcada como "Só Defesa" (o usuário não a executa, só defende); técnicas assim marcadas devem ficar fora das médias e do radar de confiança.
- Uma técnica do tipo Finalização deve ter dois contadores independentes, que só aumentam (sem desconto cruzado entre si): "Finalizei" (quantas vezes o usuário finalizou alguém com ela) e "Finalizaram" (quantas vezes foi finalizado por ela); o sistema deve avisar e confirmar antes de apagar esses contadores quando uma edição tirar a técnica do tipo Finalização.
- O sistema deve considerar uma técnica "Dominada" quando sua confiança no contexto "pesado" for 6 ou mais.
- Para agilizar o cadastro, o sistema deve oferecer um catálogo fixo de ~40 técnicas comuns do Jiu-jitsu Brasileiro (ex.: Armlock, Triângulo, Mata-leão, Kimura, De La Riva, Montada, Passagem torreando), cada uma já associada ao tipo correto; escolher uma do catálogo só preenche nome e tipo no formulário — a técnica só passa a existir de fato quando o usuário confirma e define a confiança.
- O sistema deve mostrar um gráfico radar por tipo de técnica (eixo por técnica) e um radar geral (eixo por tipo, usando a média das técnicas de cada tipo).
- O sistema deve permitir registrar, uma vez por dia (upsert — reabrir e editar o registro do mesmo dia substitui o anterior, nunca duplica), quais técnicas foram treinadas/roladas ("Treino de hoje") e quais grupos musculares o usuário sentiu afetados naquele treino (checklist único para o dia inteiro, não por técnica); marcar zero técnicas remove o registro daquele dia.
- Essa marcação de grupos musculares deve alimentar o cálculo de fadiga muscular (ver módulo Academia), com nível fixo "média" para cada grupo marcado, válido pelos 3 dias seguintes ao registro.

## 13. Academia

### 13.1 Catálogo de aparelhos
- O sistema deve manter um catálogo fixo de 13 aparelhos comuns de academia (estilo rede Bluefit), cada um com nome, grupo muscular real (peitoral, costas, ombros, bíceps, tríceps, abdômen, quadríceps ou posterior de coxa), texto de instrução de execução e, quando disponível, imagem de execução com crédito da fonte (banco aberto wger.de).

### 13.2 Treino montado (modelo)
- O sistema deve permitir criar, editar e excluir um Treino com nome e uma lista de aparelhos escolhidos do catálogo.
- Um treino deve ter pelo menos um aparelho; o sistema deve impedir dois treinos com o mesmo nome (comparação sem diferenciar maiúsculas/espaços).

### 13.3 Treino executado (separado do montado)
- O sistema deve permitir "Começar" um treino montado, criando uma Execução separada daquele dia: ela nasce como uma cópia da lista de aparelhos do treino montado, mas o treino montado em si nunca é alterado por isso.
- Durante uma execução em andamento, o sistema deve: mostrar um cronômetro ao vivo contando o tempo decorrido desde o início; permitir adicionar um aparelho do catálogo que não fazia parte do plano original, só para aquele dia; permitir remover um aparelho da execução daquele dia, sem alterar o treino montado.
- O sistema deve permitir finalizar a execução, calculando e salvando a duração total (diferença entre início e fim); uma execução já finalizada não pode ser finalizada de novo.
- O sistema deve manter um histórico das execuções já finalizadas de cada treino, com data e duração.
- Em qualquer aparelho da execução ativa, o sistema deve permitir registrar uma Série com carga (kg), número de repetições e número da série, vinculada ao treino, ao aparelho, à data e à execução em questão; ao registrar, deve mostrar a última vez que esse mesmo aparelho foi registrado (carga, repetições e número da série), para comparação simples de progresso.

### 13.4 Histórico e evolução
- O sistema deve ter uma seção própria de Histórico onde o usuário escolhe um aparelho do catálogo e vê: um gráfico de linha com a carga máxima registrada por dia naquele aparelho, em ordem cronológica; e a lista de todos os registros de série daquele aparelho, em ordem do mais recente para o mais antigo (data, carga, repetições, número da série).

### 13.5 Fadiga muscular
- O sistema deve calcular a fadiga de cada grupo muscular pelo volume de séries da Academia registradas nos últimos 3 dias (incluindo hoje), classificando em 4 níveis: sem treino (0 séries), baixa (1 a 6 séries), média (7 a 12 séries) ou alta (13 ou mais séries).
- O sistema deve combinar essa fadiga com a fadiga vinda do Jiu-jitsu (grupos musculares marcados em sessões dos últimos 3 dias, sempre no nível fixo "média"), usando o maior nível entre as duas fontes para cada grupo muscular.
- O sistema deve exibir essa fadiga combinada visualmente sobre um boneco anatômico (frente/costas), colorindo cada grupo muscular conforme o nível de fadiga, além de uma lista com barra de progresso por grupo.

---

## Observações sobre o levantamento

- Este documento substitui, em escopo e atualidade, o `docs/REQUISITOS.md` existente — aquele descreve uma versão anterior e tecnologicamente diferente do projeto (React + Vite + Express) e foi mantido intacto, sem edição, por não ser desta tarefa decidir removê-lo.
- Os requisitos acima vêm da leitura direta do código (`src/lib/*.ts`, `src/types/index.ts`, `app/**`, `GLOSSARY.md`); números e fórmulas citados (percentuais de "estável", janelas de dias, multiplicadores padrão etc.) são os valores atualmente vigentes no código e podem ser ajustados pelo usuário em Configurações quando o próprio requisito diz isso.
