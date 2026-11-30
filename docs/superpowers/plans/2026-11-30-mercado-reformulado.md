# Mercado reformulado Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refazer do zero o módulo Mercado do app Expo: registro de compras (presencial e iFood por JSON), Produtos próprios e Consulta de Preço que mostra se o preço subiu ou desceu.

**Architecture:** Toda a regra fica em funções puras de `src/lib/mercado-*.ts`, testadas com Vitest. O store Zustand só chama essas funções e grava. As telas são finas e usam os componentes já existentes (`Pagina`, `Cartao`, `Campo`, `Chips`, `Segmento`, `ModalFormulario`, `FolhaAcoes`).

**Tech Stack:** Expo SDK 57, React Native 0.86, expo-router 57, NativeWind v4, Zustand, react-native-mmkv, Vitest.

**Spec:** [docs/superpowers/specs/2026-11-30-mercado-reformulado-design.md](../specs/2026-11-30-mercado-reformulado-design.md). Vocabulário em [GLOSSARY.md](../../../GLOSSARY.md), decisão em [ADR 0002](../../adr/0002-produto-registro-proprio-e-preco-por-unidade-base.md).

## Global Constraints

- Nunca rodar comandos git nem commitar. As alterações ficam no working tree para o usuário revisar. Onde o fluxo normal teria "commit", o passo é "checkpoint": rodar `npx tsc --noEmit` e `npx vitest run`.
- Comentários com no máximo 2 linhas e só para o que não dá para entender lendo o código. JSDoc só em função exportada, curto.
- Testes só de funções puras em `src/lib`. Sem teste de repositório ou de acesso a dados, nem do store.
- `data/fintrack.json` é dado financeiro real: nunca ler, alterar ou expor.
- Nada é publicado online.
- Unidades de `Embalagem`: `g | kg | ml | L | un`. Peso, volume e unidade nunca se convertem entre si.
- Origem: `ifood | presencial | outra`. Faixa de "estável": variação absoluta menor que 1%.
- Subiu é vermelho (`text-despesa`), desceu é verde (`text-receita`), estável é `text-suave`.
- Datas em AAAA-MM-DD. Não usar `new Date("AAAA-MM-DD")` (lê como UTC); usar `hojeISO` de `src/lib/datas.ts` e `formatarData`/`formatarMoeda` de `src/lib/calculos.ts`.
- Ids com `gerarId()` de `src/lib/uuid.ts`.
- Textos de interface em português do Brasil.

## Review Focus

