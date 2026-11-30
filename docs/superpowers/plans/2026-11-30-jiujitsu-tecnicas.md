# Jiu-jitsu: técnicas, confiança e radar — plano de implementação

> **Para executores:** SUB-SKILL OBRIGATÓRIA: use superpowers:executing-plans (ou superpowers:subagent-driven-development) para executar tarefa por tarefa. Os passos usam checkbox (`- [ ]`).

**Objetivo:** cadastrar Técnicas de jiu-jitsu com Tipo e Confiança, anotar Finalizações sofridas e aplicadas e mostrar tudo num radar (geral por Tipo e por Técnica) numa tela nova aberta por "Mais".

**Arquitetura:** `tecnicas` vira uma lista nova em `DadosApp`. Duas unidades puras em `src/lib` (`jiujitsu` com as regras e `radar` com a geometria) levam todos os testes. O store só aplica o resultado delas, e a tela, a folha de edição e o SVG do radar são finos e verificados em aparelho.

**Stack:** Expo SDK 57, RN 0.86, expo-router, NativeWind, Zustand, react-native-mmkv, `react-native-svg` (já instalado), Vitest.

**Spec:** [docs/superpowers/specs/2026-11-30-jiujitsu-tecnicas-design.md](../specs/2026-11-30-jiujitsu-tecnicas-design.md). Decisões: [ADR 0004](../../adr/0004-jiujitsu-confianca-atual-e-contagem-sem-datas.md) e a seção "Jiu-jitsu" do [GLOSSARY.md](../../../GLOSSARY.md).

## Global Constraints

- **Nunca rodar git** (nem `git status`) nem commitar. Onde um plano normal commitaria, o passo é "rodar a suíte completa"; as alterações ficam no working tree da `main`.
- Comentários com no máximo 2 linhas e só para o que o código não diz; JSDoc só em função exportada, 1 a 2 linhas.
- Sem teste unitário de repositório. Testes só de funções puras em `src/lib`; store, radar e telas são verificados em aparelho.
- Vitest e `tsc` pelo PowerShell (`npx vitest run`, `npx tsc --noEmit`); no Git Bash o Vitest falha ao carregar.
- Nunca ler, alterar ou expor `data/fintrack.json`. Nada é publicado online. Nenhuma dependência nova.
- `TipoTecnica = "guarda" | "passagem" | "contencao" | "raspagem" | "finalizacao"`; rótulos "Guarda", "Passagem", "Contenção", "Raspagem", "Finalização", nessa ordem.
- Confiança é inteiro de 0 a 10 (`CONFIANCA_MAXIMA = 10`); escala do radar fixa de 0 a 10; no máximo 10 pontas (`PONTAS_MAXIMAS`) e no mínimo 3 (`PONTAS_MINIMAS`).
- Nome único dentro do Tipo, comparado com `normalizarTexto` de `src/lib/mercado-produtos.ts` (ignora maiúsculas e acentos).
- Textos da interface: "Jiu-jitsu", "Nova técnica", "Fui finalizada", "Finalizei".

## Review Focus

- Backup antigo sem `tecnicas` abre sem erro; Técnica com id repetido, nome vazio, Tipo desconhecido ou Confiança fora de 0 a 10 ou não inteira é descartada; linha que cita Finalização inexistente ou de outro Tipo é descartada (Task 1).
- Finalização citada em alguma lista não pode ser excluída nem trocar de Tipo (`"em-uso"`), mas pode ser renomeada (Task 2).
- Radar sem Técnica no Tipo (valor 0 no Geral), com 2 Técnicas (sem radar), com 3 (desenha), com 11 ou mais (as 10 de maior Confiança, `truncado`) e com tudo em 0 (sem `NaN`) (Task 3).
- Nome com outra caixa ou acento no mesmo Tipo é duplicado; o mesmo nome em outro Tipo e a própria Técnica ao editar passam (Task 2).
- Mudar o Tipo para Finalização apaga as listas; mudar entre os outros Tipos as mantém; baixar uma linha até 0 a remove (Task 2).

---

### Task 1: Tipos, constantes e backup

**Files:**
- Modify: `src/types/index.ts`, `src/lib/storage.ts`, `src/lib/backup.ts`
- Create: `src/lib/jiujitsu.ts` (só constantes e `confiancaValida`)
- Test: `src/lib/jiujitsu.test.ts` (novo), `src/lib/backup.test.ts`, `src/lib/metas-predefinidas.test.ts` (só a fixture, linha 33)

