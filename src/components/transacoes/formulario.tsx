import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { Botao } from "@/components/botao";
import { alertar } from "@/components/confirmacao";
import { CalculadoraValor } from "@/components/transacoes/calculadora-valor";
import { Campo } from "@/components/campo";
import { Chips } from "@/components/chips";
import { BolinhaCategoria } from "@/components/icone-categoria";
import { Interruptor } from "@/components/interruptor";
import { Segmento } from "@/components/segmento";
import { Seletor } from "@/components/seletor";
import { SeletorData } from "@/components/seletor-data";
import { deduzirAbastecimento } from "@/lib/abastecimento";
import { ehDespesaDeCombustivel } from "@/lib/carro";
import { formatarMoeda } from "@/lib/calculos";
import { hojeISO } from "@/lib/datas";
import type { DadosFormTransacao } from "@/lib/edicao-transacao";
import { CATEGORIA_ALIMENTACAO, SUBTIPO_IDS } from "@/lib/categorias-ids";
import { rotuloConta } from "@/lib/rotulos";
import { sugerirDescricoes, ultimaCategoriaPorDescricao } from "@/lib/sugestao-descricao";
import { idOuVazio, valorDigitado, validarTransacao, validarTransferencia } from "@/lib/validacao";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";
import type { Categoria, TipoRecorrencia, TipoTransacao, Transacao } from "@/types";

type ModoFormulario = TipoTransacao | "transferencia";

type Props = {
  inicial?: Transacao;
  rotuloBotao: string;
  mensagemErro: string;
  onSalvar: (dados: DadosFormTransacao) => Promise<void>;
};

const RECORRENCIAS: { valor: TipoRecorrencia; texto: string }[] = [
  { valor: "unica", texto: "Única" },
  { valor: "recorrente", texto: "Recorrente (mensal)" },
  { valor: "recorrente_personalizado", texto: "Recorrente (personalizado)" },
  { valor: "parcelado", texto: "Parcelado" },
];

function categoriasDoTipo(categorias: Categoria[], tipo: TipoTransacao): Categoria[] {
  return categorias.filter((c) => (c.tipo === tipo || c.tipo === "ambos") && !SUBTIPO_IDS.includes(c.id));
}