- JSON colado com cerca de código (` ```json `) ou texto antes e depois: a importação aceita, extraindo do primeiro `{` ao último `}` (Task 7).
- Número como texto com vírgula (`"4,50"`) no JSON: erro claro dizendo o campo, nada é gravado (Task 7).
- O mesmo Produto em duas linhas da mesma compra: um único ponto no histórico, com média ponderada (Task 5).
- Produto comprado em dimensões diferentes (kg e un): variação, menor e maior usam só pontos da dimensão da compra mais recente (Task 5).
- Excluir ou editar a única compra de um Produto o faz sumir; mesclar não deixa item apontando para o Produto absorvido (Task 4).
- Item com preço 0 (brinde) não entra no histórico, evitando divisão por zero na variação (Task 5).
- Rascunho salvo ilegível ou de versão antiga vira "sem rascunho", sem travar a tela (Task 6).

---

## File Structure

| Arquivo | Responsabilidade |
| --- | --- |
| `src/types/index.ts` (modificar) | Tipos novos do Mercado e `DadosApp` |
| `src/lib/backup.ts` (modificar) | Normalizar Mercado novo e descartar o legado |
| `src/lib/storage.ts` (modificar) | Defaults novos e chave do rascunho |
| `src/lib/calculos-mercado.ts` (excluir) | Substituído pelos arquivos abaixo |
| `src/lib/mercado-precos.ts` (criar) | Unidades, subtotal, total, Preço por Unidade Base |
| `src/lib/mercado-produtos.ts` (criar) | Identidade, busca, sugestão, renomear, mesclar |
| `src/lib/mercado-compras.ts` (criar) | Registrar, substituir e remover compras mantendo os Produtos coerentes |
| `src/lib/mercado-consulta.ts` (criar) | Histórico, variação, agrupamento por nome, marca mais barata |
| `src/lib/mercado-rascunho.ts` (criar) | Rascunho da Nova compra e conversão do formulário |
| `src/lib/mercado-importacao.ts` (criar) | Ler JSON, conferência, instruções para a IA |
| `src/stores/useFinanceStore.ts` (modificar) | Ações novas do Mercado |
| `app/(tabs)/_layout.tsx`, `app/(tabs)/mais.tsx`, `app/_layout.tsx` (modificar) | Aba Mercado no lugar de Contas |
| `app/(tabs)/contas.tsx` → `app/contas.tsx` (mover) | Contas vira tela de pilha |
| `app/(tabs)/mercado.tsx`, `app/mercado/*.tsx` (criar) | Telas |
| `src/components/mercado/*.tsx` (criar) | Componentes das telas |

---

### Task 1: Tipos, backup e descarte do Mercado antigo

**Files:**
- Modify: `src/types/index.ts:111-149`
- Modify: `src/lib/backup.ts:57-61`, `src/lib/storage.ts:18-19`
- Modify: `src/stores/useFinanceStore.ts` (remover tudo do Mercado antigo: imports de `calculos-mercado`, ações das linhas 70-78 e 835-945, bloco de `inicializar` das linhas 158-184)
- Delete: `src/lib/calculos-mercado.ts`
- Test: `src/lib/backup.test.ts`

**Interfaces:**
- Produces (em `src/types/index.ts`):
  - `type OrigemCompra = "ifood" | "presencial" | "outra"`
  - `interface ProdutoMercado { id: string; nome: string; marca?: string }`
  - `interface Embalagem { valor: number; unidade: UnidadeMedida }`
  - `interface ItemMercado { id: string; produtoId: string; embalagem: Embalagem; quantidade: number; precoPorEmbalagem: number }`
  - `interface AjusteCompra { descricao: string; valor: number }`
  - `interface CompraMercado { id: string; data: string; origem: OrigemCompra; itens: ItemMercado[]; taxas: AjusteCompra[]; descontos: AjusteCompra[]; observacoes?: string; criadoEm: string }`
  - `interface LinhaEntradaMercado { nome: string; marca?: string; embalagem: Embalagem; quantidade: number; precoPorEmbalagem: number }`
  - `interface EntradaCompraMercado { data: string; origem: OrigemCompra; linhas: LinhaEntradaMercado[]; taxas: AjusteCompra[]; descontos: AjusteCompra[]; observacoes?: string }`
  - `DadosApp` troca `catalogoMercado` por `produtosMercado: ProdutoMercado[]`; `comprasMercado: CompraMercado[]` continua.
  - `CatalogoItemMercado` deixa de existir; `UnidadeMedida` permanece.

- [ ] **Step 1: Atualizar `src/lib/backup.test.ts`**

Trocar a asserção de `catalogoMercado` por `expect(d!.produtosMercado).toEqual([])` no teste de campos vazios e substituir o teste "compra de mercado sem itens ganha lista vazia" por estes (mesmo `describe`):

```ts
it("descarta compra de mercado no formato antigo (itens sem produtoId)", () => {
  const d = parseBackup('{"transacoes": [], "comprasMercado": [{"id":"x","data":"2026-01-01","itens":[{"id":"i","nome":"Leite","unidade":"un","precoUnitario":5,"quantidade":1}]}], "catalogoMercado": [{"nomeNormalizado":"leite"}]}');
  expect(d!.comprasMercado).toEqual([]);
  expect(d!.produtosMercado).toEqual([]);
  expect("catalogoMercado" in d!).toBe(false);
});
it("compra nova ganha taxas, descontos e origem padrão", () => {
  const d = parseBackup('{"transacoes": [], "comprasMercado": [{"id":"x","data":"2026-01-01","itens":[{"id":"i","produtoId":"p","embalagem":{"valor":1,"unidade":"kg"},"quantidade":1,"precoPorEmbalagem":5}]}]}');
  expect(d!.comprasMercado[0].taxas).toEqual([]);
  expect(d!.comprasMercado[0].descontos).toEqual([]);
  expect(d!.comprasMercado[0].origem).toBe("outra");
});
it("mantém compra nova sem itens como lista vazia", () => {
  const d = parseBackup('{"transacoes": [], "comprasMercado": [{"id":"x","itens":[]}]}');
  expect(d!.comprasMercado).toEqual([]);
});
```

(A última regra: compra sem nenhum item é descartada, pois não há como saber se é legada.)

- [ ] **Step 2: Rodar `npx vitest run src/lib/backup.test.ts`**

Expected: FAIL (propriedade `produtosMercado` inexistente).

- [ ] **Step 3: Aplicar os tipos e implementar em `src/lib/backup.ts`**

Em `parseBackup`, `produtosMercado: lista(bruto.produtosMercado)`; `comprasMercado` passa por uma função local `normalizarCompra(c)` que devolve `null` quando `itens` não é array, está vazio ou algum item não tem `produtoId` string e `embalagem` objeto; senão devolve a compra com `taxas`/`descontos` como arrays (padrão `[]`) e `origem` válida (padrão `"outra"`). Filtrar os `null`. Remover `catalogoMercado`. Em `src/lib/storage.ts`, `criarDadosNovos` usa `produtosMercado: []`.

- [ ] **Step 4: Limpar o store e excluir `src/lib/calculos-mercado.ts`**

Remover do store tudo que referencia as funções, tipos e ações do Mercado antigo (as ações novas entram na Task 4). Nenhum outro arquivo importa `calculos-mercado` (conferir com Grep antes de excluir).

- [ ] **Step 5: Verificar**

Run: `npx vitest run src/lib/backup.test.ts` → PASS. Run: `npx tsc --noEmit` → sem erros.

- [ ] **Step 6: Checkpoint** (sem commit): `npx vitest run` completo verde.

---

### Task 2: Preços e unidades

**Files:**
- Create: `src/lib/mercado-precos.ts`
- Test: `src/lib/mercado-precos.test.ts`

**Interfaces:**
- Consumes: `Embalagem`, `ItemMercado`, `CompraMercado`, `UnidadeMedida` (Task 1).
- Produces:
  - `type Dimensao = "contagem" | "massa" | "volume"`
  - `dimensaoDaUnidade(unidade: UnidadeMedida): Dimensao`
  - `unidadeBaseDaDimensao(dimensao: Dimensao): UnidadeMedida` (`un`, `kg`, `L`)
  - `quantidadeNaBase(item: Pick<ItemMercado, "embalagem" | "quantidade">): number` (embalagem × quantidade, na unidade base)
  - `calcularSubtotalItem(item: Pick<ItemMercado, "quantidade" | "precoPorEmbalagem">): number`
  - `calcularPrecoPorUnidadeBase(item: Pick<ItemMercado, "embalagem" | "precoPorEmbalagem">): number | null` (`null` se a embalagem na base for ≤ 0)
  - `calcularTotalCompra(compra: Pick<CompraMercado, "itens" | "taxas" | "descontos">): number`

- [ ] **Step 1: Escrever `mercado-precos.test.ts`**

```ts
it("preço por unidade base de 200 g a 4,50 é 22,50 por kg", () => {
  expect(calcularPrecoPorUnidadeBase({ embalagem: { valor: 200, unidade: "g" }, precoPorEmbalagem: 4.5 })).toBeCloseTo(22.5, 6);
});
it("pesado: 1,234 kg a 8,17 dá 6,6207 por kg", () => {
  expect(calcularPrecoPorUnidadeBase({ embalagem: { valor: 1.234, unidade: "kg" }, precoPorEmbalagem: 8.17 })).toBeCloseTo(6.6207, 3);
});
it("350 ml a 7 dá 20 por L", () => { /* idem, esperado 20 */ });
it("12 un a 18 dá 1,5 por un", () => { /* idem, esperado 1.5 */ });
it("embalagem de valor 0 devolve null", () => { /* esperado null */ });
it("subtotal de 2 embalagens a 4,50 é 9", () => {
  expect(calcularSubtotalItem({ quantidade: 2, precoPorEmbalagem: 4.5 })).toBe(9);
});
it("total soma itens e taxas e subtrai descontos", () => {
  // itens: 2×4,50 e 1×8,17; taxas [{ descricao: "Entrega", valor: 6.99 }]; descontos [{ descricao: "Cupom", valor: 5 }]
  // esperado toBeCloseTo(19.16, 2)
});
it("dimensões: ml é volume com base L; g é massa com base kg; un é contagem", () => { /* 3 asserções */ });
```

- [ ] **Step 2: Rodar `npx vitest run src/lib/mercado-precos.test.ts`** → FAIL (módulo inexistente).

- [ ] **Step 3: Implementar `src/lib/mercado-precos.ts`**

Tabela de fator para a base por unidade (`g` 0,001; `kg` 1; `ml` 0,001; `L` 1; `un` 1), no mesmo estilo do antigo `calculos-mercado.ts`.

- [ ] **Step 4: Rodar o teste** → PASS. Rodar `npx tsc --noEmit`.

- [ ] **Step 5: Checkpoint** (sem commit).

---

### Task 3: Identidade e manutenção de Produtos

**Files:**
- Create: `src/lib/mercado-produtos.ts`
- Test: `src/lib/mercado-produtos.test.ts`

**Interfaces:**
- Consumes: `ProdutoMercado`, `ItemMercado`, `CompraMercado`, `Embalagem`, `LinhaEntradaMercado` (Task 1).
- Produces:
  - `normalizarTexto(texto: string): string` (trim, espaços repetidos viram um, minúsculas, sem acentos)
  - `chaveNome(nome: string): string`
  - `chaveProduto(nome: string, marca?: string): string` (`nome|marca` normalizados; marca vazia ou ausente é igual)
  - `resolverProdutos(produtos: ProdutoMercado[], linhas: LinhaEntradaMercado[], novoId: () => string): { produtos: ProdutoMercado[]; itens: ItemMercado[] }` (reaproveita Produto de mesma chave, cria os que faltam; o nome e a marca gravados são os digitados com trim)
  - `renomearProduto(produtos: ProdutoMercado[], id: string, nome: string, marca?: string): ProdutoMercado[] | "duplicado"` (`"duplicado"` se outro Produto já tem a chave)
  - `mesclarProdutos(produtos: ProdutoMercado[], compras: CompraMercado[], manterId: string, absorverId: string): { produtos: ProdutoMercado[]; compras: CompraMercado[] }`
  - `removerProdutosSemCompra(produtos: ProdutoMercado[], compras: CompraMercado[]): ProdutoMercado[]`
  - `buscarProdutos(produtos: ProdutoMercado[], texto: string, limite?: number): ProdutoMercado[]` (contém o texto normalizado no nome; os que começam com ele vêm primeiro; depois ordem alfabética `pt-BR`; `limite` padrão 8; texto vazio devolve `[]`)
  - `sugerirProdutosParecidos(produtos: ProdutoMercado[], nome: string): ProdutoMercado[]` (nome de chave diferente em que um contém o outro, com pelo menos 3 caracteres)
  - `ultimaEmbalagem(produtoId: string, compras: CompraMercado[]): Embalagem | null` (item mais recente por `data`, desempate por `criadoEm`)

- [ ] **Step 1: Escrever `mercado-produtos.test.ts`**

```ts
it("normaliza espaços, caixa e acentos", () => {
  expect(normalizarTexto("  Café   Preto ")).toBe("cafe preto");
});
it("Café Três Corações é o mesmo Produto que cafe tres coracoes", () => {
  expect(chaveProduto("Café", "Três Corações")).toBe(chaveProduto("cafe", "tres coracoes"));
});
it("marca vazia e marca ausente têm a mesma chave", () => {
  expect(chaveProduto("Arroz", "")).toBe(chaveProduto("Arroz", undefined));
});
it("resolverProdutos reaproveita o existente e cria o novo", () => {
  // produtos: [{ id: "p1", nome: "Café", marca: "Pilão" }]
  // linhas: "cafe"/"pilao" e "Leite"/"Italac"; novoId sequencial "n1","n2",...
  // esperado: 2 produtos no total, 1º item com produtoId "p1", 2º com produtoId do novo; nome gravado "Leite"
});
it("renomear para a chave de outro Produto devolve 'duplicado'", () => { /* ... */ });
it("renomear mantém o id e troca nome e marca", () => { /* ... */ });
it("mesclar aponta os itens do absorvido para o mantido e remove o absorvido", () => {
  // 2 compras, cada uma com item de um dos dois produtos; depois: nenhum item com absorverId, produtos tem só o mantido
});
it("removerProdutosSemCompra tira o Produto que nenhuma compra usa", () => { /* ... */ });
it("buscar: prefixo antes de contido, texto vazio devolve []", () => {
  // produtos "Creme de leite", "Leite condensado", "Leite integral"; busca "leite" → "Leite condensado", "Leite integral", "Creme de leite"
});
it("sugere parecido quando um nome contém o outro e ignora o mesmo nome", () => {
  // existente "Creme de leite Mococa"; nome "Creme de leite" → sugere; existente "Creme de leite" e nome "Creme de leite" → não sugere
});
it("ultimaEmbalagem pega a do item da compra mais recente", () => { /* 2 compras; esperado a da data maior; sem compra → null */ });
```

- [ ] **Step 2: Rodar o teste** → FAIL.

- [ ] **Step 3: Implementar `src/lib/mercado-produtos.ts`**

Normalização com `normalize("NFD")` removendo `̀-ͯ`. Todas as funções devolvem cópias, sem mutar a entrada.

- [ ] **Step 4: Rodar o teste** → PASS; `npx tsc --noEmit`.

- [ ] **Step 5: Checkpoint** (sem commit).

---

### Task 4: Registro de compras e ações do store

**Files:**
- Create: `src/lib/mercado-compras.ts`
- Test: `src/lib/mercado-compras.test.ts`
- Modify: `src/stores/useFinanceStore.ts` (interface `FinanceState` e implementação, na seção Mercado)

**Interfaces:**
- Consumes: `resolverProdutos`, `removerProdutosSemCompra`, `renomearProduto`, `mesclarProdutos` (Task 3); tipos da Task 1.
- Produces (puras, em `mercado-compras.ts`):
  - `type EstadoMercado = Pick<DadosApp, "produtosMercado" | "comprasMercado">`
  - `registrarCompra(estado: EstadoMercado, entrada: EntradaCompraMercado, ids: { novoId: () => string; agora: string }): EstadoMercado`
  - `substituirCompra(estado: EstadoMercado, compraId: string, entrada: EntradaCompraMercado, novoId: () => string): EstadoMercado` (mantém `id` e `criadoEm`; remove Produtos que ficaram sem compra)
  - `removerCompra(estado: EstadoMercado, compraId: string): EstadoMercado` (remove Produtos sem compra)
  - `compraParaEntrada(compra: CompraMercado, produtos: ProdutoMercado[]): EntradaCompraMercado` (para pré-preencher a edição; item cujo Produto não existe é descartado)
- Produces (store): `salvarCompraMercado(entrada: EntradaCompraMercado): Promise<void>`, `atualizarCompraMercado(id: string, entrada: EntradaCompraMercado): Promise<void>`, `excluirCompraMercado(id: string): Promise<void>`, `renomearProdutoMercado(id: string, nome: string, marca?: string): Promise<"ok" | "duplicado">`, `mesclarProdutosMercado(manterId: string, absorverId: string): Promise<void>`.

- [ ] **Step 1: Escrever `mercado-compras.test.ts`**

```ts
it("registrarCompra cria Produtos novos, gera ids e guarda criadoEm", () => { /* estado vazio, 2 linhas → 2 produtos, compra com 2 itens, criadoEm === agora */ });
it("registrar duas compras do mesmo Produto não duplica o Produto", () => { /* ... */ });
it("substituirCompra troca os itens e remove o Produto que ficou sem compra", () => { /* compra A usa p1; substitui por entrada que usa outro → p1 some, id e criadoEm da compra preservados */ });
it("removerCompra remove a única compra do Produto e o Produto some", () => { /* ... */ });
it("removerCompra mantém o Produto que ainda tem outra compra", () => { /* ... */ });
it("compraParaEntrada devolve nome, marca e embalagem de cada item", () => { /* ... */ });
```

- [ ] **Step 2: Rodar o teste** → FAIL.

- [ ] **Step 3: Implementar `mercado-compras.ts`** e, no store, as 5 ações: cada uma lê `get().dados`, aplica a função pura, chama `salvar` (o helper já existente no arquivo) e `set({ dados: { ...dados, ...novoEstado } })`, no mesmo padrão das ações atuais (ex.: `adicionarMeta`). `renomearProdutoMercado` devolve `"duplicado"` sem gravar quando `renomearProduto` devolve isso.

- [ ] **Step 4: Rodar** `npx vitest run src/lib/mercado-compras.test.ts` → PASS; `npx tsc --noEmit`.

- [ ] **Step 5: Checkpoint** (sem commit).

---

### Task 5: Consulta de Preço (histórico, variação, agrupamento)

**Files:**
- Create: `src/lib/mercado-consulta.ts`
- Test: `src/lib/mercado-consulta.test.ts`

**Interfaces:**
- Consumes: `calcularPrecoPorUnidadeBase`, `calcularSubtotalItem`, `quantidadeNaBase`, `dimensaoDaUnidade`, `unidadeBaseDaDimensao` (Task 2); `chaveNome` (Task 3).
- Produces:
  - `const LIMITE_ESTAVEL_PERCENTUAL = 1`
  - `type FiltroOrigem = OrigemCompra | "todas"`
  - `interface PontoPreco { compraId: string; data: string; origem: OrigemCompra; dimensao: Dimensao; precoPorUnidadeBase: number }`
  - `type VariacaoPreco = { tipo: "primeira" } | { tipo: "subiu" | "desceu" | "estavel"; atual: number; anterior: number; diferenca: number; percentual: number; dataAnterior: string }`
  - `interface ResumoProduto { produto: ProdutoMercado; unidadeBase: UnidadeMedida; ultimo: PontoPreco; variacao: VariacaoPreco; menor: number; maior: number; pontos: PontoPreco[] }`
  - `interface ResumoNome { chave: string; nome: string; marcas: ResumoProduto[]; maisBarata: ResumoProduto | null; ultimaData: string }`
  - `pontosDoProduto(produtoId: string, compras: CompraMercado[]): PontoPreco[]` (ordem crescente por `data`, desempate `criadoEm`; um ponto por compra, média ponderada = soma dos subtotais ÷ soma das quantidades na base; ignora ponto de preço ≤ 0)
  - `calcularVariacao(pontos: PontoPreco[]): VariacaoPreco` (o último ponto contra o anterior **da mesma origem e mesma dimensão**; `percentual` é assinado; menor que `LIMITE_ESTAVEL_PERCENTUAL` em módulo é `estavel`)
  - `resumirProduto(produto: ProdutoMercado, compras: CompraMercado[], filtro: FiltroOrigem): ResumoProduto | null` (aplica o filtro de origem antes; `menor`, `maior` e `variacao` só com pontos da dimensão do último; `null` sem pontos)
  - `consultarPrecos(produtos: ProdutoMercado[], compras: CompraMercado[], filtro: FiltroOrigem, busca: string): ResumoNome[]` (agrupa por `chaveNome`; `nome` é o do Produto comprado mais recentemente; ordena por `ultimaData` decrescente; `busca` por `normalizarTexto` contido no nome; `maisBarata` só com 2 ou mais marcas de mesma dimensão do último ponto geral, pelo menor `ultimo.precoPorUnidadeBase`; Produto sem pontos não aparece)
  - `ultimoPorOrigem(produtoId: string, compras: CompraMercado[]): Partial<Record<OrigemCompra, PontoPreco>>`

- [ ] **Step 1: Escrever `mercado-consulta.test.ts`**

Cenário base: Produto `p1` "Café"/"Pilão", embalagem 500 g, quantidade 1.

```ts
it("subiu: 40/kg em 01/10 e 44/kg em 01/11 na mesma origem dá +10%", () => {
  // compras presenciais a 20 e a 22; variacao.tipo "subiu", percentual toBeCloseTo(10), diferenca toBeCloseTo(4), dataAnterior "2026-10-01"
});
it("desceu quando o preço cai e estável quando varia menos de 1%", () => { /* 40 → 36 desceu; 40 → 40.2 estavel */ });
it("primeira compra não tem seta", () => { /* um ponto → { tipo: "primeira" } */ });
it("iFood depois de duas presenciais não compara com presencial", () => {
  // presencial 40, presencial 44, ifood 52; filtro "todas": variacao.tipo "primeira";
  // filtro "presencial": subiu +10%; ultimoPorOrigem tem presencial 44 e ifood 52
});
it("duas linhas do mesmo Produto na mesma compra viram um ponto ponderado", () => {
  // 500 g a 20 e 1 kg a 36 → (20+36)/(0,5+1) ≈ 37,333 por kg, pontos.length === 1
});
it("item com preço 0 não entra no histórico", () => { /* ... */ });
it("dimensão diferente não se mistura: depois de 1 un a 8, a variação ignora os pontos em kg", () => { /* tipo "primeira"; menor === maior === 8 */ });
it("consultarPrecos agrupa marcas do mesmo nome e aponta a mais barata", () => {
  // "Café" Pilão 44/kg e "cafe" Melitta 38/kg → 1 ResumoNome com 2 marcas, maisBarata.produto.marca "Melitta"
});
it("uma só marca não tem mais barata", () => { /* maisBarata === null */ });
it("busca filtra por nome sem acento e Produto sem compra não aparece", () => { /* ... */ });
```

- [ ] **Step 2: Rodar o teste** → FAIL.

- [ ] **Step 3: Implementar `src/lib/mercado-consulta.ts`**

Sem estado externo; `ultimo` é o último elemento de `pontos` filtrados por origem.

- [ ] **Step 4: Rodar o teste** → PASS; `npx tsc --noEmit`.

- [ ] **Step 5: Checkpoint** (sem commit).

---

### Task 6: Rascunho da Nova compra

**Files:**
- Create: `src/lib/mercado-rascunho.ts`
- Test: `src/lib/mercado-rascunho.test.ts`
- Modify: `src/lib/storage.ts` (chave `"rascunho-mercado"`, fora de `DadosApp`, portanto fora do backup)

**Interfaces:**
- Consumes: `parseValorMoeda` de `src/lib/calculos.ts`; tipos da Task 1; `compraParaEntrada` (Task 4).
- Produces:
  - `interface LinhaRascunho { nome: string; marca: string; embalagemValor: string; unidade: UnidadeMedida; quantidade: string; preco: string }`
  - `interface AjusteRascunho { descricao: string; valor: string }`
  - `interface RascunhoCompra { origem: OrigemCompra; data: string; linhas: LinhaRascunho[]; taxas: AjusteRascunho[]; descontos: AjusteRascunho[]; observacoes: string }`
  - `rascunhoVazio(hoje: string): RascunhoCompra` (origem `presencial`, uma linha vazia com unidade `un`, quantidade `"1"`)
  - `lerRascunho(texto: string | undefined): RascunhoCompra | null` (JSON inválido, formato diferente ou campos de tipo errado devolvem `null`)
  - `converterRascunho(r: RascunhoCompra): { entrada: EntradaCompraMercado | null; erros: string[] }` (linha totalmente em branco é ignorada; erro `"Linha N: ..."` para nome vazio, embalagem ≤ 0, quantidade ≤ 0 ou preço inválido/negativo; sem nenhuma linha válida é erro; ajuste em branco ignorado e ajuste com valor inválido é erro; vírgula decimal aceita)
  - `rascunhoDeCompra(entrada: EntradaCompraMercado): RascunhoCompra`
- Produces (storage): `storage.lerRascunhoMercado(): string | undefined`, `storage.salvarRascunhoMercado(texto: string): void`, `storage.limparRascunhoMercado(): void`.

- [ ] **Step 1: Escrever `mercado-rascunho.test.ts`**

```ts
it("converte vírgula decimal e ignora linha em branco", () => {
  // linha 1: "Creme de leite", "Mococa", "200", "g", "2", "4,50"; linha 2 toda vazia
  // entrada.linhas.length === 1, precoPorEmbalagem 4.5, embalagem { valor: 200, unidade: "g" }, quantidade 2
});
it("preço inválido gera erro com o número da linha", () => { /* erros[0] começa com "Linha 1:" */ });
it("sem linha válida é erro", () => { /* entrada === null */ });
it("desconto com valor inválido é erro; ajuste em branco é ignorado", () => { /* ... */ });
it("lerRascunho devolve null para texto ilegível e para formato antigo", () => {
  expect(lerRascunho("{quebrado")).toBeNull();
  expect(lerRascunho('{"origem":"presencial"}')).toBeNull();
  expect(lerRascunho(undefined)).toBeNull();
});
it("ida e volta: lerRascunho(JSON.stringify(rascunhoVazio('2026-11-30'))) devolve o mesmo rascunho", () => { /* ... */ });
```

- [ ] **Step 2: Rodar o teste** → FAIL.

- [ ] **Step 3: Implementar `mercado-rascunho.ts`** e as 3 funções de rascunho em `storage.ts` (mesmo `mmkv` já criado ali).

- [ ] **Step 4: Rodar o teste** → PASS; `npx tsc --noEmit`.

- [ ] **Step 5: Checkpoint** (sem commit).

---

### Task 7: Importação por JSON

**Files:**
- Create: `src/lib/mercado-importacao.ts`
- Test: `src/lib/mercado-importacao.test.ts`

**Interfaces:**
- Consumes: `chaveProduto`, `sugerirProdutosParecidos` (Task 3); `calcularTotalCompra`, `calcularSubtotalItem` (Task 2); tipos da Task 1.
- Produces:
  - `interface ImportacaoCompra { entrada: EntradaCompraMercado; totalPago?: number }`
  - `lerImportacaoJson(texto: string): { ok: true; importacao: ImportacaoCompra } | { ok: false; erro: string }` (remove cerca de código; extrai do primeiro `{` ao último `}`; exige números do tipo `number`; mensagem de erro cita o campo e a linha do item, em português; `marca` vazia ou só espaços vira ausente; `taxas`, `descontos` e `totalPago` opcionais; data precisa existir de fato no calendário)
  - `interface ConferenciaImportacao { itensSemMarca: number[]; produtosNovos: { indice: number; parecidos: ProdutoMercado[] }[]; totalCalculado: number; divergenciaTotal: number | null; possivelDuplicada: CompraMercado | null }`
  - `conferirImportacao(importacao: ImportacaoCompra, produtos: ProdutoMercado[], compras: CompraMercado[]): ConferenciaImportacao` (índices são posições em `entrada.linhas`; `divergenciaTotal` = `totalPago − totalCalculado` quando a diferença absoluta passa de 0,01, senão `null`; duplicada = mesma origem, mesma data e total com diferença menor que 0,005)
  - `gerarInstrucoesIA(produtos: ProdutoMercado[]): string`

- [ ] **Step 1: Escrever `mercado-importacao.test.ts`**

```ts
const JSON_OK = JSON.stringify({
  origem: "ifood", data: "2026-11-20",
  itens: [{ nome: "Creme de leite", marca: "Mococa", embalagem: { valor: 200, unidade: "g" }, quantidade: 2, precoPorEmbalagem: 4.5 }],
  taxas: [{ descricao: "Entrega", valor: 6.99 }], descontos: [{ descricao: "Cupom", valor: 5 }], totalPago: 10.99,
});
it("lê um JSON válido", () => { /* ok true, origem "ifood", 1 linha, taxas[0].valor 6.99 */ });
it("aceita JSON dentro de cerca de código e com texto em volta", () => {
  // "Aqui está:\n```json\n" + JSON_OK + "\n```\nQualquer dúvida..." → ok true
});
it("erro claro quando o preço vem como texto com vírgula", () => {
  // precoPorEmbalagem: "4,50" → ok false, erro contém "precoPorEmbalagem" e "item 1"
});
it("rejeita unidade fora da lista, origem inválida, data inexistente e lista de itens vazia", () => {
  // 4 casos, todos ok false (data "2026-02-31")
});
it("marca vazia vira ausente", () => { /* marca: "  " → undefined */ });
it("conferência aponta item sem marca e Produto novo com sugestão de parecido", () => { /* ... */ });
it("total declarado que não bate gera divergência; que bate dentro de 1 centavo não gera", () => {
  // JSON_OK: calculado 9 + 6,99 − 5 = 10,99 → null; com totalPago 12 → 1.01
});
it("compra idêntica já registrada é apontada como possível duplicada", () => { /* mesma origem, data e total */ });
it("instruções para a IA contêm o formato, a regra da marca e cada Produto existente", () => {
  // contém "precoPorEmbalagem", "totalPago", e linhas "Café — Pilão" e "Arroz" para produtos [{Café,Pilão},{Arroz}]
});
```

- [ ] **Step 2: Rodar o teste** → FAIL.

- [ ] **Step 3: Implementar `mercado-importacao.ts`**

As instruções cobrem: o formato com um exemplo preenchido, marca separada do nome, tamanho em `embalagem`, `quantidade` como número de embalagens e `precoPorEmbalagem` como preço de uma embalagem, taxas e descontos fora dos itens, marca vazia quando não aparece, número com ponto decimal, unidades permitidas, e a lista "Produtos que já existem (use exatamente estes nomes e marcas quando for o mesmo produto)".

- [ ] **Step 4: Rodar o teste** → PASS; `npx tsc --noEmit`.

- [ ] **Step 5: Checkpoint** (sem commit).

---

### Task 8: Navegação (aba Mercado, Contas dentro de Mais)

**Files:**
- Modify: `app/(tabs)/_layout.tsx`, `app/(tabs)/mais.tsx`, `app/_layout.tsx`
- Move: `app/(tabs)/contas.tsx` → `app/contas.tsx`
- Create: `app/(tabs)/mercado.tsx` (placeholder com `Pagina` e `Cabecalho titulo="Mercado"`, preenchido na Task 9)

**Interfaces:**
- Produces: rotas `/mercado` (aba) e `/contas` (pilha, título "Contas").

- [ ] **Step 1: Mover `contas.tsx` para `app/contas.tsx`**

Ler o arquivo antes. Como agora o Stack já mostra cabeçalho, trocar o wrapper `Pagina` e `Cabecalho` por um container sem margem superior de status bar, mantendo o botão de adicionar conta acessível na tela. Procurar com Grep outras referências à rota antiga (`"contas"`, `(tabs)/contas`) e atualizar.

- [ ] **Step 2: Ajustar a barra de abas**

Em `ABAS`, trocar `contas` por `mercado: { titulo: "Mercado", ativo: "cart", inativo: "cart-outline" }`. Em `BarraAbas`, a posição à direita do "+" passa a `aba("mercado")`. Em `lancar()`, quando não há conta, trocar `irPara("contas")` por `router.push("/contas" as never)`. Em `AbasLayout`, `<Tabs.Screen name="contas" />` vira `name="mercado"`.

- [ ] **Step 3: Mais e Stack**

Em `mais.tsx`, adicionar `<Linha texto="Contas" destino="/contas" icone="wallet-outline" />` no topo do primeiro `Cartao`. Em `app/_layout.tsx`, registrar `<Stack.Screen name="contas" options={{ title: "Contas" }} />`.

- [ ] **Step 4: Verificar**

Run: `npx tsc --noEmit` → sem erros. Conferir com Grep que nenhum `router.push` ou `navigate` aponta para `/(tabs)/contas`.

- [ ] **Step 5: Checkpoint** (sem commit). Verificação visual no aparelho fica para a Task 13.

---

### Task 9: Aba Mercado (consulta, detalhe, histórico)

**Files:**
- Modify: `app/(tabs)/mercado.tsx`
- Create: `app/mercado/[chave].tsx`, `app/mercado/historico.tsx`
- Create: `src/components/mercado/selo-variacao.tsx`, `src/components/mercado/linha-preco.tsx`
- Modify: `app/_layout.tsx` (registrar `mercado/[chave]` título "Produto" e `mercado/historico` título "Compras")

**Interfaces:**
- Consumes: `consultarPrecos`, `resumirProduto`, `ultimoPorOrigem`, `FiltroOrigem`, `VariacaoPreco` (Task 5); `calcularTotalCompra` (Task 2); `excluirCompraMercado` (Task 4); `FolhaAcoes`, `confirmar`.
- Produces:
  - `SeloVariacao({ variacao }: { variacao: VariacaoPreco })`: seta ▲ vermelha, ▼ verde, "=" estável ou texto "primeira compra", com o percentual (ex.: "▲ 10%").
  - Rotas `/mercado/historico` e `/mercado/[chave]` (parâmetro `chave` = `chaveNome`).

- [ ] **Step 1: Aba Mercado**

`Pagina` + `Cabecalho titulo="Mercado"`. Campo de busca no topo (`TextInput` no estilo de `Campo`). `Segmento<FiltroOrigem>` com Todas, iFood, Presencial, Outra. Lista de `consultarPrecos(...)` em `Cartao`: nome, "marca mais barata" quando houver, último preço por unidade base com a unidade (`R$ 22,50/kg`), `SeloVariacao` e data. Toque abre `/mercado/[chave]`. Botões "Nova compra" (`/mercado/compra`), "Importar" (`/mercado/importar`), atalhos "Compras" (`/mercado/historico`) e "Produtos" (`/mercado/produtos`). Estado vazio com texto orientando a registrar a primeira compra. Os dados vêm de `useFinanceStore((s) => s.dados)` e o cálculo é feito com `useMemo`.

- [ ] **Step 2: Detalhe `app/mercado/[chave].tsx`**

Para o nome da chave, uma seção por marca (mais barata destacada): último preço, variação, menor e maior, e a lista do histórico (data, preço por unidade base, origem). Bloco "Último por origem" com `ultimoPorOrigem`. Filtro de origem igual ao da aba. Sem gráfico.

- [ ] **Step 3: Histórico `app/mercado/historico.tsx`**

Lista de compras da mais recente para a mais antiga (data, origem, total via `calcularTotalCompra`, nº de itens). Toque abre `FolhaAcoes` com Editar (`/mercado/compra?id=...`) e Excluir (com `confirmar`, depois `excluirCompraMercado`).

- [ ] **Step 4: Verificar**

Run: `npx tsc --noEmit` → sem erros. Run: `npx vitest run` → verde.

- [ ] **Step 5: Checkpoint** (sem commit).

---

### Task 10: Nova compra e edição

**Files:**
- Create: `app/mercado/compra.tsx`, `src/components/mercado/linha-compra.tsx`, `src/components/mercado/secao-ajustes.tsx`
- Modify: `app/_layout.tsx` (registrar `mercado/compra`, título "Compra")

**Interfaces:**
- Consumes: `RascunhoCompra`, `rascunhoVazio`, `lerRascunho`, `converterRascunho`, `rascunhoDeCompra` (Task 6); `buscarProdutos`, `ultimaEmbalagem` (Task 3); `calcularPrecoPorUnidadeBase` (Task 2); `pontosDoProduto`, `calcularVariacao` (Task 5); `compraParaEntrada`, `salvarCompraMercado`, `atualizarCompraMercado` (Task 4); `storage.*RascunhoMercado`; `SeletorData`, `Chips`, `Campo`, `Botao`, `RolagemSegura`.
- Produces: rota `/mercado/compra` (nova) e `/mercado/compra?id=<compraId>` (edição).

- [ ] **Step 1: `LinhaCompra`**

Props: `linha: LinhaRascunho`, `onChange(l: LinhaRascunho)`, `onRemover()`, `produtos: ProdutoMercado[]`, `compras: CompraMercado[]`, `origem: OrigemCompra`, `data: string`. Campos: nome com autocomplete (lista de `buscarProdutos`, no máximo 5, abaixo do campo; ao escolher, preenche nome, marca e a `ultimaEmbalagem`), marca, embalagem (valor + `Chips` de unidade), quantidade, preço por embalagem. Abaixo, quando a linha é válida: `R$ x/un-base` e o comparativo ao vivo com o último preço do Produto na mesma origem (`SeloVariacao` comparando o preço digitado com o último ponto da mesma origem e dimensão; sem Produto existente, nada).

- [ ] **Step 2: Tela**

`RolagemSegura`. `SeletorData`, `Chips` de origem, linhas (botão "Adicionar item"), `SecaoAjustes` recolhida para taxas e descontos, observações, total calculado ao vivo, botão "Salvar". Ao abrir sem `id`, carrega `lerRascunho(storage.lerRascunhoMercado())` ou `rascunhoVazio(hojeISO())`; a cada alteração grava o rascunho em `storage.salvarRascunhoMercado` (só na criação); com `id`, usa `rascunhoDeCompra(compraParaEntrada(...))` e não mexe no rascunho. "Salvar": `converterRascunho`; se houver `erros`, `Alert` com eles e nada é gravado; senão chama `salvarCompraMercado` ou `atualizarCompraMercado`, limpa o rascunho (só criação) e volta. Falha de gravação mostra `Alert` e mantém a tela.

- [ ] **Step 3: Verificar**

Run: `npx tsc --noEmit` → sem erros. Run: `npx vitest run` → verde.

- [ ] **Step 4: Checkpoint** (sem commit).

---

### Task 11: Tela de importação

**Files:**
- Create: `app/mercado/importar.tsx`
- Modify: `app/_layout.tsx` (registrar `mercado/importar`, título "Importar compra")

**Interfaces:**
- Consumes: `lerImportacaoJson`, `conferirImportacao`, `gerarInstrucoesIA`, `ConferenciaImportacao` (Task 7); `salvarCompraMercado` (Task 4); `expo-document-picker` e `File` de `expo-file-system` (mesmo uso de `app/configuracoes.tsx`); `Share` do `react-native`.

- [ ] **Step 1: Tela em duas etapas**

Etapa 1: `TextInput` multilinha para colar o JSON, botão "Escolher arquivo" e botão "Instruções para a IA". As instruções saem por `Share.share({ message: gerarInstrucoesIA(produtos) })`, pois a folha de compartilhamento do Android já oferece "Copiar" e evita uma dependência nativa nova. Botão "Conferir" chama `lerImportacaoJson`; em erro mostra a mensagem do `erro` na tela, sem gravar.

Etapa 2 (conferência): resumo (origem, data, itens com subtotal, taxas, descontos, total calculado) e avisos em `Cartao` destacado: Produtos novos (com os parecidos sugeridos), itens sem marca, divergência de total, possível compra repetida (com data e total da existente). Botões "Salvar compra" (`salvarCompraMercado(importacao.entrada)`, volta para a aba) e "Voltar e corrigir". Itens sem marca podem ser preenchidos nessa etapa antes de salvar, com um `Campo` por item.

- [ ] **Step 2: Verificar**

Run: `npx tsc --noEmit` → sem erros. Run: `npx vitest run` → verde.

- [ ] **Step 3: Checkpoint** (sem commit).

---

### Task 12: Gerenciar Produtos (renomear e mesclar)

**Files:**
- Create: `app/mercado/produtos.tsx`, `src/components/mercado/formulario-produto.tsx`
- Modify: `app/_layout.tsx` (registrar `mercado/produtos`, título "Produtos")

**Interfaces:**
- Consumes: `renomearProdutoMercado`, `mesclarProdutosMercado` (Task 4); `ModalFormulario`, `FolhaAcoes`, `Seletor`, `confirmar`.

- [ ] **Step 1: Tela**

Lista alfabética de Produtos com nome, marca e nº de compras. Toque abre `FolhaAcoes` com "Renomear" e "Mesclar com outro". Renomear abre `FormularioProduto` (nome e marca, no padrão de `FormularioConta`); se o store devolver `"duplicado"`, `Alert` oferecendo mesclar com o Produto existente. Mesclar abre `Seletor` com os outros Produtos; após `confirmar`, chama `mesclarProdutosMercado(manterId, absorverId)`, mantendo o Produto em que o usuário tocou como o mantido.

- [ ] **Step 2: Verificar**

Run: `npx tsc --noEmit` → sem erros. Run: `npx vitest run` → verde.

- [ ] **Step 3: Checkpoint** (sem commit).

---

### Task 13: Fechamento

**Files:**
- Modify: `implementado/mercado.md` (trocar o conteúdo por um aviso curto de que o módulo foi reformulado, apontando para o design e o ADR 0002)

- [ ] **Step 1: Documentação**

Atualizar `implementado/mercado.md` como descrito. Se `docs/superpowers/specs/2026-10-02-mercado-quantidade-medida-design.md` ainda descrever o modelo antigo como vigente, acrescentar uma linha no topo dizendo que foi substituído pelo design de 2026-11-30.

- [ ] **Step 2: Verificação completa**

Run: `npx tsc --noEmit` → sem erros. Run: `npx vitest run` → todos verdes. Run: `npx expo export --platform android --output-dir <pasta temporária do scratchpad>` → bundle gerado sem erro.

- [ ] **Step 3: Relatar o que não foi verificado**

Dizer ao usuário que as telas não foram vistas em aparelho: barra de abas com Mercado, autocomplete e comparativo ao vivo, importação com arquivo e a folha de compartilhamento das instruções. Lembrar que ele exporta um backup antes de instalar, porque o Mercado antigo é descartado na primeira abertura, e que um novo build EAS é necessário.

- [ ] **Step 4: Checkpoint final** (sem commit): deixar tudo no working tree para o usuário revisar e commitar.
