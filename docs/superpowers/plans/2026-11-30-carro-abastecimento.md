# Carro: abastecimento, consumo, calibragem e lembretes — plano de implementação

> **Para executores:** SUB-SKILL OBRIGATÓRIA: use superpowers:executing-plans (ou superpowers:subagent-driven-development) para executar tarefa por tarefa. Os passos usam checkbox (`- [ ]`).

**Objetivo:** anotar Litros e Km Rodados na Despesa de Combustível, mostrar Consumo e gráfico numa tela "Carro", registrar Calibragem e disparar Lembretes locais de pagar e calibrar.

**Arquitetura:** dois campos opcionais na `Transacao`, um registro `Calibragem` novo e três módulos puros em `src/lib` (`carro`, `grafico`, `lembretes`) com teste. As telas e o adaptador de notificações são finos e ficam sem teste unitário.

**Stack:** Expo SDK 57, RN 0.86, expo-router, NativeWind, Zustand, react-native-mmkv, Vitest, e as novas `react-native-svg` e `expo-notifications`.

**Spec:** [docs/superpowers/specs/2026-11-30-carro-abastecimento-design.md](../specs/2026-11-30-carro-abastecimento-design.md). Decisões: [ADR 0003](../../adr/0003-abastecimento-e-dado-anexado-a-despesa.md) e a seção "Carro" do [GLOSSARY.md](../../../GLOSSARY.md).

## Global Constraints

- **Nunca rodar git** (nem `git status`) nem commitar. Onde um plano normal commitaria, o passo é "rodar a suíte completa"; as alterações ficam no working tree da `main`.
- Comentários com no máximo 2 linhas e só para o que o código não diz; JSDoc só em função exportada, 1 a 2 linhas.
- Sem teste unitário de repositório (acesso a dados). Testes só de funções puras em `src/lib`.
- Vitest e `tsc` pelo PowerShell (`npx vitest run`, `npx tsc --noEmit`); no Git Bash o Vitest falha ao carregar.
- Nunca ler, alterar ou expor `data/fintrack.json`. Nada é publicado online.
- Texto da interface usa "Km" (não "KM"). Vírgula e ponto valem como o mesmo separador decimal; use sempre `parseValorMoeda`/`valorDigitado`.
- Combustível é identificado por `CATEGORIA_COMBUSTIVEL` (`src/lib/categorias-ids.ts`), nunca pelo nome.
- Cores: no Consumo, subiu é `text-receita` (verde) e desceu é `text-despesa` (vermelho), o inverso do Mercado.

## Review Focus

- Despesa de Combustível confirmada sem Litros ou sem Km não vira ponto, média nem NaN (Task 2).
- Editar "esta e as seguintes" nunca copia Litros e Km, e trocar a categoria para fora de Combustível os apaga da ocorrência editada e das seguintes (Task 3).
- Backup antigo sem `calibragens` nem campos novos de config abre sem erro, e valor inválido de Litros, Km, data ou PSI é descartado (Task 1).
- Lembrete cujo horário já passou hoje, ou cai exatamente em `agora`, não é agendado (Task 8).
- Litros e Km com vírgula ou ponto (`40,5` e `40.5`) são aceitos; `0` e texto são recusados (Task 3).

---

### Task 1: Tipos, dados novos e backup

**Files:**
- Modify: `src/types/index.ts`, `src/lib/storage.ts`, `src/lib/backup.ts`, `src/lib/datas.ts`, `src/lib/mercado-importacao.ts`
- Test: `src/lib/backup.test.ts`, `src/lib/metas-predefinidas.test.ts` (só a fixture)

**Interfaces:**
- Produces: `Calibragem { id: string; data: string; psi?: number }`; `Transacao.litros?: number`, `Transacao.kmRodados?: number`; `DadosApp.calibragens: Calibragem[]`; `Config.intervaloCalibragemDias?: number`, `Config.horaLembrete?: string` ("HH:MM"), `Config.lembretesAtivos?: boolean`; `dataExiste(texto: string): boolean` exportada de `src/lib/datas.ts`.