**Interfaces:**
- Produces:
  - em `src/types/index.ts`: `TipoTecnica`; `LinhaFinalizacao { finalizacaoId: string; vezes: number }`; `Tecnica { id: string; nome: string; tipo: TipoTecnica; confianca: number; finalizacoesSofridas?: LinhaFinalizacao[]; finalizacoesAplicadas?: LinhaFinalizacao[] }`; `EntradaTecnica = Omit<Tecnica, "id">`; `DadosApp.tecnicas: Tecnica[]`;
  - em `src/lib/jiujitsu.ts`: `TIPOS_TECNICA: readonly TipoTecnica[]` (na ordem dos chips); `ROTULOS_TIPO_TECNICA: Record<TipoTecnica, string>`; `CONFIANCA_MAXIMA = 10`; `PONTAS_MAXIMAS = 10`; `PONTAS_MINIMAS = 3`; `confiancaValida(valor: unknown): valor is number` (inteiro de 0 a 10).

- [ ] **Step 1: Testes que falham**
  - `jiujitsu.test.ts`: `TIPOS_TECNICA` é `["guarda","passagem","contencao","raspagem","finalizacao"]` e `ROTULOS_TIPO_TECNICA.contencao` é `"Contenção"`. `confiancaValida` é `true` para `0`, `5` e `10`, e `false` para `-1`, `11`, `7.5`, `"7"`, `NaN` e `null`.
  - `backup.test.ts`, "backup sem tecnicas ganha lista vazia": `parseBackup('{"transacoes": []}')!.tecnicas` é `[]`.
  - `backup.test.ts`, "técnica inválida é descartada": entrada `[{id:"g1",nome:"  Guarda fechada ",tipo:"guarda",confianca:7}, {id:"a",nome:"  ",tipo:"guarda",confianca:5}, {id:"b",nome:"B",tipo:"voo",confianca:5}, {id:"c",nome:"C",tipo:"guarda",confianca:11}, {id:"d",nome:"D",tipo:"guarda",confianca:7.5}, {nome:"E",tipo:"guarda",confianca:1}, {id:"g1",nome:"Repetida",tipo:"guarda",confianca:2}]` resulta em `[{id:"g1",nome:"Guarda fechada",tipo:"guarda",confianca:7}]`.
  - `backup.test.ts`, "linhas de finalização inválidas são descartadas e repetidas são somadas": `tri` (finalizacao, 6, com `finalizacoesSofridas:[{finalizacaoId:"tri",vezes:1}]`) e `gf` (guarda, 7) com `finalizacoesSofridas:[{finalizacaoId:"tri",vezes:2},{finalizacaoId:"tri",vezes:1},{finalizacaoId:"nao",vezes:3},{finalizacaoId:"gf",vezes:1},{finalizacaoId:"tri",vezes:0}]` e `finalizacoesAplicadas:[{finalizacaoId:"tri",vezes:2.5}]`. Resultado: `tri` é `{id:"tri",nome:"Triângulo",tipo:"finalizacao",confianca:6}` sem as chaves de lista; `gf.finalizacoesSofridas` é `[{finalizacaoId:"tri",vezes:3}]` e `"finalizacoesAplicadas" in gf` é `false`.
- [ ] **Step 2: Rodar `npx vitest run src/lib/jiujitsu.test.ts src/lib/backup.test.ts` e ver os novos falharem.**
- [ ] **Step 3: Implementar.** Tipos e constantes como acima. `criarDadosNovos` em `storage.ts` e a fixture de `metas-predefinidas.test.ts` ganham `tecnicas: []`. Em `backup.ts`, `normalizarTecnicas(bruto: unknown): Tecnica[]` em dois passos: (1) mantém só Técnicas com `id` texto não repetido, `nome` não vazio depois do `trim` (guardado já aparado), Tipo de `TIPOS_TECNICA` e `confiancaValida`; (2) refaz as listas: só em Técnica que não é Finalização, só linhas com `finalizacaoId` de uma Técnica do Tipo `finalizacao` já mantida e `vezes` inteiro maior ou igual a 1, somando as repetidas e omitindo a chave quando a lista fica vazia. `parseBackup` devolve `tecnicas: normalizarTecnicas(bruto.tecnicas)`.
- [ ] **Step 4: Rodar `npx tsc --noEmit` e `npx vitest run`; tudo verde.**

