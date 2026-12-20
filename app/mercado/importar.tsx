import { useMemo, useState } from "react";
import { Share, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { Cartao } from "@/components/cartao";
import { alertar } from "@/components/confirmacao";
import { CamposDespesa } from "@/components/mercado/campos-despesa";
import { RolagemSegura } from "@/components/pagina";
import { formatarData, formatarMoeda } from "@/lib/calculos";
import { ROTULO_ORIGEM_COMPRA } from "@/lib/mercado-formato";
import {
  conferirImportacao,
  gerarInstrucoesIA,
  lerImportacaoJson,
  type ImportacaoCompra,
} from "@/lib/mercado-importacao";
import { opcoesPadraoDespesa } from "@/lib/mercado-despesa";
import { calcularSubtotalItem } from "@/lib/mercado-precos";
import { aplicarCatalogoNasLinhas } from "@/lib/mercado-produtos";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";

export default function ImportarCompra() {
  const router = useRouter();
  const cores = useCores();
  const dados = useFinanceStore((s) => s.dados);
  const salvarCompra = useFinanceStore((s) => s.salvarCompraMercado);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [importacao, setImportacao] = useState<ImportacaoCompra | null>(null);
  const [semMarca, setSemMarca] = useState<number[]>([]);
  const [marcasDigitadas, setMarcasDigitadas] = useState<Record<number, string>>({});
  const [salvando, setSalvando] = useState(false);
  const [opcoesDespesa, setOpcoesDespesa] = useState(() => (dados ? opcoesPadraoDespesa(dados) : null));

  const conferencia = useMemo(
    () => (importacao && dados ? conferirImportacao(importacao, dados.produtosMercado, dados.comprasMercado) : null),
    [importacao, dados]
  );
  if (!dados) return null;

  async function escolherArquivo() {
    try {
      const escolha = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
      if (escolha.canceled) return;
      setTexto(await new File(escolha.assets[0].uri).text());
      setErro(null);
    } catch {
      void alertar("Importação", "Não foi possível ler o arquivo.");
    }
  }

  function conferir() {
    const resultado = lerImportacaoJson(texto);
    if (!resultado.ok) {
      setErro(resultado.erro);
      return;
    }
    setErro(null);
    setSemMarca(
      resultado.importacao.entrada.linhas.flatMap((l, i) => (l.marca ? [] : [i]))
    );
    setMarcasDigitadas({});
    setImportacao(resultado.importacao);
  }

  function preencherMarca(indice: number, marca: string) {
    setMarcasDigitadas((atual) => ({ ...atual, [indice]: marca }));
    setImportacao((atual) =>
      atual
        ? {
            ...atual,
            entrada: {
              ...atual.entrada,
              linhas: atual.entrada.linhas.map((l, i) => (i === indice ? { ...l, marca: marca.trim() || undefined } : l)),
            },
          }
        : atual
    );
  }

  async function salvar() {
    if (!importacao || !opcoesDespesa) return;
    if (!opcoesDespesa.contaId || !opcoesDespesa.categoriaId) {
      void alertar("Confira os dados", "Escolha a conta e a categoria da despesa.");
      return;
    }
    setSalvando(true);
    try {
      const { entrada } = importacao;
      await salvarCompra(
        { ...entrada, linhas: aplicarCatalogoNasLinhas(entrada.linhas, dados!.produtosMercado) },
        opcoesDespesa
      );
      router.back();
    } catch {
      void alertar("Não foi possível salvar", "A compra não foi salva.");
    } finally {
      setSalvando(false);
    }
  }

  if (!importacao || !conferencia) {
    return (
      <RolagemSegura className="flex-1 bg-fundo" contentContainerClassName="gap-3 p-4">
        <Text className="text-sm text-suave">
          Tire um print do pedido, peça para uma IA converter em JSON com as instruções abaixo e cole o resultado aqui.
        </Text>
        <Botao
          titulo="Instruções para a IA"
          variante="secundario"
          onPress={() => void Share.share({ message: gerarInstrucoesIA(dados.produtosMercado) })}
        />
        <TextInput
          value={texto}
          onChangeText={setTexto}
          multiline
          placeholder="Cole o JSON aqui"
          placeholderTextColor={cores.suave}
          textAlignVertical="top"
          className="h-48 rounded-2xl border border-borda bg-superficie p-4 text-sm text-texto"
        />
        {erro ? <Text className="text-sm text-despesa">{erro}</Text> : null}
        <Botao titulo="Escolher arquivo" variante="secundario" onPress={() => void escolherArquivo()} />
        <Botao titulo="Conferir" desabilitado={!texto.trim()} onPress={conferir} />
      </RolagemSegura>
    );
  }

  const { entrada } = importacao;
  return (
    <RolagemSegura className="flex-1 bg-fundo" contentContainerClassName="gap-3 p-4">
      <Cartao>
        <Text className="text-base font-semibold text-texto">
          {ROTULO_ORIGEM_COMPRA[entrada.origem]} · {formatarData(entrada.data)}
        </Text>
        {entrada.linhas.map((l, i) => (
          <View key={i} className="flex-row justify-between gap-2">
            <Text className="flex-1 text-sm text-texto">
              {l.nome}
              {l.marca ? ` — ${l.marca}` : ""} ({l.quantidade} × {l.embalagem.valor} {l.embalagem.unidade})
            </Text>
            <Text className="text-sm text-texto">{formatarMoeda(calcularSubtotalItem(l))}</Text>
          </View>
        ))}
        {entrada.taxas.map((t, i) => (
          <Text key={`t${i}`} className="text-sm text-suave">
            {t.descricao || "Taxa"}: {formatarMoeda(t.valor)}
          </Text>
        ))}
        {entrada.descontos.map((d, i) => (
          <Text key={`d${i}`} className="text-sm text-suave">
            {d.descricao || "Desconto"}: −{formatarMoeda(d.valor)}
          </Text>
        ))}
        <Text className="pt-1 text-lg font-bold text-texto">Total {formatarMoeda(conferencia.totalCalculado)}</Text>
      </Cartao>

      {conferencia.divergenciaTotal !== null ? (
        <Cartao>
          <Text className="text-sm font-semibold text-alerta">
            O total informado ({formatarMoeda(importacao.totalPago ?? 0)}) difere do calculado em{" "}
            {formatarMoeda(Math.abs(conferencia.divergenciaTotal))}. A IA pode ter lido algum valor errado.
          </Text>
        </Cartao>
      ) : null}
      {conferencia.possivelDuplicada ? (
        <Cartao>
          <Text className="text-sm font-semibold text-alerta">
            Já existe uma compra {ROTULO_ORIGEM_COMPRA[entrada.origem]} em {formatarData(entrada.data)} com o mesmo total.
          </Text>
        </Cartao>
      ) : null}
      {conferencia.produtosNovos.length > 0 ? (
        <Cartao>
          <Text className="text-sm font-semibold text-texto">Produtos novos</Text>
          {conferencia.produtosNovos.map((n) => {
            const l = entrada.linhas[n.indice];
            return (
              <Text key={n.indice} className="text-sm text-suave">
                {l.nome}
                {l.marca ? ` — ${l.marca}` : ""}
                {n.parecidos.length > 0
                  ? ` (parecido com: ${n.parecidos.map((p) => (p.marca ? `${p.nome} — ${p.marca}` : p.nome)).join(", ")})`
                  : ""}
              </Text>
            );
          })}
        </Cartao>
      ) : null}
      {semMarca.length > 0 ? (
        <Cartao>
          <Text className="text-sm font-semibold text-texto">Itens sem marca</Text>
          {semMarca.map((i) => (
            <Campo
              key={i}
              rotulo={entrada.linhas[i].nome}
              valor={marcasDigitadas[i] ?? ""}
              onChangeText={(m) => preencherMarca(i, m)}
              placeholder="Marca (opcional)"
            />
          ))}
        </Cartao>
      ) : null}

      {opcoesDespesa ? <CamposDespesa opcoes={opcoesDespesa} onChange={setOpcoesDespesa} /> : null}
      <Botao titulo={salvando ? "Salvando..." : "Salvar compra"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Voltar e corrigir" variante="secundario" onPress={() => setImportacao(null)} />
    </RolagemSegura>
  );
}