- [ ] **Step 1: Testes que falham em `backup.test.ts`**
  - "backup sem calibragens ganha lista vazia": `parseBackup('{"transacoes": []}').calibragens` é `[]`.
  - "calibragem inválida é descartada e PSI inválido é ignorado": `calibragens: [{id:"a",data:"2026-11-10",psi:32},{id:"b",data:"2026-02-31"},{id:"c",data:"2026-11-11",psi:-3},{id:"d"}]` resulta em `[{id:"a",data:"2026-11-10",psi:32},{id:"c",data:"2026-11-11"}]`.
  - "litros e kmRodados inválidos da transação são descartados": `transacoes: [{id:"t1",litros:40,kmRodados:480.5},{id:"t2",litros:"40",kmRodados:-1},{id:"t3",litros:0}]` mantém `litros` e `kmRodados` só em `t1`; em `t2` e `t3` a chave não existe (`"litros" in t` é falso).
  - "config do carro inválida volta ao padrão": `intervaloCalibragemDias: 0`, `horaLembrete: "25:99"`, `lembretesAtivos: "sim"` somem; `intervaloCalibragemDias: 20`, `horaLembrete: "07:30"`, `lembretesAtivos: false` são mantidos.
- [ ] **Step 2: Rodar `npx vitest run src/lib/backup.test.ts` e ver as 4 falharem.**
- [ ] **Step 3: Implementar.** Mover `dataExiste` de `mercado-importacao.ts` para `datas.ts` (exportada) e importar nos dois lugares. Em `backup.ts`: normalizar `calibragens` (id texto, data real, `psi` só se número finito > 0); normalizar cada transação mantendo `litros` e `kmRodados` só se número finito > 0 (as demais chaves ficam intactas); aceitar os três campos de config só se válidos (inteiro > 0, `^([01]\d|2[0-3]):[0-5]\d$`, booleano). Atualizar `criarDadosNovos` com `calibragens: []` e as fixtures de teste que montam `DadosApp`.
- [ ] **Step 4: Rodar `npx tsc --noEmit` e `npx vitest run`; tudo verde.**

### Task 2: Cálculos do carro

**Files:**
- Create: `src/lib/carro.ts`
- Test: `src/lib/carro.test.ts`

**Interfaces:**
- Consumes: `Transacao`, `Calibragem`, `Config` (Task 1); `adicionarDias`, `diasEntre` de `src/lib/datas-serie.ts`; `CATEGORIA_COMBUSTIVEL`.
- Produces (todas exportadas):
  - constantes `INTERVALO_CALIBRAGEM_PADRAO = 15`, `HORA_LEMBRETE_PADRAO = "09:00"`, `LIMITE_ESTAVEL_CONSUMO = 1`, `PONTOS_GRAFICO = 12`, `JANELA_MEDIA = 5`;
  - `ehDespesaDeCombustivel(t: Pick<Transacao, "tipo" | "categoriaId">): boolean`;
  - `interface Abastecimento { transacaoId: string; data: string; valor: number; litros: number; kmRodados: number; consumo: number; precoPorLitro: number; custoPorKm: number }`;
  - `listarAbastecimentos(transacoes: Transacao[]): Abastecimento[]` (Despesa Confirmada de Combustível com `litros > 0` e `kmRodados > 0`, por data e depois `criadoEm`);
  - `mediaPonderada(a: Abastecimento[]): number | null` (soma de Km ÷ soma de Litros);
  - `type TendenciaConsumo = { tipo: "sem-base" } | { tipo: "subiu" | "desceu" | "estavel"; percentual: number; atual: number; anterior: number }` e `tendenciaConsumo(a: Abastecimento[]): TendenciaConsumo` (média dos últimos `JANELA_MEDIA` contra a média ponderada de todos os anteriores; sem anteriores, `sem-base`);
  - `interface ResumoCarro { ultimo: Abastecimento | null; mediaUltimos: number | null; tendencia: TendenciaConsumo; mediaGeral: number | null; grafico: Abastecimento[] }` e `resumirCarro(transacoes: Transacao[]): ResumoCarro` (`grafico` são os últimos `PONTOS_GRAFICO`);
  - `type StatusCalibragem = { tipo: "sem-registro" } | { tipo: "em-dia"; diasRestantes: number; vence: string } | { tipo: "atrasada"; diasAtraso: number; vence: string }` e `statusCalibragem(calibragens: Calibragem[], intervaloDias: number, hoje: string): StatusCalibragem`;
  - `configCarro(config: Config): { intervaloCalibragemDias: number; horaLembrete: string; lembretesAtivos: boolean }` aplicando os padrões.

