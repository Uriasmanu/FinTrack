/** Executa as tarefas uma de cada vez, na ordem em que chegam; uma falha não trava as seguintes. */
export function criarFilaSerial(): <T>(tarefa: () => Promise<T>) => Promise<T> {
  let anterior: Promise<unknown> = Promise.resolve();
  return (tarefa) => {
    const proxima = anterior.then(tarefa);
    anterior = proxima.catch(() => undefined);
    return proxima;
  };
}