### Task 2: Regras de Técnicas e Finalizações

**Files:**
- Modify: `src/lib/jiujitsu.ts`
- Test: `src/lib/jiujitsu.test.ts`

**Interfaces:**
- Consumes: tipos e constantes da Task 1; `normalizarTexto` de `src/lib/mercado-produtos.ts`.
- Produces (todas exportadas):
  - `nomeDuplicado(tecnicas: Tecnica[], tipo: TipoTecnica, nome: string, ignorarId?: string): boolean`;
  - `tecnicasDoTipo(tecnicas: Tecnica[], tipo: TipoTecnica): Tecnica[]` (ordem alfabética pelo nome normalizado);
  - `somarLinha(lista: LinhaFinalizacao[] | undefined, finalizacaoId: string, delta: number): LinhaFinalizacao[]` (soma `delta` na linha, cria com `delta` se não existir e `delta > 0`, remove quando o total chega a 0 ou menos);
  - `usosDaFinalizacao(tecnicas: Tecnica[], finalizacaoId: string): number` (linhas nas duas listas de todas as Técnicas);
  - `totaisDaFinalizacao(tecnicas: Tecnica[], finalizacaoId: string): { aplicada: number; sofrida: number }`;
  - `trocaApagaListas(tecnica: Tecnica, novoTipo: TipoTecnica): boolean` (verdadeiro só se `novoTipo` é `finalizacao` e a Técnica tem alguma linha);
  - `incluirTecnica(tecnicas: Tecnica[], entrada: EntradaTecnica, id: string): Tecnica[] | "duplicado"`;
  - `substituirTecnica(tecnicas: Tecnica[], id: string, entrada: EntradaTecnica): Tecnica[] | "duplicado" | "em-uso"`;
  - `removerTecnica(tecnicas: Tecnica[], id: string): Tecnica[] | "em-uso"`.

- [ ] **Step 1: Testes que falham em `jiujitsu.test.ts`**
  - Fixture: `tri` "Triângulo" e `kim` "Kimura" (finalizacao); `gf` "Guarda fechada" (guarda) com `finalizacoesSofridas:[{finalizacaoId:"tri",vezes:2}]` e `finalizacoesAplicadas:[{finalizacaoId:"tri",vezes:1},{finalizacaoId:"kim",vezes:4}]`; `pa` "Passagem de joelho" (passagem) com `finalizacoesAplicadas:[{finalizacaoId:"tri",vezes:1}]`; `a1` "Armlock" (guarda) e `a2` "Armlock" (finalizacao).
  - `nomeDuplicado`: `(t,"finalizacao","triangulo")` é `true`; `(t,"guarda","  TRIÂNGULO ")` é `false`; `(t,"finalizacao","Triângulo","tri")` é `false`; `(t,"guarda","armlock")` é `true`.
  - `tecnicasDoTipo` com "Zebra", "Árvore" e "berimbolo" em guarda devolve `["Árvore","berimbolo","Zebra"]`.
  - `somarLinha`: `(undefined,"tri",1)` → `[{finalizacaoId:"tri",vezes:1}]`; `([{tri,2}],"tri",1)` → vezes 3; `([{tri,1}],"tri",-1)` → `[]`; `([{tri,1},{kim,2}],"tri",-1)` → só `kim`; `([],"tri",-1)` → `[]`.
  - `usosDaFinalizacao`: `tri` 3, `kim` 1, `"nao"` 0. `totaisDaFinalizacao`: `tri` `{aplicada:2,sofrida:2}`, `kim` `{aplicada:4,sofrida:0}`.
  - `trocaApagaListas`: `(gf,"finalizacao")` é `true`; `(gf,"passagem")` é `false`; Técnica sem linhas para `"finalizacao"` é `false`.
  - `incluirTecnica`: `([], {nome:"  Triângulo ",tipo:"finalizacao",confianca:6}, "id1")` → `[{id:"id1",nome:"Triângulo",tipo:"finalizacao",confianca:6}]`; incluir "triangulo" de novo → `"duplicado"`; entrada `finalizacao` com `finalizacoesSofridas:[{finalizacaoId:"x",vezes:1}]` sai sem as chaves de lista; entrada de guarda com `finalizacoesSofridas: []` sai sem a chave.
  - `substituirTecnica`: renomear `gf` e mudar a Confiança altera só `gf`, mantendo a posição e as listas; `gf` → `"finalizacao"` perde as listas; `gf` → `"passagem"` as mantém; `tri` → `"guarda"` é `"em-uso"`; `tri` renomeada para "Triângulo fechado" mantendo `"finalizacao"` passa; `gf` → `"finalizacao"` com nome "triangulo" é `"duplicado"`; `gf` mantendo o próprio nome passa; id desconhecido devolve a lista inalterada.
  - `removerTecnica`: `tri` é `"em-uso"`; `gf` sai da lista; `kim` (citada em `gf`) é `"em-uso"`; `a2` ("Armlock" do Tipo Finalização, sem uso) sai da lista.
