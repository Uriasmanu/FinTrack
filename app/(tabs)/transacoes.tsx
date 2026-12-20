import { useMemo, useState } from "react";
import { SectionList, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Botao } from "@/components/botao";
import { useEfetivar } from "@/components/carro/use-efetivar";
import { Cartao } from "@/components/cartao";
import { FolhaAcoes } from "@/components/folha-acoes";
import { Cabecalho, Pagina } from "@/components/pagina";
import { SeletorMes } from "@/components/seletor-mes";
import { alertar, confirmar, escolher } from "@/components/confirmacao";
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
  return Math.round(valor * 100) / 100 >= 0 ? "text-receita" : "text-despesa";
}

export default function TelaTransacoes() {
  const router = useRouter();
  const dados = useFinanceStore((s) => s.dados);
  const substituirTransacoes = useFinanceStore((s) => s.substituirTransacoes);
  const excluirDespesaDeCompra = useFinanceStore((s) => s.excluirDespesaDeCompra);
  const { efetivar, folha: folhaEfetivar } = useEfetivar();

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
      void alertar("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  async function excluirLigada(id: string, excluirCompra: boolean) {
    try {
      await excluirDespesaDeCompra(id, excluirCompra);
    } catch {
      void alertar("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  async function excluir(t: Transacao) {
    const atuais = useFinanceStore.getState().dados?.transacoes ?? [];
    if (t.compraMercadoId) {
      escolher(
        "Excluir transação",
        "Esta despesa veio de uma compra de mercado. Excluir a compra também tira os itens do histórico de preços.",
        [
          { texto: "Só a despesa", onPress: () => void excluirLigada(t.id, false) },
          { texto: "Despesa e compra", estilo: "perigo", onPress: () => void excluirLigada(t.id, true) },
          { texto: "Cancelar", estilo: "cancelar" },
        ]
      );
      return;
    }
    if (!t.grupoParcelaId) {
      const ok = await confirmar("Excluir transação", "Tem certeza? Esta ação não pode ser desfeita.", "Excluir");
      if (ok) await aplicar(excluirSomenteEsta(atuais, t.id));
      return;
    }
    escolher("Excluir transação", "Esta transação faz parte de um grupo. O que deseja fazer?", [
      { texto: "Só esta", onPress: () => void aplicar(excluirSomenteEsta(atuais, t.id)) },
      { texto: "Todas as seguintes", estilo: "perigo", onPress: () => void aplicar(excluirEstaEAsSeguintes(atuais, t)) },
      { texto: "Cancelar", estilo: "cancelar" },
    ]);
  }

  const acoes = selecionada
    ? [
        ...(selecionada.confirmada ? [] : [{ texto: "Efetivar", onPress: () => efetivar(selecionada) }]),
        { texto: "Editar", onPress: () => router.push(`/transacoes/${selecionada.id}` as never) },
        { texto: "Excluir", perigo: true, onPress: () => void excluir(selecionada) },
      ]
    : [];

  const secoes = extrato.dias.map((dia) => ({ dia, data: dia.itens }));
  const hoje = hojeISO();

  return (
    <Pagina>
      <Cabecalho titulo="Extrato" onAdicionar={semContas ? undefined : () => router.push("/transacoes/nova" as never)} />
      <View className="px-4 pb-2 pt-2">
        <SeletorMes periodo={periodo} onChange={mudarPeriodo} />
      </View>
      <SectionList
        sections={secoes}
        keyExtractor={(item) => item.transacao.id}
        stickySectionHeadersEnabled={false}
        contentContainerClassName="pb-8"
        ListHeaderComponent={
          <View className="gap-3 p-4 pt-1">
            {semContas ? (
              <Cartao>
                <Text className="font-semibold text-texto">Nenhuma conta cadastrada</Text>
                <Botao titulo="Ir para Contas" variante="secundario" onPress={() => router.push("/contas" as never)} />
              </Cartao>
            ) : null}
            <Filtros
              filtros={filtrosEfetivos}
              onChange={setFiltros}
              onLimpar={limpar}
              categorias={dados.categorias}
              contas={dados.contas}
            />
            <Text className="text-xs text-suave">{extrato.total} transação(ões)</Text>
          </View>
        }
        renderSectionHeader={({ section }) => {
          const liquido = section.dia.itens.reduce(
            (total, { transacao: t }) => total + (t.tipo === "receita" ? t.valor : -t.valor),
            0
          );
          return (
            <View className="mx-4 mb-1 mt-3 flex-row items-end justify-between px-1">
              <View>
                <Text className="text-xs font-bold uppercase tracking-wide text-suave">
                  {section.dia.data === hoje ? "Hoje · " : ""}
                  {formatarData(section.dia.data)}
                </Text>
                <Text className={`text-[11px] ${corSaldo(section.dia.saldoFim)}`}>
                  Saldo do dia {formatarMoeda(section.dia.saldoFim)}
                </Text>
              </View>
              <Text className={`text-sm font-bold ${corSaldo(liquido)}`}>
                {liquido >= 0 ? "+ " : "− "}
                {formatarMoeda(Math.abs(liquido))}
              </Text>
            </View>
          );
        }}
        renderItem={({ item, index, section }) => (
          <ItemTransacao
            transacao={item.transacao}
            categoria={dados.categorias.find((c) => c.id === item.transacao.categoriaId)}
            conta={dados.contas.find((c) => c.id === item.transacao.contaId)}
            subtipo={
              item.transacao.subtipoId
                ? dados.categorias.find((c) => c.id === item.transacao.subtipoId)
                : undefined
            }
            primeiro={index === 0}
            ultimo={index === section.data.length - 1}
            onPress={() => setSelecionada(item.transacao)}
          />
        )}
        ListEmptyComponent={<Text className="p-4 text-center text-suave">Nenhuma transação encontrada</Text>}
        ListFooterComponent={
          <View className="m-4 gap-1 rounded-[20px] border border-borda bg-superficie p-4">
            <Text className="text-xs text-suave">Saldo final (projetado)</Text>
            <Text className={`text-xl font-bold ${corSaldo(extrato.saldoFinal)}`}>{formatarMoeda(extrato.saldoFinal)}</Text>
            {extrato.saldoConfirmadoFinal !== extrato.saldoFinal ? (
              <Text className="text-xs text-suave">Efetivado: {formatarMoeda(extrato.saldoConfirmadoFinal)}</Text>
            ) : null}
          </View>
        }
      />
      <FolhaAcoes visivel={selecionada !== null} acoes={acoes} onFechar={() => setSelecionada(null)} />
      {folhaEfetivar}
    </Pagina>
  );
}