- [ ] **Step 1: Testes que falham em `carro.test.ts`**
  - Fixture: Despesas de Combustível confirmadas `(2026-11-01, valor 200, 40 L, 480 km)` e `(2026-11-16, valor 220, 40 L, 440 km)`, mais uma não confirmada, uma sem Km, uma de outra categoria e uma Receita. `listarAbastecimentos` devolve só as duas: consumos 12 e 11, `precoPorLitro` 5 e 5,5, `custoPorKm` de `200/480` na primeira. `mediaPonderada` das duas = 11,5. Lista vazia → `null`.
  - Tendência: 1 abastecimento de 400 km/40 L (consumo 10) seguido de 5 de 480 km/40 L (12) → `subiu`, `percentual` 20, `atual` 12, `anterior` 10. Com os 5 últimos em média 10,05 contra anterior 10 → `estavel`; com média 9 contra anterior 10 → `desceu`; com 5 ou menos abastecimentos → `sem-base`.
  - `resumirCarro` com 14 abastecimentos: `grafico` tem 12, em ordem de data, e `mediaGeral` usa os 14. Sem nenhum: `ultimo` e médias `null`, `grafico` `[]`.
  - `statusCalibragem` com calibragens `2026-11-10` e `2026-11-20`, intervalo 15: hoje `2026-11-30` → `em-dia`, `diasRestantes` 5, `vence` `2026-12-05`; hoje `2026-12-05` → `em-dia` com 0; hoje `2026-12-10` → `atrasada`, `diasAtraso` 5; lista vazia → `sem-registro`.
  - `configCarro({} as Config)` → `{ 15, "09:00", true }`.
- [ ] **Step 2: Rodar `npx vitest run src/lib/carro.test.ts` e ver tudo falhar (módulo ausente).**
- [ ] **Step 3: Implementar `src/lib/carro.ts`** com as assinaturas acima; sem dependências além das citadas.
- [ ] **Step 4: Rodar o arquivo de teste e a suíte completa; verde.**

### Task 3: Validação e edição de série

**Files:**
- Modify: `src/lib/validacao.ts`, `src/lib/edicao-transacao.ts`
- Test: `src/lib/validacao.test.ts`, `src/lib/edicao-transacao.test.ts`

**Interfaces:**
- Consumes: `ehDespesaDeCombustivel` (Task 2); `DadosFormTransacao` já deriva de `Transacao` e passa a incluir `litros?` e `kmRodados?`.
- Produces: `validarTransacao` aceita `litros?: string` e `km?: string` e devolve os erros `litros` e `km`.

- [ ] **Step 1: Testes que falham**
  - `validacao.test.ts`: `litros: "40,5"` e `"40.5"` sem erro; `""` sem erro (campo opcional); `"abc"` e `"0"` dão `erros.litros === "Informe um valor válido"`; o mesmo para `km` com `"412,3"` válido e `"-1"` inválido.
  - `edicao-transacao.test.ts` (reaproveite as fixtures do arquivo): (a) `so_esta` numa ocorrência de série com `novo.litros = 40` e `novo.kmRodados = 480` grava os dois só nela, e as outras ocorrências ficam sem a chave; (b) `seguintes` com `novo.valor` diferente: cada seguinte mantém os próprios Litros e Km (um seguinte com `litros: 38` continua com 38) e a editada recebe os do `novo`; (c) `seguintes` trocando a categoria de Combustível para Transporte: a editada e todas as seguintes ficam sem `litros` e `kmRodados`; (d) edição de uma Transação `unica` para fora de Combustível também os remove.
- [ ] **Step 2: Rodar os dois arquivos e ver os novos testes falharem.**
- [ ] **Step 3: Implementar.** Em `validacao.ts`, validar `litros` e `km` quando não vazios com `valorDigitado` (`> 0`). Em `edicao-transacao.ts`, uma função interna que remove `litros` e `kmRodados` de qualquer `Transacao` que `ehDespesaDeCombustivel` negue, aplicada em `comoEditada` e no ramo "seguintes" de `propagarParaSeguintes`, que continua sem copiar Litros e Km do `novo` para as seguintes.
- [ ] **Step 4: Rodar os dois arquivos e a suíte completa; verde.**

