# Carro

Acompanha o abastecimento, o consumo e a calibragem do carro. Decisões em [ADR 0003](../docs/adr/0003-abastecimento-e-dado-anexado-a-despesa.md) e design em [docs/superpowers/specs/2026-11-30-carro-abastecimento-design.md](../docs/superpowers/specs/2026-11-30-carro-abastecimento-design.md).

## O que existe

- **Litros e Km** nos campos opcionais da Despesa de Combustível: formulário de transação e uma folha ao Efetivar (Extrato e "Próximas transações" do início), que também deixa corrigir o valor.
- **Tela Carro** (Mais > Carro): último consumo, média dos últimos 5 com seta, preço por litro, custo por Km, gráfico dos últimos 12 abastecimentos e a situação da calibragem, com registro e exclusão.
- **Lembretes locais** de pagar Despesas não confirmadas (60 dias à frente) e de calibrar, num horário configurável (Configurações > Lembretes).
- **Peugeot 208 1.0 na tela Carro:** tanque de 47 L (ficha técnica da Peugeot Brasil) e a autonomia do tanque cheio pelo consumo médio. O desenho 3D giratório foi tirado do app.

## Onde fica

- Regras puras, com teste: `src/lib/carro.ts`, `src/lib/grafico.ts`, `src/lib/lembretes.ts`.
- Edição de série e validação: `src/lib/edicao-transacao.ts`, `src/lib/validacao.ts`; backup: `src/lib/backup.ts`.
- Telas: `app/carro.tsx`, `app/configuracoes.tsx`, `src/components/carro/`.
- Notificações: `src/lib/notificacoes.ts` (adaptador fino, sem teste unitário).
- Desenho do carro (fora do app): o gerador do carro isométrico giratório continua em `tools/carro-208/`. Rodar `node tools/carro-208/build.mjs` recria `carro-208-arte.ts` e `quadros/` em `src/components/carro/`; o componente que os usava foi removido.

## Só verificado em aparelho

Campos no formulário e folha ao efetivar, gráfico e toque nos pontos, permissão e chegada das notificações (com o app fechado), toque na notificação abrindo a tela certa e o tema claro e escuro. Exige um build EAS novo por causa de `expo-notifications` e `react-native-svg`.
