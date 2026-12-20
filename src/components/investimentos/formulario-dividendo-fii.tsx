import { useState } from "react";
import { Text } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { alertar } from "@/components/confirmacao";
import { Interruptor } from "@/components/interruptor";
import { ModalFormulario } from "@/components/modal-formulario";
import { Seletor } from "@/components/seletor";
import { SeletorData } from "@/components/seletor-data";
import { formatarMoeda } from "@/lib/calculos";
import { hojeISO } from "@/lib/datas";
import { quantidadeCotasAtual } from "@/lib/calculos-fii";
import type { EntradaDividendoFii } from "@/lib/fii";
import type { OpcoesTransacaoFii } from "@/lib/fii-transacoes";
import { rotuloConta } from "@/lib/rotulos";
import { validarDividendoFii, valorDigitado } from "@/lib/validacao";
import type { AtivoFii, Conta } from "@/types";

type Props = {
  ativo: AtivoFii;
  contas: Conta[];
  opcoesIniciais: OpcoesTransacaoFii;
  onFechar: () => void;
  onSalvar: (entrada: EntradaDividendoFii, opcoes: OpcoesTransacaoFii) => Promise<void>;
};

export function FormularioDividendoFii({ ativo, contas, opcoesIniciais, onFechar, onSalvar }: Props) {
  const hoje = hojeISO();
  const [competencia, setCompetencia] = useState(hoje.slice(0, 7));
  const [dataRecebimento, setDataRecebimento] = useState(hoje);
  const [valorPorCota, setValorPorCota] = useState("");
  const [contaId, setContaId] = useState(opcoesIniciais.contaId);
  const [confirmada, setConfirmada] = useState(opcoesIniciais.confirmada);
  const [erros, setErros] = useState<ReturnType<typeof validarDividendoFii>>({});
  const [salvando, setSalvando] = useState(false);

  const cotas = quantidadeCotasAtual(ativo);
  const valor = valorDigitado(valorPorCota);
  const total = Number.isFinite(valor) ? valor * cotas : null;

  async function salvar() {
    const encontrados = validarDividendoFii({ competencia, dataRecebimento, valorPorCota, contaId });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setSalvando(true);
    try {
      await onSalvar({ competencia, dataRecebimento, valorPorCota: valor, daApi: false }, { contaId, confirmada });
      onFechar();
    } catch {
      void alertar("Não foi possível salvar", "O dividendo não foi salvo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">Registrar dividendo ({ativo.ticker})</Text>
      <Campo
        rotulo="Competência (AAAA-MM)"
        valor={competencia}
        onChangeText={setCompetencia}
        erro={erros.competencia}
        placeholder="2026-12"
      />
      <SeletorData rotulo="Data em que caiu" valor={dataRecebimento} onChange={setDataRecebimento} erro={erros.dataRecebimento} />
      <Campo
        rotulo="Valor por cota (R$)"
        valor={valorPorCota}
        onChangeText={setValorPorCota}
        erro={erros.valorPorCota}
        teclado="decimal-pad"
      />
      <Text className="text-sm text-suave">
        {cotas} cota(s) × valor por cota {total !== null ? `= ${formatarMoeda(total)}` : ""}
      </Text>
      <Seletor
        rotulo="Conta que recebeu"
        valor={contaId}
        opcoes={contas.map((c) => ({ valor: c.id, texto: rotuloConta(c) }))}
        onChange={setContaId}
        erro={erros.contaId}
      />
      <Interruptor rotulo="Transação efetivada" valor={confirmada} onChange={setConfirmada} />
      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