### Task 4: Store — calibragens

**Files:**
- Modify: `src/stores/useFinanceStore.ts`

**Interfaces:**
- Consumes: `Calibragem`, `gerarId`, o padrão de gravação com reversão já usado em `adicionarTransacao`.
- Produces: `adicionarCalibragem(dados: { data: string; psi?: number }): Promise<void>` e `excluirCalibragem(id: string): Promise<void>`, ambas revertendo o estado se `salvar` falhar. `atualizarConfig` já serve para os campos novos de config.

- [ ] **Step 1: Declarar as duas ações em `FinanceState` e implementá-las no padrão de `adicionarTransacao`** (estado novo, `set`, `salvar`, reversão em caso de erro). Sem teste unitário (acesso a dados).
- [ ] **Step 2: Rodar `npx tsc --noEmit` e `npx vitest run`; verde.**

### Task 5: Formulário de transação e efetivar com Litros e Km

**Files:**
- Modify: `src/components/transacoes/formulario.tsx`, `app/(tabs)/transacoes.tsx`, `src/components/dashboard/proximas.tsx`
- Create: `src/components/carro/folha-combustivel.tsx`, `src/components/carro/use-efetivar.tsx`

**Interfaces:**
- Consumes: `ehDespesaDeCombustivel`, `validarTransacao` com `litros`/`km` (Tasks 2 e 3), `editarTransacao`, `ModalFormulario`, `Campo`, `valorDigitado`.
- Produces: `useEfetivar(): { efetivar: (t: Transacao) => void; folha: ReactNode }`. Se `t` é Despesa de Combustível sem Litros ou sem Km, abre a folha (Valor, Litros, Km; botões "Salvar" e "Pular"); senão efetiva direto com `editarTransacao(t.id, { confirmada: true })`. "Salvar" grava `{ confirmada: true, valor, litros, kmRodados }` (campo vazio fica fora); "Pular" grava só `{ confirmada: true }`. Erros de gravação usam o mesmo `Alert` das telas atuais.

- [ ] **Step 1: Formulário.** Com `ehDespesaDeCombustivel({ tipo, categoriaId })`, mostrar "Litros" e "Km" (`Campo` com `teclado="decimal-pad"`, opcionais, erros vindos de `validarTransacao`). Iniciar com os valores de `inicial` (vírgula como separador na exibição). No `onSalvar`, enviar `litros` e `kmRodados` convertidos só quando a categoria é Combustível, e `undefined` nos dois casos contrários.
- [ ] **Step 2: Criar a folha e o hook** conforme a interface acima; "Km" com esse texto em toda a interface.
- [ ] **Step 3: Trocar o `efetivar` local de `transacoes.tsx` e `proximas.tsx` pelo hook** e renderizar `folha` na tela.
- [ ] **Step 4: Rodar `npx tsc --noEmit` e `npx vitest run`; verde.** Verificação manual em aparelho fica para a Task 10.

### Task 6: Gráfico do Consumo

**Files:**
- Create: `src/lib/grafico.ts`, `src/components/carro/grafico-consumo.tsx`
- Test: `src/lib/grafico.test.ts`
- Modify: `package.json` (via `npx expo install react-native-svg`)

**Interfaces:**
- Produces: `escalarGrafico(valores: number[], media: number | null, largura: number, altura: number): { pontos: { x: number; y: number }[]; yMedia: number | null }` — x espaçado de `0` a `largura` (um ponto só fica em `largura/2`), y invertido, eixo de `min - 10%` a `max + 10%` da amplitude; amplitude zero usa `±0,5` em volta do valor. Componente `GraficoConsumo({ pontos, media })` com `pontos: { data: string; consumo: number; litros: number; kmRodados: number }[]`.

