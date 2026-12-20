import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Botao } from "@/components/botao";
import { alertar, confirmar } from "@/components/confirmacao";
import { FormularioAtivoFii } from "@/components/investimentos/formulario-ativo-fii";
import { FormularioCompraFii } from "@/components/investimentos/formulario-compra-fii";
import { FormularioDividendoFii } from "@/components/investimentos/formulario-dividendo-fii";
import { LinhaAtivoFii } from "@/components/investimentos/linha-ativo-fii";
import { VisaoAtivoFii } from "@/components/investimentos/visao-ativo-fii";
import { RolagemSegura } from "@/components/pagina";
import { formatarMoeda } from "@/lib/calculos";
import {
  calcularDividendoEsperadoCarteira,
  calcularDyMedioCarteira,
  calcularValorCarteiraFii,
  dividendoEsperadoTotal,
} from "@/lib/calculos-fii";
import { opcoesSegmentoFii } from "@/lib/fii-formato";
import { opcoesPadraoFii } from "@/lib/fii-transacoes";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { AtivoFii, CompraFii, SegmentoFii } from "@/types";

export default function TelaInvestimentos() {
  const router = useRouter();
  const dados = useFinanceStore((s) => s.dados);
  const adicionarAtivoFii = useFinanceStore((s) => s.adicionarAtivoFii);
  const editarAtivoFii = useFinanceStore((s) => s.editarAtivoFii);
  const excluirAtivoFii = useFinanceStore((s) => s.excluirAtivoFii);
  const registrarCompraFii = useFinanceStore((s) => s.registrarCompraFii);
  const editarCompraFii = useFinanceStore((s) => s.editarCompraFii);
  const excluirCompraFii = useFinanceStore((s) => s.excluirCompraFii);
  const registrarDividendoFii = useFinanceStore((s) => s.registrarDividendoFii);
  const excluirDividendoFii = useFinanceStore((s) => s.excluirDividendoFii);
  const atualizarCotacoesFii = useFinanceStore((s) => s.atualizarCotacoesFii);

  const [selecionado, setSelecionado] = useState<AtivoFii | null>(null);
  const [formularioAtivo, setFormularioAtivo] = useState<{ ativo?: AtivoFii } | null>(null);
  const [comprando, setComprando] = useState<AtivoFii | null>(null);
  const [editandoCompra, setEditandoCompra] = useState<{ ativo: AtivoFii; compra: CompraFii } | null>(null);
  const [registrandoDividendo, setRegistrandoDividendo] = useState<AtivoFii | null>(null);
  const [erroCotacoes, setErroCotacoes] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<SegmentoFii | "todos">("todos");

  useEffect(() => {
    if (!dados) return;
    void atualizarCotacoesFii().then((r) => setErroCotacoes(r.erro ?? null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atualizarCotacoesFii, dados !== null]);

  if (!dados) return null;

  const ativos = dados.ativosFii.filter((a) => a.ativo);
  const opcoes = opcoesPadraoFii(dados);
  const opcoesDaCompra = (compraId: string) => {
    const ligada = dados.transacoes.find((t) => t.compraFiiId === compraId);
    return ligada ? { contaId: ligada.contaId, confirmada: ligada.confirmada } : opcoes;
  };

  async function excluir(ativo: AtivoFii) {
    const quantidade = ativo.compras.length + ativo.dividendos.length;
    const mensagem =
      quantidade > 0
        ? `Este ativo tem ${quantidade} registro(s); as transações ligadas a eles também serão removidas. Esta ação não pode ser desfeita.`
        : "Tem certeza que deseja excluir este ativo? Esta ação não pode ser desfeita.";
    if (!(await confirmar("Excluir ativo", mensagem, "Excluir"))) return;
    try {
      await excluirAtivoFii(ativo.id);
    } catch {
      void alertar("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  const ativoVisualizado = selecionado ? (dados.ativosFii.find((a) => a.id === selecionado.id) ?? selecionado) : null;

  const filtrados = filtro === "todos" ? ativos : ativos.filter((a) => a.segmento === filtro);
  const segmentosPresentes = opcoesSegmentoFii.filter((o) => ativos.some((a) => a.segmento === o.valor));
  const maiorDividendo = [...ativos].sort((a, b) => dividendoEsperadoTotal(b) - dividendoEsperadoTotal(a))[0];

  return (
    <RolagemSegura contentContainerClassName="gap-3 p-4">
      <Botao titulo="Novo ativo" onPress={() => setFormularioAtivo({})} />

      {erroCotacoes ? <Text className="text-xs text-suave">{erroCotacoes}</Text> : null}

      {ativos.length > 0 ? (
        <View className="rounded-[20px] border border-borda bg-marca-clara p-4">
          <Text className="text-[10.5px] font-bold uppercase text-marca">Dividendo esperado este mês</Text>
          <Text className="my-1 text-2xl font-extrabold text-receita">
            {formatarMoeda(calcularDividendoEsperadoCarteira(ativos))}
          </Text>
          <Text className="text-xs text-suave">
            {maiorDividendo && dividendoEsperadoTotal(maiorDividendo) > 0
              ? `Maior: ${maiorDividendo.ticker} (${formatarMoeda(dividendoEsperadoTotal(maiorDividendo))}) · `
              : ""}
            DY médio {calcularDyMedioCarteira(ativos).toFixed(1).replace(".", ",")}%
          </Text>
          <Text className="mt-1 text-xs text-suave">Posição conhecida {formatarMoeda(calcularValorCarteiraFii(ativos))}</Text>
        </View>
      ) : null}

      {segmentosPresentes.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
          {[{ valor: "todos" as const, texto: "Todos" }, ...segmentosPresentes].map((o) => {
            const ativo = filtro === o.valor;
            return (
              <Pressable
                key={o.valor}
                onPress={() => setFiltro(o.valor)}
                className={`rounded-full px-3.5 py-2 ${ativo ? "bg-marca" : "bg-elevada"}`}
              >
                <Text className={`text-[12.5px] font-semibold ${ativo ? "text-marca-sobre" : "text-texto"}`}>{o.texto}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {ativos.length === 0 ? (
        <Text className="py-6 text-center text-suave">Cadastre o primeiro ativo para começar a acompanhar.</Text>
      ) : (
        <>
          <Text className="text-xs font-bold uppercase text-suave">Seus ativos</Text>
          {filtrados.map((ativo) => (
            <LinhaAtivoFii key={ativo.id} ativo={ativo} onPress={() => setSelecionado(ativo)} />
          ))}
        </>
      )}

      {ativos.length > 0 ? (
        <Botao titulo="Ver ranking por DY" variante="secundario" onPress={() => router.push("/investimentos/ranking" as never)} />
      ) : null}

      {ativoVisualizado ? (
        <VisaoAtivoFii
          ativo={ativoVisualizado}
          onFechar={() => setSelecionado(null)}
          onComprar={() => {
            setSelecionado(null);
            setComprando(ativoVisualizado);
          }}
          onRegistrarDividendo={() => {
            setSelecionado(null);
            setRegistrandoDividendo(ativoVisualizado);
          }}
          onEditar={() => {
            setSelecionado(null);
            setFormularioAtivo({ ativo: ativoVisualizado });
          }}
          onExcluir={() => {
            setSelecionado(null);
            void excluir(ativoVisualizado);
          }}
          onEditarDividendoEsperado={(valorPorCota) =>
            editarAtivoFii(ativoVisualizado.id, { dividendoEsperadoPorCota: valorPorCota })
          }
          onEditarPrecoAtual={(precoCota) =>
            editarAtivoFii(ativoVisualizado.id, { precoAtualCota: precoCota, precoAtualCotaDaApi: false })
          }
          onEditarCompra={(compra) => setEditandoCompra({ ativo: ativoVisualizado, compra })}
          onExcluirCompra={(compraId) => excluirCompraFii(ativoVisualizado.id, compraId)}
          onExcluirDividendo={(dividendoId) => excluirDividendoFii(ativoVisualizado.id, dividendoId)}
        />
      ) : null}

      {formularioAtivo ? (
        <FormularioAtivoFii
          key={formularioAtivo.ativo?.id ?? "novo"}
          inicial={formularioAtivo.ativo}
          onFechar={() => setFormularioAtivo(null)}
          onSalvar={(campos) =>
            formularioAtivo.ativo ? editarAtivoFii(formularioAtivo.ativo.id, campos) : adicionarAtivoFii(campos)
          }
        />
      ) : null}

      {comprando ? (
        <FormularioCompraFii
          ativo={comprando}
          contas={dados.contas}
          opcoesIniciais={opcoes}
          onFechar={() => setComprando(null)}
          onSalvar={(entrada, opts) => registrarCompraFii(comprando.id, entrada, opts)}
        />
      ) : null}

      {editandoCompra ? (
        <FormularioCompraFii
          ativo={editandoCompra.ativo}
          compra={editandoCompra.compra}
          contas={dados.contas}
          opcoesIniciais={opcoesDaCompra(editandoCompra.compra.id)}
          onFechar={() => setEditandoCompra(null)}
          onSalvar={(entrada, opts) => editarCompraFii(editandoCompra.ativo.id, editandoCompra.compra.id, entrada, opts)}
        />
      ) : null}

      {registrandoDividendo ? (
        <FormularioDividendoFii
          ativo={registrandoDividendo}
          contas={dados.contas}
          opcoesIniciais={opcoes}
          onFechar={() => setRegistrandoDividendo(null)}
          onSalvar={(entrada, opts) => registrarDividendoFii(registrandoDividendo.id, entrada, opts)}
        />
      ) : null}
    </RolagemSegura>
  );
}
