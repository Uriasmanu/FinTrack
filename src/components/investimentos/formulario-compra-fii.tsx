import { useState } from "react";
import { Text } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { alertar } from "@/components/confirmacao";
import { Interruptor } from "@/components/interruptor";
import { ModalFormulario } from "@/components/modal-formulario";
import { Seletor } from "@/components/seletor";
import { formatarMoeda } from "@/lib/calculos";
import { hojeISO } from "@/lib/datas";
import type { EntradaCompraFii } from "@/lib/fii";
import type { OpcoesTransacaoFii } from "@/lib/fii-transacoes";
import { rotuloConta } from "@/lib/rotulos";
import { SeletorData } from "@/components/seletor-data";
import { validarCompraFii, valorDigitado } from "@/lib/validacao";
import type { AtivoFii, CompraFii, Conta } from "@/types";

type Props = {
  ativo: AtivoFii;
  compra?: CompraFii;
  contas: Conta[];
  opcoesIniciais: OpcoesTransacaoFii;
  onFechar: () => void;
  onSalvar: (entrada: EntradaCompraFii, opcoes: OpcoesTransacaoFii) => Promise<void>;
};

export function FormularioCompraFii({ ativo, compra, contas, opcoesIniciais, onFechar, onSalvar }: Props) {
  const [data, setData] = useState(compra?.data ?? hojeISO());
  const [quantidadeCotas, setQuantidadeCotas] = useState(compra ? String(compra.quantidadeCotas).replace(".", ",") : "");
  const [precoCota, setPrecoCota] = useState(compra?.precoCota ? String(compra.precoCota).replace(".", ",") : "");
  const [semPreco, setSemPreco] = useState(compra ? compra.precoCota === null : false);
  const [contaId, setContaId] = useState(opcoesIniciais.contaId);
  const [confirmada, setConfirmada] = useState(opcoesIniciais.confirmada);
  const [erros, setErros] = useState<ReturnType<typeof validarCompraFii>>({});
  const [salvando, setSalvando] = useState(false);

  const quantidade = valorDigitado(quantidadeCotas);
  const preco = valorDigitado(precoCota);
  const total = !semPreco && Number.isFinite(quantidade) && Number.isFinite(preco) ? quantidade * preco : null;

  async function salvar() {
    const encontrados = validarCompraFii({ data, quantidadeCotas, precoCota, semPreco, contaId });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setSalvando(true);
    try {
      await onSalvar(
        { data, quantidadeCotas: quantidade, precoCota: semPreco ? null : preco },
        { contaId, confirmada }
      );
      onFechar();
    } catch {
      void alertar("Não foi possível salvar", "A compra não foi salva.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">{compra ? "Editar compra" : "Comprar cotas"} ({ativo.ticker})</Text>
      <SeletorData rotulo="Data" valor={data} onChange={setData} erro={erros.data} />
      <Campo
        rotulo="Quantidade de cotas"
        valor={quantidadeCotas}
        onChangeText={setQuantidadeCotas}
        erro={erros.quantidadeCotas}
        teclado="decimal-pad"
      />
      <Interruptor rotulo="Não sei o preço que paguei (cota antiga)" valor={semPreco} onChange={setSemPreco} />
      {!semPreco ? (
        <Campo
          rotulo="Preço por cota (R$)"
          valor={precoCota}
          onChangeText={setPrecoCota}
          erro={erros.precoCota}
          teclado="decimal-pad"
        />
      ) : null}
      {total !== null ? <Text className="text-sm text-suave">Total da compra: {formatarMoeda(total)}</Text> : null}
      {semPreco ? (
        <Text className="text-sm text-suave">Sem preço, essa compra não gera despesa — só fica registrada.</Text>
      ) : (
        <>
          <Seletor
            rotulo="Conta debitada"
            valor={contaId}
            opcoes={contas.map((c) => ({ valor: c.id, texto: rotuloConta(c) }))}
            onChange={setContaId}
            erro={erros.contaId}
          />
          <Interruptor rotulo="Transação efetivada" valor={confirmada} onChange={setConfirmada} />
        </>
      )}
      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