- [ ] **Step 1: Testes que falham em `grafico.test.ts`:** valores `[10, 12, 14]`, largura 300, altura 100, média 12 → `x` `0`, `150`, `300`; `y` ≈ `91,667`, `50`, `8,333`; `yMedia` `50`. Um valor só `[12]` → `x` 150, `y` 50. Valores iguais `[11, 11]` → `y` 50 nos dois. `media` `null` → `yMedia` `null`.
- [ ] **Step 2: Rodar o teste e ver falhar.**
- [ ] **Step 3: Implementar `grafico.ts`.**
- [ ] **Step 4: Rodar `npx expo install react-native-svg`** e conferir a versão escolhida para o SDK 57 em `package.json`.
- [ ] **Step 5: Implementar `GraficoConsumo`** com `react-native-svg`: polilinha com pontos, linha tracejada da média e toque num ponto mostrando data, km/L, Litros e Km. Cores pelo tema (`useCores`). Menos de 2 pontos mostra "Registre Litros e Km em pelo menos 2 abastecimentos para ver o gráfico."
- [ ] **Step 6: Rodar o teste novo e a suíte completa; verde.**

### Task 7: Tela Carro, calibragem e navegação

**Files:**
- Create: `app/carro.tsx`, `src/components/carro/folha-calibragem.tsx`
- Modify: `app/(tabs)/mais.tsx`, `app/_layout.tsx`

**Interfaces:**
- Consumes: `resumirCarro`, `statusCalibragem`, `configCarro` (Task 2), `GraficoConsumo` (Task 6), `adicionarCalibragem`, `excluirCalibragem` (Task 4), `formatarMoeda`, `formatarData`, `SeloVariacao` como referência visual (não reutilizar a lógica de cores do Mercado).

- [ ] **Step 1: Tela `app/carro.tsx`** (`RolagemSegura`, `Cartao`): último Consumo e média dos últimos 5 com seta (subiu verde, desceu vermelho, estável neutro), preço por litro e custo por km do último abastecimento, gráfico, e o cartão da Calibragem (dias restantes, "atrasada há N dias" ou "Registrar primeira calibragem"), botão "Registrar calibragem" e as 5 últimas com exclusão confirmada. Sem abastecimentos mostra uma mensagem explicando que Litros e Km se anotam na Despesa de Combustível.
- [ ] **Step 2: `FolhaCalibragem`** com `SeletorData` (padrão hoje) e PSI opcional (`valorDigitado`; vazio fica de fora).
- [ ] **Step 3: Linha "Carro" em `mais.tsx`** (ícone `car-outline`, destino `/carro`) e `<Stack.Screen name="carro" options={{ title: "Carro" }} />` em `_layout.tsx`.
- [ ] **Step 4: Rodar `npx tsc --noEmit` e `npx vitest run`; verde.**

### Task 8: Planejamento dos lembretes

**Files:**
- Create: `src/lib/lembretes.ts`
- Test: `src/lib/lembretes.test.ts`

**Interfaces:**
- Consumes: `configCarro`, `statusCalibragem` (Task 2), `adicionarDias`, `hojeISO`, `formatarMoeda`.
- Produces: `JANELA_DIAS_PAGAMENTO = 60`, `DIAS_CALIBRAGEM_ATRASADA = 14`, `MAX_LEMBRETES = 60`; `interface LembreteAgendado { id: string; quando: Date; titulo: string; corpo: string; destino: "/(tabs)/transacoes" | "/carro" }`; `planejarLembretes(dados: Pick<DadosApp, "transacoes" | "calibragens" | "config">, agora: Date): LembreteAgendado[]`, ordenado por `quando`.
- Regras: `lembretesAtivos` falso → `[]`. Pagamento: um lembrete por dia (`id` `pagar-AAAA-MM-DD`) com as Despesas **não confirmadas** de hoje até hoje + 60 dias, às `horaLembrete`; corpo traz a quantidade e o total. Calibragem: com registro, `id` `calibrar-AAAA-MM-DD`; em dia, um lembrete no dia do vencimento; atrasada, um por dia a partir de hoje por 14 dias. Só entra o que tem `quando > agora`. Corte em `MAX_LEMBRETES`, os mais próximos primeiro. Hora inválida cai em "09:00". Datas locais, com `new Date(ano, mes - 1, dia, h, m)`.

