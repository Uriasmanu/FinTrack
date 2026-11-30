import { useMemo, useState } from "react";
import { Alert, SectionList, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Botao } from "@/components/botao";
import { Cartao } from "@/components/cartao";
import { FolhaAcoes } from "@/components/folha-acoes";
import { SeletorMes } from "@/components/seletor-mes";
import { confirmar } from "@/components/confirmacao";
import { Filtros } from "@/components/transacoes/filtros";
import { ItemTransacao } from "@/components/transacoes/item-transacao";
import { formatarData, formatarMoeda } from "@/lib/calculos";
import { hojeISO } from "@/lib/datas";
import { excluirEstaEAsSeguintes, excluirSomenteEsta } from "@/lib/edicao-transacao";
import { filtrosValidos, montarExtrato, type FiltrosTransacao } from "@/lib/extrato";
import { periodoDe, primeiroDia, ultimoDia, type Periodo } from "@/lib/periodo";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { Transacao } from "@/types";

function filtrosDoPeriodo(p: Periodo): FiltrosTransacao {
  return {
    busca: "",
    tipo: "todos",
    categoriaId: "todas",
    contaId: "todas",
    dataInicio: primeiroDia(p),
    dataFim: ultimoDia(p),
  };
}

function corSaldo(valor: number): string {
  return Math.round(valor * 100) / 100 >= 0 ? "text-green-600" : "text-red-600";
}

export default function TelaTransacoes() {
  const router = useRouter();
  const dados = useFinanceStore((s) => s.dados);
  const substituirTransacoes = useFinanceStore((s) => s.substituirTransacoes);
  const editarTransacao = useFinanceStore((s) => s.editarTransacao);

  const [periodo, setPeriodo] = useState<Periodo>(() => periodoDe(hojeISO()));
  const [filtros, setFiltros] = useState<FiltrosTransacao>(() => filtrosDoPeriodo(periodoDe(hojeISO())));
  const [selecionada, setSelecionada] = useState<Transacao | null>(null);

  const filtrosEfetivos = useMemo(
    () => (dados ? filtrosValidos(filtros, dados.contas, dados.categorias) : filtros),
    [dados, filtros]
  );
  const extrato = useMemo(
    () => (dados ? montarExtrato(dados, filtrosEfetivos) : null),
    [dados, filtrosEfetivos]
  );
  if (!dados || !extrato) return null;

  const semContas = dados.contas.length === 0;

  function mudarPeriodo(p: Periodo) {
    setPeriodo(p);
    setFiltros((f) => ({ ...f, dataInicio: primeiroDia(p), dataFim: ultimoDia(p) }));
  }

  function limpar() {
    const atual = periodoDe(hojeISO());
    setPeriodo(atual);
    setFiltros(filtrosDoPeriodo(atual));
  }

  async function aplicar(proximas: Transacao[]) {
    try {
      await substituirTransacoes(proximas);
    } catch {
      Alert.alert("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  async function excluir(t: Transacao) {
    const atuais = useFinanceStore.getState().dados?.transacoes ?? [];
    if (!t.grupoParcelaId) {
      const ok = await confirmar("Excluir transação", "Tem certeza? Esta ação não pode ser desfeita.", "Excluir");
      if (ok) await aplicar(excluirSomenteEsta(atuais, t.id));
      return;
    }
    Alert.alert("Excluir transação", "Esta transação faz parte de um grupo. O que deseja fazer?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Só esta", onPress: () => void aplicar(excluirSomenteEsta(atuais, t.id)) },
      { text: "Todas as seguintes", style: "destructive", onPress: () => void aplicar(excluirEstaEAsSeguintes(atuais, t)) },
    ]);
  }

  async function efetivar(t: Transacao) {
    try {
      await editarTransacao(t.id, { confirmada: true });
    } catch {
      Alert.alert("Não foi possível efetivar", "A transação não foi alterada.");
    }
  }

  const acoes = selecionada
    ? [
        ...(selecionada.confirmada ? [] : [{ texto: "Efetivar", onPress: () => void efetivar(selecionada) }]),
        { texto: "Editar", onPress: () => router.push(`/transacoes/${selecionada.id}` as never) },
        { texto: "Excluir", perigo: true, onPress: () => void excluir(selecionada) },
      ]
    : [];

  const secoes = extrato.dias.map((dia) => ({ dia, data: dia.itens }));

  return (
    <View className="flex-1">
      <SectionList
        sections={secoes}
        keyExtractor={(item) => item.transacao.id}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View className="gap-3 p-4">
            <SeletorMes periodo={periodo} onChange={mudarPeriodo} />
            {semContas ? (
              <Cartao>
                <Text className="font-medium text-neutral-900 dark:text-neutral-100">Nenhuma conta cadastrada</Text>
                <Botao titulo="Ir para Contas" variante="secundario" onPress={() => router.push("/contas" as never)} />
              </Cartao>
            ) : null}
            <Botao titulo="Nova transação" desabilitado={semContas} onPress={() => router.push("/transacoes/nova" as never)} />
            <Filtros
              filtros={filtrosEfetivos}
              onChange={setFiltros}
              onLimpar={limpar}
              categorias={dados.categorias}
              contas={dados.contas}
            />
            <Text className="text-xs text-neutral-500">{extrato.total} transação(ões)</Text>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View className="flex-row justify-between bg-neutral-100 px-4 py-2 dark:bg-neutral-800">
            <Text className="font-medium text-neutral-900 dark:text-neutral-100">{formatarData(section.dia.data)}</Text>
            <Text className="text-xs text-neutral-500">
              Início: {formatarMoeda(section.dia.saldoInicio)}
              {section.dia.temPendente ? ` · Efetivado: ${formatarMoeda(section.dia.saldoConfirmadoFim)}` : ""}
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <ItemTransacao
            transacao={item.transacao}
            categoria={dados.categorias.find((c) => c.id === item.transacao.categoriaId)}
            conta={dados.contas.find((c) => c.id === item.transacao.contaId)}
            subtipo={
              item.transacao.subtipoId
                ? dados.categorias.find((c) => c.id === item.transacao.subtipoId)
                : undefined
            }
            saldoAcumulado={item.saldoAcumulado}
            onPress={() => setSelecionada(item.transacao)}
          />
        )}
        renderSectionFooter={({ section }) => (
          <Text className={`px-4 py-2 text-right text-xs font-medium ${corSaldo(section.dia.saldoFim)}`}>
            Saldo do dia: {formatarMoeda(section.dia.saldoFim)}
          </Text>
        )}
        ListEmptyComponent={
          <Text className="p-4 text-center text-neutral-500">Nenhuma transação encontrada</Text>
        }
        ListFooterComponent={
          <View className="gap-1 p-4">
            <Text className={`text-right font-semibold ${corSaldo(extrato.saldoFinal)}`}>
              Saldo final (projetado): {formatarMoeda(extrato.saldoFinal)}
            </Text>
            {extrato.saldoConfirmadoFinal !== extrato.saldoFinal ? (
              <Text className="text-right text-xs text-neutral-500">
                Efetivado: {formatarMoeda(extrato.saldoConfirmadoFinal)}
              </Text>
            ) : null}
          </View>
        }
      />
      <FolhaAcoes visivel={selecionada !== null} acoes={acoes} onFechar={() => setSelecionada(null)} />
    </View>
  );
}