- [ ] **Step 2: Rodar `npx vitest run src/lib/jiujitsu.test.ts` e ver os novos falharem.**
- [ ] **Step 3: Implementar em `src/lib/jiujitsu.ts`** com as assinaturas acima. `incluirTecnica` e `substituirTecnica` aparam o nome, omitem listas vazias e nunca guardam listas em Técnica do Tipo Finalização.
- [ ] **Step 4: Rodar o arquivo de teste e `npx vitest run`; verde.**

### Task 3: Eixos e geometria do radar

**Files:**
- Modify: `src/lib/jiujitsu.ts`
- Create: `src/lib/radar.ts`
- Test: `src/lib/jiujitsu.test.ts`, `src/lib/radar.test.ts` (novo)

**Interfaces:**
- Consumes: Tasks 1 e 2.
- Produces (exportadas):
  - `interface EixoRadar { id: string; rotulo: string; valor: number }`;
  - `mediaPorTipo(tecnicas: Tecnica[]): Record<TipoTecnica, { media: number; quantidade: number }>` (média aritmética; Tipo sem Técnica vale `{ media: 0, quantidade: 0 }`);
  - `eixosGeral(tecnicas: Tecnica[]): EixoRadar[] | null` (5 eixos na ordem de `TIPOS_TECNICA`, `id` é o Tipo, `rotulo` é o rótulo do Tipo; `null` sem nenhuma Técnica);
  - `eixosDoTipo(tecnicas: Tecnica[], tipo: TipoTecnica): { eixos: EixoRadar[]; truncado: boolean } | null` (`null` com menos de `PONTAS_MINIMAS` Técnicas no Tipo; com mais de `PONTAS_MAXIMAS` entram as de maior Confiança, desempate pelo nome normalizado, e `truncado` é `true`; os eixos saem em ordem alfabética; `id`, `rotulo` e `valor` vêm de `id`, `nome` e `confianca`);
  - em `radar.ts`: `pontosDoRadar(valores: number[], maximo: number, raio: number): { x: number; y: number }[]` (centro na origem, primeiro eixo no topo, sentido horário; valor acima de `maximo` vira `maximo` e abaixo de 0 vira 0).

- [ ] **Step 1: Testes que falham**
  - `mediaPorTipo`: guarda com Confianças 7 e 8 dá `{media:7.5,quantidade:2}`; passagem sem Técnica dá `{media:0,quantidade:0}`; o resultado tem as 5 chaves.
  - `eixosGeral`: `[]` → `null`; com guarda 7 e 8 e finalizacao 6, os rótulos são `["Guarda","Passagem","Contenção","Raspagem","Finalização"]` e os valores `[7.5,0,0,0,6]`.
  - `eixosDoTipo`: 2 Técnicas de guarda → `null`; 3 Técnicas → 3 eixos em ordem alfabética, `truncado` `false`; 3 Técnicas todas com Confiança 0 → valores `[0,0,0]`; 11 Técnicas "T00" a "T10" com Confiança 0 a 10 → 10 eixos "T01" a "T10", `truncado` `true`; 11 Técnicas "T01" a "T11" todas com Confiança 5 → eixos "T01" a "T10".
  - `radar.test.ts` (com `toBeCloseTo`): `pontosDoRadar([10,10,10,10],10,100)` → `(0,-100),(100,0),(0,100),(-100,0)`; `([5,5,5,5],10,100)` → metade desses; `([10,10,10],10,100)` → `(0,-100),(86.6025,50),(-86.6025,50)`; `([15,0,0],10,100)[0]` → `(0,-100)`; `([-3,0,0],10,100)[0]` → `(0,0)`; `([0,0,0],10,100)` → três `(0,0)` sem `NaN`.