- [ ] **Step 1: Testes que falham em `lembretes.test.ts`** (use `agora = new Date(2026, 10, 30, 8, 0)` e `config` com os padrões):
  - duas Despesas não confirmadas em `2026-12-02` → 1 lembrete `pagar-2026-12-02`, às 09:00 locais, corpo com `"2 despesas"`; Receita, Despesa confirmada e Despesa a 61 dias não geram nada.
  - Despesa de hoje: com `agora` 10:00 não entra, com 08:00 entra, e com `agora` exatamente 09:00:00 não entra.
  - calibragem em dia: última `2026-11-20`, intervalo 15 → 1 lembrete `calibrar-2026-12-05`, destino `/carro`.
  - calibragem atrasada: `agora = new Date(2026, 11, 10, 8, 0)` → 14 lembretes de `2026-12-10` a `2026-12-23`; sem calibragens, nenhum.
  - `horaLembrete: "07:30"` é respeitada, `"25:99"` cai em 09:00, `lembretesAtivos: false` devolve `[]`.
  - corte: uma Despesa não confirmada por dia nos próximos 60 dias mais calibragem atrasada → exatamente 60 lembretes, em ordem crescente de `quando`.
- [ ] **Step 2: Rodar o arquivo e ver falhar.**
- [ ] **Step 3: Implementar `lembretes.ts`.**
- [ ] **Step 4: Rodar o arquivo e a suíte completa; verde.**

### Task 9: Notificações no aparelho e configurações

**Files:**
- Create: `src/lib/notificacoes.ts`
- Modify: `app/_layout.tsx`, `app/configuracoes.tsx`, `app.json`, `package.json` (via `npx expo install expo-notifications`)

**Interfaces:**
- Consumes: `planejarLembretes` (Task 8), `configCarro`, `atualizarConfig`, `useFinanceStore`.
- Produces: `iniciarLembretes(): () => void` (assina o store, com atraso de 1 s, e reagenda quando mudam `transacoes`, `calibragens` ou `config`; devolve a função de cancelar a assinatura); `reagendarLembretes(dados: DadosApp): Promise<void>` (cancela os agendados e agenda `planejarLembretes`); `permissaoLembretes(): Promise<"concedida" | "negada">`.

- [ ] **Step 1: Instalar** `npx expo install expo-notifications` e adicionar `"expo-notifications"` aos `plugins` do `app.json`. Conferir a API na versão instalada (`node_modules/expo-notifications`) antes de escrever o adaptador, em especial o gatilho por data e o canal Android.
- [ ] **Step 2: `notificacoes.ts`:** canal Android "Lembretes", `setNotificationHandler` para exibir em primeiro plano, pedir permissão na primeira chamada de `iniciarLembretes` e não agendar se negada, agendar cada `LembreteAgendado` com `data: { destino }`, e abrir `destino` com `router.push` ao tocar (incluindo o app aberto a partir da notificação).
- [ ] **Step 3: `_layout.tsx`:** chamar `iniciarLembretes()` num `useEffect` depois que `dados` existir, e limpar no retorno.
- [ ] **Step 4: Seção "Lembretes" em `configuracoes.tsx`:** chave `Switch` de `lembretesAtivos`, horário (`Campo`, valida `HH:MM`) e "Calibrar a cada (dias)" (inteiro > 0), gravando por `atualizarConfig`; se a permissão estiver negada, mostrar um aviso de texto. Erros de gravação com `Alert`.
- [ ] **Step 5: Rodar `npx tsc --noEmit` e `npx vitest run`; verde.**

### Task 10: Documentação e verificação final

**Files:**
- Create: `implementado/carro.md`

- [ ] **Step 1: Escrever `implementado/carro.md`** (curto, no formato dos demais arquivos de `implementado/`): o que existe, onde fica no código e o que só foi verificado em aparelho.
- [ ] **Step 2: Rodar `npx tsc --noEmit`, `npx vitest run` (suíte inteira) e `npx expo export --platform android` com a saída num diretório temporário; os três limpos.**
- [ ] **Step 3: Anotar para o usuário o que não foi verificado em aparelho:** campos no formulário e a folha ao efetivar, o gráfico e o toque nos pontos, a permissão e a chegada das notificações (inclusive com o app fechado), o toque na notificação abrindo a tela certa, o tema claro e escuro. Lembrar que é preciso um novo build EAS (`eas build --platform android --profile preview`) por causa das duas dependências nativas.
