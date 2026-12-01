# Jiu-jitsu guarda só a Confiança atual e a contagem de finalizações, sem datas

> Parcialmente substituído pelo ADR 0006: a contagem passou das listas por posição para a própria Finalização. A decisão de não guardar datas continua valendo.

Cada **Técnica** guarda a **Confiança** atual (sobrescrita a cada edição) e duas listas de **Finalização Sofrida** e **Finalização Aplicada**, cada linha com uma **Finalização** e o número de vezes. Nada tem data e não existe entidade Treino: o usuário treina duas vezes por semana, registra de memória e só quer anotar de algum jeito simples, não acompanhar a evolução.

## Considered Options

- **Ocorrência com data a cada finalização (e Confiança com histórico)**: permitiria comparar períodos e ver a evolução, mas exige lançar cada evento depois do treino, e o usuário disse que não vai registrar assim.
- **Dois contadores simples por Técnica**: o mais leve, mas não guarda "qual finalização", que muda a cada vez.

## Consequences

- O histórico não guardado não pode ser reconstruído: se evolução no tempo virar necessidade, só vale a partir do dia em que o dado passar a ter data.
- A Finalização citada em alguma lista não pode ser excluída nem trocar de **Tipo**, como acontece com a Categoria em uso.
- A Técnica do Tipo Finalização não tem listas próprias; seus totais são calculados somando as linhas das Técnicas dos outros Tipos.