- [ ] **Step 2: Rodar `npx vitest run src/lib/jiujitsu.test.ts src/lib/radar.test.ts` e ver os novos falharem.**
- [ ] **Step 3: Implementar** as quatro funções com as assinaturas acima; ângulo do eixo `i` de `n` é `-90° + i * 360° / n`.
- [ ] **Step 4: Rodar `npx tsc --noEmit` e `npx vitest run`; verde.**

### Task 4: Ações no store

**Files:**
- Modify: `src/stores/useFinanceStore.ts`

**Interfaces:**
- Consumes: `incluirTecnica`, `substituirTecnica`, `removerTecnica` (Task 2); `EntradaTecnica` (Task 1); `gerarId` já importado.
- Produces: `FinanceState.adicionarTecnica(entrada: EntradaTecnica): Promise<"ok" | "duplicado">`; `editarTecnica(id: string, entrada: EntradaTecnica): Promise<"ok" | "duplicado" | "em-uso">`; `excluirTecnica(id: string): Promise<"ok" | "em-uso">`.

- [ ] **Step 1: Declarar as três ações em `FinanceState`** e criar `gravarJiujitsu(set, anterior: DadosApp, novo: Pick<DadosApp, "tecnicas">)` ao lado de `gravarCarro`, com o mesmo contrato: aplica no estado, salva e, se salvar falhar, volta ao estado anterior e relança.
- [ ] **Step 2: Implementar as ações** numa seção "Jiu-jitsu" depois de "Carro": sem `dados` devolvem `"ok"`; chamam a função pura correspondente; se o resultado for texto, devolvem esse texto sem gravar; senão gravam com `gravarJiujitsu` e devolvem `"ok"`.
- [ ] **Step 3: Rodar `npx tsc --noEmit` e `npx vitest run`; verde.** O store não tem teste unitário; o comportamento é conferido no aparelho (Task 6).

### Task 5: Radar em SVG e folha de edição

**Files:**
- Create: `src/components/jiujitsu/radar.tsx`, `src/components/jiujitsu/folha-tecnica.tsx`

**Interfaces:**
- Consumes: `EixoRadar`, `pontosDoRadar`, `CONFIANCA_MAXIMA`, `TIPOS_TECNICA`, `ROTULOS_TIPO_TECNICA`, `tecnicasDoTipo`, `somarLinha`, `totaisDaFinalizacao`, `usosDaFinalizacao`, `trocaApagaListas`; componentes `Chips`, `Campo`, `Botao`, `ModalFormulario`, `confirmar`; `useCores` de `src/tema.ts`.
- Produces: `Radar({ eixos }: { eixos: EixoRadar[] })`; `FolhaTecnica(props: { tecnica?: Tecnica; tipoInicial: TipoTecnica; tecnicas: Tecnica[]; onFechar: () => void; onSalvar: (entrada: EntradaTecnica) => Promise<"ok" | "duplicado" | "em-uso">; onExcluir?: () => Promise<"ok" | "em-uso"> })`.