export function Formulario({ inicial, rotuloBotao, mensagemErro, onSalvar }: Props) {
  const dados = useFinanceStore((s) => s.dados);
  const registrarTransferencia = useFinanceStore((s) => s.registrarTransferencia);
  const router = useRouter();
  const cores = useCores();
  const compraMercadoId = inicial?.compraMercadoId;
  const [modo, setModo] = useState<ModoFormulario>(inicial?.tipo ?? "despesa");
  const transferencia = modo === "transferencia";
  const tipo: TipoTransacao = transferencia ? "despesa" : modo;
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [valor, setValor] = useState(inicial ? String(inicial.valor).replace(".", ",") : "");
  const [data, setData] = useState(inicial?.data ?? hojeISO());
  const [categoriaId, setCategoriaId] = useState(() =>
    idOuVazio(
      inicial?.categoriaId ?? "",
      categoriasDoTipo(dados?.categorias ?? [], inicial?.tipo ?? "despesa").map((c) => c.id)
    )
  );
  const [subtipoId, setSubtipoId] = useState(inicial?.subtipoId ?? "");
  const [contaId, setContaId] = useState(() =>
    idOuVazio(inicial?.contaId ?? dados?.contas[0]?.id ?? "", (dados?.contas ?? []).map((c) => c.id))
  );
  const [contaOrigemId, setContaOrigemId] = useState(() => dados?.contas[0]?.id ?? "");
  const [contaDestinoId, setContaDestinoId] = useState("");
  const [errosTransferencia, setErrosTransferencia] = useState<ReturnType<typeof validarTransferencia>>({});
  const [cartaoId, setCartaoId] = useState(() =>
    idOuVazio(inicial?.cartaoId ?? "", (dados?.cartoes ?? []).map((c) => c.id))
  );
  const [tipoRecorrencia, setTipoRecorrencia] = useState<TipoRecorrencia>(inicial?.tipoRecorrencia ?? "unica");
  const [parcelaAtual, setParcelaAtual] = useState(String(inicial?.parcelaAtual ?? 1));
  const [totalParcelas, setTotalParcelas] = useState(String(inicial?.totalParcelas ?? 1));
  const [intervaloDias, setIntervaloDias] = useState(inicial?.intervaloDias ? String(inicial.intervaloDias) : "");
  const [confirmada, setConfirmada] = useState(inicial?.confirmada ?? false);
  const [litros, setLitros] = useState(inicial?.litros ? String(inicial.litros).replace(".", ",") : "");
  const [km, setKm] = useState(inicial?.kmRodados ? String(inicial.kmRodados).replace(".", ",") : "");
  const [foraDaReserva, setForaDaReserva] = useState(inicial?.foraDaReserva ?? false);
  const [precoLitro, setPrecoLitro] = useState(inicial?.precoPorLitro ? String(inicial.precoPorLitro).replace(".", ",") : "");
  const [erros, setErros] = useState<ReturnType<typeof validarTransacao>>({});
  const [salvando, setSalvando] = useState(false);
  const [calculadoraAberta, setCalculadoraAberta] = useState(false);
  const [sugerindoDescricao, setSugerindoDescricao] = useState(false);

  if (!dados) return null;
  const combustivel = !transferencia && ehDespesaDeCombustivel({ tipo, categoriaId });
  const sugestoesDescricao =
    !transferencia && tipo === "despesa" && sugerindoDescricao ? sugerirDescricoes(dados.transacoes, "despesa", descricao) : [];

  function escolherDescricao(sugestao: string) {
    setSugerindoDescricao(false);
    setDescricao(sugestao);
    const categoriaSugerida = ultimaCategoriaPorDescricao(dados!.transacoes, "despesa", sugestao);
    if (categoriaSugerida && categoriasDo(tipo).some((c) => c.id === categoriaSugerida)) {
      setCategoriaId(categoriaSugerida);
    }
  }

  function categoriasDo(t: TipoTransacao) {
    return categoriasDoTipo(dados!.categorias, t);
  }

  function deduzirDoFormulario() {
    const numero = (texto: string) => (texto.trim() ? valorDigitado(texto) : undefined);
    return deduzirAbastecimento({ valor: numero(valor), litros: numero(litros), precoPorLitro: numero(precoLitro) });
  }

  const qtdParcelas = Number(totalParcelas) - Number(parcelaAtual) + 1;
  const valorParcela = valorDigitado(valor);
  const resumoParcelado =
    tipoRecorrencia === "parcelado" && qtdParcelas > 0 && valorParcela > 0
      ? `${qtdParcelas}x de ${formatarMoeda(valorParcela)} = ${formatarMoeda(valorParcela * qtdParcelas)}`
      : null;
  const deduzido = combustivel ? deduzirDoFormulario() : null;
  const dicaAbastecimento = !deduzido
    ? null
    : !litros.trim()
      ? `Litros estimados: ${String(deduzido.litros).replace(".", ",")}`
      : !precoLitro.trim()
        ? `Preço por litro: R$ ${String(deduzido.precoPorLitro).replace(".", ",")}`
        : null;

  function mudarModo(novo: ModoFormulario) {
    setModo(novo);
    if (novo === "transferencia") {
      setCartaoId("");
      return;
    }
    const lista = categoriasDo(novo);
    if (!lista.some((c) => c.id === categoriaId)) setCategoriaId(lista[0]?.id ?? "");
    if (novo !== "despesa") setCartaoId("");
  }

  /** Compra no cartão sempre fica ligada à conta que a fatura debita. */
  function mudarCartao(novoCartaoId: string) {
    setCartaoId(novoCartaoId);
    const cartao = dados!.cartoes.find((c) => c.id === novoCartaoId);
    if (cartao) setContaId(cartao.contaId);
  }

  async function salvarTransferencia() {
    const encontrados = validarTransferencia({ valor, data, contaOrigemId, contaDestinoId });
    setErrosTransferencia(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setSalvando(true);
    try {
      await registrarTransferencia({
        data,
        valor: valorDigitado(valor),
        contaOrigemId,
        contaDestinoId,
        descricao: descricao.trim() || undefined,
        confirmada,
      });
      router.back();
    } catch {
      void alertar("Não foi possível salvar", mensagemErro);
    } finally {
      setSalvando(false);
    }
  }

  async function salvar() {
    if (transferencia) {
      await salvarTransferencia();
      return;
    }
    const numeroOuZero = (texto: string) => (texto.trim() === "" ? 0 : Number(texto));
    const encontrados = validarTransacao({
      descricao,
      valor,
      data,
      categoriaId,
      contaId,
      tipoRecorrencia,
      parcelaAtual: numeroOuZero(parcelaAtual),
      totalParcelas: numeroOuZero(totalParcelas),
      intervaloDias: intervaloDias.trim() === "" ? null : Number(intervaloDias),
      litros: combustivel ? litros : undefined,
      km: combustivel ? km : undefined,
      precoPorLitro: combustivel ? precoLitro : undefined,
    });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    const parcelado = tipoRecorrencia === "parcelado";
    const abastecimento = combustivel ? deduzirDoFormulario() : null;
    setSalvando(true);
    try {
      await onSalvar({
        tipo,
        tipoRecorrencia,
        descricao: descricao.trim(),
        valor: compraMercadoId ? (dados!.transacoes.find((t) => t.id === inicial?.id)?.valor ?? inicial!.valor) : valorDigitado(valor),
        data,
        categoriaId,
        subtipoId: categoriaId === CATEGORIA_ALIMENTACAO && subtipoId ? subtipoId : null,
        contaId,
        cartaoId: cartaoId || null,
        parcelaAtual: parcelado ? Number(parcelaAtual) : 1,
        totalParcelas: parcelado ? Number(totalParcelas) : 1,
        intervaloDias: tipoRecorrencia === "recorrente_personalizado" ? Number(intervaloDias) : null,
        confirmada: cartaoId ? true : tipoRecorrencia === "unica" ? confirmada : (inicial?.confirmada ?? false),
        litros: abastecimento?.litros,
        precoPorLitro: abastecimento?.precoPorLitro,
        foraDaReserva: combustivel && foraDaReserva ? true : undefined,
        kmRodados: combustivel && km.trim() ? valorDigitado(km) : undefined,
      });
    } catch {
      void alertar("Não foi possível salvar", mensagemErro);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <View className="gap-4 p-4">
      <Segmento<ModoFormulario>
        opcoes={[
          { valor: "despesa", texto: "Despesa", classeAtiva: "text-despesa" },
          { valor: "receita", texto: "Receita", classeAtiva: "text-receita" },
          ...(inicial ? [] : [{ valor: "transferencia" as const, texto: "Transferência" }]),
        ]}
        valor={modo}
        onChange={mudarModo}
      />
      <View className="items-center gap-1 py-2">
        <Text className="text-sm text-suave">{tipoRecorrencia === "parcelado" ? "Valor da parcela" : "Valor"}</Text>
        <View className="flex-row items-center justify-center gap-2">
          <Text className={`text-2xl font-bold ${transferencia ? "text-texto" : tipo === "receita" ? "text-receita" : "text-despesa"}`}>R$</Text>
          <TextInput
            value={valor}
            onChangeText={setValor}
            editable={!compraMercadoId}
            keyboardType="decimal-pad"
            placeholder="0,00"
            placeholderTextColor={cores.suave}
            className={`min-w-[120px] text-center text-5xl font-bold ${transferencia ? "text-texto" : tipo === "receita" ? "text-receita" : "text-despesa"}`}
          />
          {compraMercadoId ? null : (
            <Pressable onPress={() => setCalculadoraAberta(true)} accessibilityLabel="Abrir calculadora" className="p-2 active:opacity-70">
              <Ionicons name="calculator-outline" size={26} color={cores.marca} />
            </Pressable>
          )}
        </View>
        {compraMercadoId ? (
          <Pressable
            onPress={() => router.push({ pathname: "/mercado/compra", params: { id: compraMercadoId } } as never)}
            className="active:opacity-70"
          >
            <Text className="text-sm font-semibold text-marca">Editar itens da compra</Text>
          </Pressable>
        ) : null}
        {calculadoraAberta ? (
          <CalculadoraValor
            valorInicial={valor}
            onFechar={() => setCalculadoraAberta(false)}
            onUsar={(v) => {
              setValor(String(v).replace(".", ","));
              setCalculadoraAberta(false);
            }}
          />
        ) : null}
        {resumoParcelado && !transferencia ? <Text className="text-sm font-semibold text-suave">Total: {resumoParcelado}</Text> : null}
        {(transferencia ? errosTransferencia.valor : erros.valor) ? (
          <Text className="text-xs text-despesa">{transferencia ? errosTransferencia.valor : erros.valor}</Text>
        ) : null}
      </View>
      <View className="gap-1.5">
        <Campo
          rotulo="Descrição"
          valor={descricao}
          onChangeText={(texto) => {
            if (!transferencia && tipo === "despesa") setSugerindoDescricao(true);
            setDescricao(texto);
          }}
          erro={erros.descricao}
          placeholder="Ex: Salário, Aluguel..."
        />
        {sugestoesDescricao.map((s) => (
          <Pressable key={s} onPress={() => escolherDescricao(s)} className="rounded-xl bg-elevada px-3 py-2.5 active:opacity-70">
            <Text className="text-sm text-texto">{s}</Text>
          </Pressable>
        ))}
      </View>
      {!transferencia ? (
        <View className="gap-1.5">
          <Text className="text-xs font-semibold uppercase tracking-wide text-suave">Categoria</Text>
          <View className="flex-row flex-wrap gap-2">
            {categoriasDo(tipo).map((c) => {
              const ativa = c.id === categoriaId;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setCategoriaId(c.id)}
                  className={`w-[22.5%] items-center gap-1.5 rounded-2xl border-2 px-1 py-2.5 ${ativa ? "border-marca bg-marca-clara" : "border-transparent bg-superficie"}`}
                >
                  <BolinhaCategoria cor={c.cor} icone={c.icone} tamanho={36} />
                  <Text className={`text-xs ${ativa ? "font-bold text-texto" : "text-suave"}`} numberOfLines={1}>
                    {c.nome}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {erros.categoriaId ? <Text className="text-xs text-despesa">{erros.categoriaId}</Text> : null}
        </View>
      ) : null}
      {combustivel ? (
        <View className="gap-3">
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Campo rotulo="Litros" valor={litros} onChangeText={setLitros} teclado="decimal-pad" erro={erros.litros} placeholder="Opcional" />
            </View>
            <View className="flex-1">
              <Campo
                rotulo="Preço por litro"
                valor={precoLitro}
                onChangeText={setPrecoLitro}
                teclado="decimal-pad"
                erro={erros.precoPorLitro}
                placeholder="Opcional"
              />
            </View>
          </View>
          {dicaAbastecimento ? <Text className="text-xs text-suave">{dicaAbastecimento}</Text> : null}
          <Campo rotulo="Km rodados" valor={km} onChangeText={setKm} teclado="decimal-pad" erro={erros.km} placeholder="Opcional" />
          <Interruptor rotulo="Não foi perto da reserva" valor={foraDaReserva} onChange={setForaDaReserva} />
        </View>
      ) : null}
      {!transferencia && categoriaId === CATEGORIA_ALIMENTACAO ? (
        <Seletor
          rotulo="Subtipo"
          valor={subtipoId}
          opcoes={[
            { valor: "", texto: "Nenhum" },
            ...dados.categorias.filter((c) => SUBTIPO_IDS.includes(c.id)).map((c) => ({ valor: c.id, texto: c.nome })),
          ]}
          onChange={setSubtipoId}
        />
      ) : null}
      <SeletorData rotulo="Data" valor={data} onChange={setData} erro={transferencia ? errosTransferencia.data : erros.data} />
      {transferencia ? (
        <>
          <Seletor
            rotulo="Conta de origem"
            valor={contaOrigemId}
            opcoes={dados.contas.map((c) => ({ valor: c.id, texto: rotuloConta(c) }))}
            onChange={setContaOrigemId}
            erro={errosTransferencia.contaOrigemId}
          />
          <Seletor
            rotulo="Conta de destino"
            valor={contaDestinoId}
            opcoes={dados.contas.map((c) => ({ valor: c.id, texto: rotuloConta(c) }))}
            onChange={setContaDestinoId}
            erro={errosTransferencia.contaDestinoId}
          />
        </>
      ) : (
        <Seletor
          rotulo="Conta"
          valor={contaId}
          opcoes={dados.contas.map((c) => ({ valor: c.id, texto: rotuloConta(c) }))}
          onChange={setContaId}
          erro={erros.contaId}
          desabilitado={!!cartaoId}
        />
      )}
      {!transferencia && tipo === "despesa" && dados.cartoes.length > 0 ? (
        <Seletor
          rotulo="Cartão (opcional)"
          valor={cartaoId}
          opcoes={[{ valor: "", texto: "Nenhum" }, ...dados.cartoes.map((c) => ({ valor: c.id, texto: c.nome }))]}
          onChange={mudarCartao}
        />
      ) : null}
      {!transferencia ? (
        <>
          <View className="gap-1.5">
            <Text className="text-xs font-semibold uppercase tracking-wide text-suave">Recorrência</Text>
            <Chips<TipoRecorrencia> opcoes={RECORRENCIAS} valor={tipoRecorrencia} onChange={setTipoRecorrencia} />
          </View>
          {tipoRecorrencia === "parcelado" ? (
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Campo rotulo="Parcela atual" valor={parcelaAtual} onChangeText={setParcelaAtual} teclado="number-pad" erro={erros.parcelaAtual} />
              </View>
              <View className="flex-1">
                <Campo rotulo="Total de parcelas" valor={totalParcelas} onChangeText={setTotalParcelas} teclado="number-pad" erro={erros.totalParcelas} />
              </View>
            </View>
          ) : null}
          {tipoRecorrencia === "recorrente_personalizado" ? (
            <Campo
              rotulo="Repetir a cada (dias)"
              valor={intervaloDias}
              onChangeText={setIntervaloDias}
              teclado="number-pad"
              erro={erros.intervaloDias}
              placeholder="Ex: 25"
            />
          ) : null}
        </>
      ) : null}
      {(transferencia || tipoRecorrencia === "unica") && !cartaoId ? (
        <Interruptor rotulo="Transação efetivada" valor={confirmada} onChange={setConfirmada} />
      ) : null}
      <Botao titulo={salvando ? "Salvando..." : rotuloBotao} desabilitado={salvando} onPress={() => void salvar()} />
    </View>
  );
}
