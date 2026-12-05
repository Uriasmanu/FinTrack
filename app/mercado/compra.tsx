import { useEffect, useMemo, useState } from "react";
import { Alert, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { Chips } from "@/components/chips";
import { CamposDespesa } from "@/components/mercado/campos-despesa";
import { LinhaCompra } from "@/components/mercado/linha-compra";
import { SecaoAjustes } from "@/components/mercado/secao-ajustes";
import { RolagemSegura } from "@/components/pagina";
import { SeletorData } from "@/components/seletor-data";
import { formatarMoeda } from "@/lib/calculos";
import { hojeISO } from "@/lib/datas";
import { compraParaEntrada } from "@/lib/mercado-compras";
import { opcoesPadraoDespesa } from "@/lib/mercado-despesa";
import { ROTULO_ORIGEM_COMPRA } from "@/lib/mercado-formato";
import {
  converterRascunho,
  lerRascunho,
  linhaRascunhoVazia,
  rascunhoDeCompra,
  rascunhoExpirado,
  rascunhoVazio,
  totalDoRascunho,
  type RascunhoCompra,
} from "@/lib/mercado-rascunho";
import { storage } from "@/lib/storage";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { OrigemCompra } from "@/types";

const ORIGENS = (Object.keys(ROTULO_ORIGEM_COMPRA) as OrigemCompra[]).map((valor) => ({
  valor,
  texto: ROTULO_ORIGEM_COMPRA[valor],
}));

export default function TelaCompra() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const dados = useFinanceStore((s) => s.dados);
  const salvarCompra = useFinanceStore((s) => s.salvarCompraMercado);
  const atualizarCompra = useFinanceStore((s) => s.atualizarCompraMercado);

  const edicao = id ? dados?.comprasMercado.find((c) => c.id === id) : undefined;
  const [rascunho, setRascunho] = useState<RascunhoCompra>(() => {
    if (edicao && dados) return rascunhoDeCompra(compraParaEntrada(edicao, dados.produtosMercado));
    const hoje = hojeISO();
    const salvo = lerRascunho(storage.lerRascunhoMercado());
    return salvo && !rascunhoExpirado(salvo, hoje) ? salvo : rascunhoVazio(hoje);
  });
  const [salvando, setSalvando] = useState(false);
  const [linhaSugerindo, setLinhaSugerindo] = useState<number | null>(null);
  const [opcoesDespesa, setOpcoesDespesa] = useState(() => (dados ? opcoesPadraoDespesa(dados) : null));

  useEffect(() => {
    if (!id) storage.salvarRascunhoMercado(JSON.stringify(rascunho));
  }, [id, rascunho]);

  const { total, completo } = useMemo(() => totalDoRascunho(rascunho), [rascunho]);

  if (!dados) return null;
  if (id && !edicao) return <Text className="p-4 text-suave">Compra não encontrada.</Text>;

  function atualizar(parcial: Partial<RascunhoCompra>) {
    setRascunho((r) => ({ ...r, ...parcial }));
  }

  async function salvar() {
    const { entrada, erros } = converterRascunho(rascunho);
    if (!entrada) {
      Alert.alert("Confira os dados", erros.join("\n"));
      return;
    }
    if (!id && (!opcoesDespesa?.contaId || !opcoesDespesa.categoriaId)) {
      Alert.alert("Confira os dados", "Escolha a conta e a categoria da despesa.");
      return;
    }
    setSalvando(true);
    try {
      if (id) await atualizarCompra(id, entrada);
      else {
        await salvarCompra(entrada, opcoesDespesa ?? undefined);
        storage.limparRascunhoMercado();
      }
      router.back();
    } catch {
      Alert.alert("Não foi possível salvar", "A compra não foi salva.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <RolagemSegura className="flex-1 bg-fundo" contentContainerClassName="gap-4 p-4">
      <SeletorData rotulo="Data" valor={rascunho.data} onChange={(data) => atualizar({ data })} />
      <View className="gap-1.5">
        <Text className="text-xs font-semibold uppercase tracking-wide text-suave">Origem</Text>
        <Chips<OrigemCompra> opcoes={ORIGENS} valor={rascunho.origem} onChange={(origem) => atualizar({ origem })} />
      </View>

      {rascunho.linhas.map((linha, i) => (
        <LinhaCompra
          key={i}
          linha={linha}
          produtos={dados.produtosMercado}
          compras={dados.comprasMercado.filter((c) => c.id !== id)}
          origem={rascunho.origem}
          sugerindo={linhaSugerindo === i}
          onSugerir={(ativo) => setLinhaSugerindo(ativo ? i : null)}
          onChange={(nova) => atualizar({ linhas: rascunho.linhas.map((l, n) => (n === i ? nova : l)) })}
          onRemover={() => {
            setLinhaSugerindo(null);
            atualizar({ linhas: rascunho.linhas.filter((_, n) => n !== i) });
          }}
        />
      ))}
      <Botao
        titulo="Adicionar item"
        variante="secundario"
        onPress={() => atualizar({ linhas: [...rascunho.linhas, linhaRascunhoVazia()] })}
      />

      <SecaoAjustes
        taxas={rascunho.taxas}
        descontos={rascunho.descontos}
        onTaxas={(taxas) => atualizar({ taxas })}
        onDescontos={(descontos) => atualizar({ descontos })}
      />
      <Campo rotulo="Observações" valor={rascunho.observacoes} onChangeText={(observacoes) => atualizar({ observacoes })} />
      {!id && opcoesDespesa ? <CamposDespesa opcoes={opcoesDespesa} onChange={setOpcoesDespesa} /> : null}

      <View className="flex-row items-center justify-between">
        <Text className="text-base text-suave">{completo ? "Total" : "Total parcial"}</Text>
        <Text className="text-2xl font-bold text-texto">{formatarMoeda(total)}</Text>
      </View>
      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
    </RolagemSegura>
  );
}