- [ ] **Step 1: `Radar`** no padrão do `GraficoConsumo` (mede a largura com `onLayout`, usa `react-native-svg`): quadrado de lado `min(largura, 320)`, anéis de referência e eixos em `cores.borda`, polígono dos valores com `cores.marca` (preenchimento translúcido e contorno), rótulos em `cores.suave` com nomes longos abreviados com "…". A posição vem de `pontosDoRadar` com `CONFIANCA_MAXIMA` como máximo; os rótulos usam o mesmo cálculo com raio um pouco maior. Tocar numa ponta mostra "Nome · Confiança" abaixo, como no `GraficoConsumo`.
- [ ] **Step 2: `FolhaTecnica`** em `ModalFormulario`, no padrão da `FolhaCalibragem`:
  - Campos: Nome (`Campo`), Tipo (`Chips` com os 5 Tipos), Confiança de 0 a 10 com ajuste rápido (começa em 0 numa Técnica nova).
  - Para Tipos que não são Finalização: as duas seções "Fui finalizada" e "Finalizei", cada linha com o nome da Finalização, o número de vezes e botões mais e menos (via `somarLinha`), e "Adicionar finalização", que abre uma lista das Finalizações cadastradas (`tecnicasDoTipo(tecnicas, "finalizacao")`) e soma 1 na escolhida. Sem Finalização cadastrada, `Alert` com "Cadastre uma Técnica do tipo Finalização primeiro".
  - Ao editar uma Finalização: "Aplicada N vezes" e "Sofrida N vezes" (`totaisDaFinalizacao`), sem as listas.
  - Salvar: nome vazio mostra "Informe o nome da técnica." no campo; resposta `"duplicado"` mostra "Já existe uma técnica com esse nome neste tipo."; `"em-uso"` mostra `Alert` "Usada em N registros" (use "1 registro" no singular, N de `usosDaFinalizacao`). Trocar o Tipo para Finalização com linhas pede `confirmar` quando `trocaApagaListas` for verdadeiro.
  - Excluir (só ao editar): `confirmar`, depois `onExcluir`; `"em-uso"` mostra o mesmo `Alert`. Use a variante de perigo do `Botao` se existir; senão o `Pressable` com `text-despesa` de `app/carro.tsx`.
- [ ] **Step 3: Rodar `npx tsc --noEmit`; sem erros.** Os dois componentes não têm teste unitário.

### Task 6: Tela, rota, linha em Mais e verificação

**Files:**
- Create: `app/jiujitsu.tsx`
- Modify: `app/_layout.tsx`, `app/(tabs)/mais.tsx`

**Interfaces:**
- Consumes: `Radar`, `FolhaTecnica` (Task 5); `eixosGeral`, `eixosDoTipo`, `mediaPorTipo`, `tecnicasDoTipo`, `TIPOS_TECNICA`, `ROTULOS_TIPO_TECNICA`, `PONTAS_MINIMAS`, `PONTAS_MAXIMAS` (Tasks 1 a 3); `adicionarTecnica`, `editarTecnica`, `excluirTecnica` (Task 4); `Chips`, `Cartao`, `Botao`, `RolagemSegura`.

- [ ] **Step 1: `app/jiujitsu.tsx`** (export default `Jiujitsu`), no padrão de `app/carro.tsx`: estado local `aba: "geral" | TipoTecnica` (começa em `"geral"`), `Chips` com Geral e os 5 Tipos, e `useMemo` sobre `dados.tecnicas`.
  - **Geral:** `Radar` com `eixosGeral`; sem nenhuma Técnica, a mensagem "Escolha um tipo e toque em Nova técnica para começar." Abaixo, uma linha por Tipo com a média da Confiança (uma casa, vírgula) e o número de Técnicas.
  - **Um Tipo:** `Radar` com `eixosDoTipo`; com `null`, a mensagem "Cadastre pelo menos 3 técnicas deste tipo para ver o radar."; com `truncado`, o aviso "Mostrando as 10 de maior Confiança; veja todas na lista." Abaixo, todas as Técnicas do Tipo com a Confiança, o botão "Nova técnica" (abre a folha com `tipoInicial` igual ao chip) e, ao tocar numa Técnica, a folha de edição.
  - A folha recebe `tecnicas={dados.tecnicas}` e liga `onSalvar` e `onExcluir` às ações do store.
- [ ] **Step 2: `app/_layout.tsx`** ganha `<Stack.Screen name="jiujitsu" options={{ title: "Jiu-jitsu" }} />` depois de `carro`. **`app/(tabs)/mais.tsx`** ganha `<Linha texto="Jiu-jitsu" destino="/jiujitsu" icone="body-outline" />` depois de Carro.
- [ ] **Step 3: Rodar `npx tsc --noEmit` e `npx vitest run`; tudo verde.**
- [ ] **Step 4: Conferir no aparelho** (o build de desenvolvimento atual serve, não há módulo nativo novo): linha "Jiu-jitsu" em Mais abre a tela; criar 3 Finalizações e 3 Guardas e ver os dois radares; lançar "Fui finalizada" e "Finalizei" numa Guarda; ver os totais na Finalização; tentar excluir uma Finalização citada (bloqueia) e uma não citada (exclui); trocar o Tipo de uma Guarda com linhas para Finalização (pede confirmação); exportar e importar o backup (técnicas e listas voltam iguais); tema escuro legível.
