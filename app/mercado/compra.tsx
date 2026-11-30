import { useEffect, useMemo, useState } from "react";
import { Alert, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { Chips } from "@/components/chips";
import { LinhaCompra } from "@/components/mercado/linha-compra";
import { SecaoAjustes } from "@/components/mercado/secao-ajustes";
import { RolagemSegura } from "@/components/pagina";
import { SeletorData } from "@/components/seletor-data";
import { formatarMoeda } from "@/lib/calculos";
import { hojeISO } from "@/lib/datas";
import { compraParaEntrada } from "@/lib/mercado-compras";
import { ROTULO_ORIGEM_COMPRA } from "@/lib/mercado-formato";
import { calcularSubtotalItem } from "@/lib/mercado-precos";
import {
  converterRascunho,
  lerRascunho,
  linhaRascunhoVazia,
  rascunhoDeCompra,
  rascunhoVazio,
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
    return lerRascunho(storage.lerRascunhoMercado()) ?? rascunhoVazio(hojeISO());
  });
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!id) storage.salvarRascunhoMercado(JSON.stringify(rascunho));
  }, [id, rascunho]);

  const total = useMemo(() => {
    const { entrada } = converterRascunho(rascunho);
    if (!entrada) return null;
    return (
      entrada.linhas.reduce((soma, l) => soma + calcularSubtotalItem(l), 0) +
      entrada.taxas.reduce((soma, t) => soma + t.valor, 0) -
      entrada.descontos.reduce((soma, d) => soma + d.valor, 0)
    );
  }, [rascunho]);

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
    setSalvando(true);
    try {
      if (id) await atualizarCompra(id, entrada);
      else {
        await salvarCompra(entrada);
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
          onChange={(nova) => atualizar({ linhas: rascunho.linhas.map((l, n) => (n === i ? nova : l)) })}
          onRemover={() => atualizar({ linhas: rascunho.linhas.filter((_, n) => n !== i) })}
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

      <View className="flex-row items-center justify-between">
        <Text className="text-base text-suave">Total</Text>
        <Text className="text-2xl font-bold text-texto">{total === null ? "—" : formatarMoeda(total)}</Text>
      </View>
      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
    </RolagemSegura>
  );
}
