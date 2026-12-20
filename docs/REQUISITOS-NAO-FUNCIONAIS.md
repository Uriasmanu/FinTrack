# FinTrack — Requisitos Não Funcionais

Complementa o `docs/REQUISITOS-FUNCIONAIS.md`. Cada requisito indica a situação atual no código: **Atende**, **Parcial** ou **Lacuna** (desejável, ainda não implementado).

---

## 1. Plataforma e distribuição

- RNF-01 — O sistema deve ser um app nativo Android (Expo / React Native, pacote `br.com.fintrack`), distribuído por APK (build EAS `preview`), sem loja. **Atende.**
- RNF-02 — O app deve rodar em Android 8.0 (API 26) ou superior (`minSdkVersion: 26`). **Atende.**
- RNF-03 — A orientação deve ser fixa em retrato. **Atende.**
- RNF-04 — iOS e web não são alvo; o web antigo (Vite + Express) está abandonado e isolado em `web-legacy/` (ADR 0001). **Atende.**

## 2. Armazenamento e disponibilidade

- RNF-05 — Todos os dados devem ficar só no aparelho (MMKV, instância `fintrack`), sem backend, conta de usuário ou sincronização (ADR 0001). **Atende.**
- RNF-06 — O app deve funcionar 100% offline em todos os módulos. A única exceção é a busca opcional de cotações e dividendos na brapi.dev, que deve degradar sem impedir o uso. **Atende.**
- RNF-07 — O app deve ser de usuário único, sem papéis nem perfis. **Atende.**
- RNF-08 — O banco é um único documento JSON gravado de uma vez. A gravação deve informar sucesso ou falha, e falha de gravação não deve derrubar o app. **Atende.**
- RNF-09 — O volume esperado (uso pessoal, alguns anos de lançamentos) deve caber confortavelmente nesse modelo. Se o histórico crescer a ponto de a gravação do documento inteiro ficar perceptível, será preciso particionar o armazenamento. **Parcial** (sem medição de limite).

## 3. Integridade e confiabilidade

- RNF-10 — Operações que afetam mais de um registro (transferência, compra de mercado e sua despesa, compra/dividendo de FII e sua transação, parcelas) devem manter os registros ligados consistentes entre si, inclusive em edição e exclusão. **Atende.**
- RNF-11 — Gravações concorrentes devem ser serializadas (fila serial, uma falha não trava as seguintes) para evitar perda de atualização. **Atende.**
- RNF-12 — Geração automática de ocorrências (recorrências, faturas de cartão) deve ser idempotente: rodar de novo não duplica registros. **Atende.**
- RNF-13 — Dados salvos ilegíveis ao abrir o app não devem ser descartados: uma cópia bruta é preservada e pode ser exportada. **Atende.**
- RNF-14 — Valores monetários e de data devem ser calculados com tolerâncias explícitas (R$ 0,01 em totais, R$ 0,005 em duplicidade de compra, 1% para "estável") em vez de comparação exata de ponto flutuante. **Atende.**

## 4. Backup e portabilidade

- RNF-15 — O backup deve ser um único JSON legível, exportável por qualquer app de compartilhamento do aparelho, e é a única proteção contra perda ou troca do aparelho (ADR 0001). **Atende.**
- RNF-16 — Toda feature que persista dado novo deve entrar na exportação e em `parseBackup`. **Atende** (regra de projeto).
- RNF-17 — A importação deve ser tolerante a versões antigas (campos desconhecidos descartados, ausentes preenchidos com padrão) e atômica: backup inválido não altera nada. **Atende.**
- RNF-18 — O backup deve ser manual. Não há lembrete periódico de backup nem exportação automática. **Lacuna.**

## 5. Segurança e privacidade

- RNF-19 — Nenhum dado financeiro ou de treino deve sair do aparelho, exceto o ticker enviado à brapi.dev na consulta de cotações e os arquivos que o próprio usuário exporta. **Atende.**
- RNF-20 — A comunicação externa deve usar apenas HTTPS. **Atende.**
- RNF-21 — O token da brapi.dev deve aparecer mascarado na interface (só os 4 últimos caracteres). **Atende.**
- RNF-22 — Os dados e o token não são criptografados em repouso (MMKV sem `encryptionKey`) e não há bloqueio por PIN ou biometria; a proteção depende do bloqueio do aparelho. **Lacuna.**
- RNF-23 — O app deve pedir apenas as permissões de que precisa (notificações). **Atende.**
- RNF-24 — A importação de JSON de compra de mercado e de backup deve tratar o conteúdo como entrada não confiável: validar formato e campos antes de gravar. **Atende.**

