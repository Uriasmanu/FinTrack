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

- adicione a categoria de investimento em transação
- quando é parcelado eu tenho que colocar o valor da parcela e ele mostra o valor total
- transação parcelada não deveria trazer no nome a quantidade da parcela, a quantidade deve aparecer em algum no extrato
qual o caminho que eu coloco o JSON no emulador para usar ele no import?

---

# Análise (nada implementado ainda, aguardando suas respostas)

## Pergunta: onde colocar o JSON no emulador para importar?
O botão "Importar backup" ([app/configuracoes.tsx](app/configuracoes.tsx)) abre o seletor de arquivos do Android (`DocumentPicker`, aceita qualquer tipo). Então o arquivo só precisa estar em algum lugar que o seletor enxergue. O caminho mais simples é a pasta **Downloads** do emulador:

1. Com o emulador ligado, rode: `adb push fintrack-2026-12-16.json /sdcard/Download/`
   (alternativa: arrastar o arquivo para a janela do emulador, ele cai em Downloads sozinho).
2. No app: Configurações > Importar backup > menu do seletor > Downloads > escolha o arquivo.

Analogia: o app é um carteiro que só sabe pedir "me mostre a caixa de correio"; o `adb push` é você colocando a carta na caixa.

## Item 1 - Categoria de investimento em transação
- Achado: a categoria "Investimentos" já existe ([categorias-default.json](src/data/categorias-default.json)), mas está como tipo `receita`. Por isso ela só aparece quando a transação é Receita, e some quando é Despesa (um aporte é uma saída de dinheiro).
- Proposta: trocar para `ambos` (mesmo padrão de outras categorias). Só isso vale para instalações novas; para quem já tem dados salvos (você), a categoria salva continua `receita`, então precisa de um ajuste único nos dados existentes (ou você edita em Categorias, pois a tela já permite mudar o tipo).

## Item 2 - Parcelado: digitar valor da parcela e ver o total
- Achado: o formulário já rotula o campo como "Valor da parcela" quando a recorrência é Parcelado ([formulario.tsx](src/components/transacoes/formulario.tsx)), e cada parcela é gravada com o valor digitado. Falta só **mostrar o total** (parcela x quantidade de parcelas).
- Proposta: uma linha calculada no formulário, ex: "12x de R$ 100,00 = R$ 1.200,00", que atualiza enquanto você digita.

## Item 3 - Nome sem "2/10"; quantidade só no extrato
- Achado: hoje o "N/Total" é colado na descrição ao criar ([transacoes.ts](src/lib/transacoes.ts)) e ao editar/regenerar ([edicao-transacao.ts](src/lib/edicao-transacao.ts)), que ainda usa regex para tirar e recolocar o sufixo. Os campos `parcelaAtual` e `totalParcelas` já existem em cada transação, então a informação não se perde ao tirar do nome.
- Proposta: parar de gravar o sufixo na descrição, remover a regex de edição, e mostrar um selo "2/10" no extrato ([vistas-extrato.tsx](src/components/transacoes/vistas-extrato.tsx)), reaproveitando o componente `Meio`, que já mostra o ícone de recorrente. Dados antigos (que já têm o sufixo no nome) precisam ser limpos na migração.
- Impacto: atualizar testes que esperam o sufixo e o requisito funcional ([REQUISITOS-FUNCIONAIS.md](docs/REQUISITOS-FUNCIONAIS.md)), que hoje diz que a descrição recebe "N/Total".

## Status
- [ ] Item 1 - categoria de investimento
- [ ] Item 2 - total do parcelado no formulário
- [ ] Item 3 - parcela fora do nome, selo no extrato

---

# Item 3 - feito: parcelado no extrato

- [x] Item 3 - parcela fora do nome, selo no extrato (sem mock, a pedido)

**O que foi feito**
- [transacoes.ts](src/lib/transacoes.ts): parcelas novas são gravadas só com o nome ("Sofá"), sem "1/4". Criei `semSufixoParcela` para limpar nomes antigos.
- [edicao-transacao.ts](src/lib/edicao-transacao.ts): editar/regenerar parcelas não cola mais o sufixo no nome.
- [vistas-extrato.tsx](src/components/transacoes/vistas-extrato.tsx): o extrato (por dia e por categoria) mostra um selo "2/4" ao lado do nome, reaproveitando `formatarParcela` e o componente `Meio`. Nomes antigos com sufixo aparecem limpos, então não precisei de migração dos dados.
- Testes e [REQUISITOS-FUNCIONAIS.md](docs/REQUISITOS-FUNCIONAIS.md) atualizados.

**Raciocínio (analogia):** o nome é a etiqueta da caixa e "2/4" é o carimbo de "caixa 2 de 4". Antes o carimbo era escrito em cima da etiqueta; agora ele é um adesivo separado, desenhado na hora a partir dos campos `parcelaAtual` e `totalParcelas`.

**Como validar:** crie uma despesa Parcelada (ex: "Sofá", 4 parcelas) e abra o Extrato: cada lançamento mostra "Sofá" com o selo 1/4, 2/4... Em transações antigas ("Sofá 2/4") o nome aparece sem o sufixo e com o selo. Editar uma parcela não deve recolocar "N/Total" no nome. Os testes ainda não foram rodados.
