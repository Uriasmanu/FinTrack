import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { Cartao } from "@/components/cartao";
import { confirmar } from "@/components/confirmacao";
import { DetalheAtivoFii } from "@/components/investimentos/detalhe-ativo-fii";
import { FormularioAtivoFii } from "@/components/investimentos/formulario-ativo-fii";
import { FormularioCompraFii } from "@/components/investimentos/formulario-compra-fii";
import { FormularioDividendoFii } from "@/components/investimentos/formulario-dividendo-fii";
import { CartaoAtivoFii } from "@/components/investimentos/cartao-ativo-fii";
import { VisaoAtivoFii } from "@/components/investimentos/visao-ativo-fii";
import { RolagemSegura } from "@/components/pagina";
import { formatarMoeda } from "@/lib/calculos";
import { calcularDyMedioCarteira, calcularTotalDividendosMensal, calcularValorCarteiraFii } from "@/lib/calculos-fii";
import { opcoesPadraoFii } from "@/lib/fii-transacoes";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { AtivoFii } from "@/types";

export default function TelaInvestimentos() {
  const dados = useFinanceStore((s) => s.dados);
  const adicionarAtivoFii = useFinanceStore((s) => s.adicionarAtivoFii);
  const editarAtivoFii = useFinanceStore((s) => s.editarAtivoFii);
  const excluirAtivoFii = useFinanceStore((s) => s.excluirAtivoFii);
  const registrarCompraFii = useFinanceStore((s) => s.registrarCompraFii);
  const excluirCompraFii = useFinanceStore((s) => s.excluirCompraFii);
  const registrarDividendoFii = useFinanceStore((s) => s.registrarDividendoFii);
  const excluirDividendoFii = useFinanceStore((s) => s.excluirDividendoFii);
  const atualizarCotacoesFii = useFinanceStore((s) => s.atualizarCotacoesFii);

  const [selecionado, setSelecionado] = useState<AtivoFii | null>(null);
  const [formularioAtivo, setFormularioAtivo] = useState<{ ativo?: AtivoFii } | null>(null);
  const [comprando, setComprando] = useState<AtivoFii | null>(null);
  const [registrandoDividendo, setRegistrandoDividendo] = useState<AtivoFii | null>(null);
  const [vendoDetalhe, setVendoDetalhe] = useState<AtivoFii | null>(null);
  const [erroCotacoes, setErroCotacoes] = useState<string | null>(null);

  useEffect(() => {
    if (!dados) return;
    void atualizarCotacoesFii().then((r) => setErroCotacoes(r.erro ?? null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atualizarCotacoesFii, dados !== null]);

  if (!dados) return null;

  const ativos = dados.ativosFii.filter((a) => a.ativo);
  const opcoes = opcoesPadraoFii(dados);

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
      Alert.alert("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  const ativoVisualizado = selecionado ? (dados.ativosFii.find((a) => a.id === selecionado.id) ?? selecionado) : null;

  return (
    <RolagemSegura contentContainerClassName="gap-3 p-4">
      <Botao titulo="Novo ativo" onPress={() => setFormularioAtivo({})} />

      {erroCotacoes ? <Text className="text-xs text-suave">{erroCotacoes}</Text> : null}

      {ativos.length > 0 ? (
        <Cartao>
          <View className="flex-row justify-between">
            <View>
              <Text className="text-xs text-suave">Posição conhecida</Text>
              <Text className="text-lg font-bold text-texto">{formatarMoeda(calcularValorCarteiraFii(ativos))}</Text>
            </View>
            <View>
              <Text className="text-xs text-suave">Dividendo/mês</Text>
              <Text className="text-lg font-bold text-texto">{formatarMoeda(calcularTotalDividendosMensal(ativos))}</Text>
            </View>
            <View>
              <Text className="text-xs text-suave">DY médio</Text>
              <Text className="text-lg font-bold text-texto">{calcularDyMedioCarteira(ativos).toFixed(1)}%</Text>
            </View>
          </View>
        </Cartao>
      ) : null}

      {ativos.length === 0 ? (
        <Text className="py-6 text-center text-suave">Cadastre o primeiro ativo para começar a acompanhar.</Text>
      ) : (
        ativos.map((ativo) => (
          <CartaoAtivoFii
            key={ativo.id}
            ativo={ativo}
            onPress={() => setSelecionado(ativo)}
            onEditarDividendoEsperado={(valorPorCota) => editarAtivoFii(ativo.id, { dividendoEsperadoPorCota: valorPorCota })}
            onEditarPrecoAtual={(precoCota) =>
              editarAtivoFii(ativo.id, { precoAtualCota: precoCota, precoAtualCotaDaApi: false })
            }
          />
        ))
      )}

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
          onVerHistorico={() => {
            setSelecionado(null);
            setVendoDetalhe(ativoVisualizado);
          }}
          onExcluir={() => {
            setSelecionado(null);
            void excluir(ativoVisualizado);
          }}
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

      {registrandoDividendo ? (
        <FormularioDividendoFii
          ativo={registrandoDividendo}
          contas={dados.contas}
          opcoesIniciais={opcoes}
          onFechar={() => setRegistrandoDividendo(null)}
          onSalvar={(entrada, opts) => registrarDividendoFii(registrandoDividendo.id, entrada, opts)}
        />
      ) : null}

      {vendoDetalhe ? (
        <DetalheAtivoFii
          ativo={dados.ativosFii.find((a) => a.id === vendoDetalhe.id) ?? vendoDetalhe}
          onFechar={() => setVendoDetalhe(null)}
          onExcluirCompra={(compraId) => excluirCompraFii(vendoDetalhe.id, compraId)}
          onExcluirDividendo={(dividendoId) => excluirDividendoFii(vendoDetalhe.id, dividendoId)}
        />
      ) : null}
    </RolagemSegura>
  );
}