## 6. Desempenho e uso de recursos

- RNF-25 — Os cálculos (saldos, extrato, faturas, estoque, fadiga) devem ser funções puras sobre os dados em memória, sem consulta a rede, para responderem sem espera perceptível ao trocar de mês ou de filtro. **Atende** (sem meta numérica medida).
- RNF-26 — A abertura do app deve carregar os dados de forma síncrona a partir do MMKV, sem tela de espera longa. **Atende.**
- RNF-27 — A consulta de rede deve ter tempo limite (8 s por requisição) e a falha de um ticker não deve impedir os demais. **Atende.**
- RNF-28 — As notificações locais devem ser limitadas (máximo de 60 agendadas) e reagendadas a partir do estado atual, sem serviço em segundo plano. **Atende.**

## 7. Usabilidade

- RNF-29 — A interface deve estar em português do Brasil, com datas, números e moeda (BRL) no formato local. **Atende.**
- RNF-30 — O app deve ter tema claro e escuro, respeitando o do sistema na primeira abertura e guardando a escolha. **Atende.**
- RNF-31 — Ações destrutivas ou irreversíveis (excluir, substituir todos os dados, finalizar treino) devem pedir confirmação explícita, dizendo o que será afetado. **Atende.**
- RNF-32 — Erros de validação devem aparecer junto ao campo ou em mensagem clara, sem perder o que o usuário já digitou. **Atende.**
- RNF-33 — A navegação deve ser por abas inferiores com atalhos para os módulos secundários na aba "Mais", e os lembretes devem abrir a tela do módulo correspondente. **Atende.**
- RNF-34 — Acessibilidade (leitor de tela, escala de fonte, contraste verificado) não tem requisito formal nem verificação. **Lacuna.**
- RNF-35 — O app só tem português; não há suporte a outros idiomas ou moedas pela interface. A moeda existe na configuração, mas sem tela. **Parcial.**

## 8. Manutenibilidade e qualidade

- RNF-36 — A regra de negócio deve ficar em `src/lib` como funções puras e testáveis, separada das telas (`app/`, `src/components/`) e do estado (`src/stores/`). **Atende.**
- RNF-37 — O código deve ser TypeScript estrito, com tipos de domínio centralizados em `src/types`. **Atende.**
- RNF-38 — A lógica de negócio deve ter testes unitários automatizados (Vitest, `npm test`). Repositórios e acesso a dados não são testados em unidade (convenção do projeto). **Atende.**
- RNF-39 — Não há testes automatizados de interface nem pipeline de CI. **Lacuna.**
- RNF-40 — Decisões de arquitetura devem ser registradas em `docs/adr/` e a terminologia em `GLOSSARY.md`. **Atende.**
- RNF-41 — Comentários no código devem ser curtos (no máximo 2 linhas) e explicar só o que não é óbvio (convenção do projeto). **Atende.**
- RNF-42 — Constantes calibradas (janelas de dias, limites de "estável", multiplicadores) devem ser nomeadas e concentradas, e hoje não são ajustáveis pelo usuário. **Parcial.**

## 9. Observabilidade

- RNF-43 — Falhas de gravação e de leitura devem ser registradas em log de console e refletidas na interface quando o usuário precisa agir. Não há telemetria, relatório de falhas nem analytics, por privacidade. **Atende.**

---

## Observações

- Levantado a partir de `package.json`, `app.json`, `eas.json`, `src/lib/storage.ts`, `src/lib/fila.ts`, `src/lib/cotacoes-fii.ts` e do ADR 0001. Não houve medição de desempenho, por isso nenhum requisito tem meta numérica além dos limites já presentes no código.
- As lacunas (RNF-18, 22, 34, 39) são candidatas a próximas entregas, em ordem sugerida de valor: lembrete de backup, bloqueio por biometria, CI com `npm test`, acessibilidade.
