import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { Botao } from "@/components/botao";
import { alertar } from "@/components/confirmacao";
import { CalculadoraValor } from "@/components/transacoes/calculadora-valor";
import { Campo } from "@/components/campo";
import { Chips } from "@/components/chips";
import { Interruptor } from "@/components/interruptor";
import { Segmento } from "@/components/segmento";
import { Seletor } from "@/components/seletor";
import { SeletorCategoria } from "@/components/transacoes/seletor-categoria";
import { SeletorData } from "@/components/seletor-data";
import { deduzirAbastecimento } from "@/lib/abastecimento";
import { ehDespesaDeCombustivel } from "@/lib/carro";
import { formatarMoeda } from "@/lib/calculos";
import { hojeISO } from "@/lib/datas";
import { mascararMoeda } from "@/lib/mascara-moeda";
import type { DadosFormTransacao } from "@/lib/edicao-transacao";
import { CATEGORIA_ALIMENTACAO, SUBTIPO_IDS } from "@/lib/categorias-ids";
import { resumoRecorrencia } from "@/lib/resumo-recorrencia";
import { rotuloConta } from "@/lib/rotulos";
import { avisoSaldoMinimo, saldoProjetado } from "@/lib/saldo-minimo";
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

const TIPOS_DE_REPETICAO: { valor: TipoRecorrencia; texto: string }[] = [
  { valor: "recorrente", texto: "Todo mês" },
  { valor: "parcelado", texto: "Parcelada" },
  { valor: "recorrente_personalizado", texto: "A cada N dias" },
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
  const [valor, setValor] = useState(inicial ? mascararMoeda(inicial.valor.toFixed(2)) : "");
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
  const [km, setKm] = useState(inicial?.kmHodometro ? String(inicial.kmHodometro).replace(".", ",") : "");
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
  const resumoDaRepeticao = resumoRecorrencia({
    tipoRecorrencia,
    data,
    parcelaAtual: Number(parcelaAtual),
    totalParcelas: Number(totalParcelas),
    intervaloDias: intervaloDias.trim() === "" ? null : Number(intervaloDias),
  });
  const deduzido = combustivel ? deduzirDoFormulario() : null;
  const dicaAbastecimento = !deduzido
    ? null
    : !litros.trim()
      ? `Litros estimados: ${String(deduzido.litros).replace(".", ",")}`
      : !precoLitro.trim()
        ? `Preço por litro: R$ ${String(deduzido.precoPorLitro).replace(".", ",")}`
        : null;

  function situacaoDoMinimo() {
    const conta = dados!.contas.find((c) => c.id === (transferencia ? contaOrigemId : contaId));
    if (!conta || tipo !== "despesa" || cartaoId || !(valorParcela > 0)) return null;
    const outras = dados!.transacoes.filter((t) => t.id !== inicial?.id);
    const nova = { tipo, valor: valorParcela, data, contaId: conta.id, cartaoId: null };
    const aviso = avisoSaldoMinimo(conta, [...outras, nova], data);
    if (!aviso) return null;
    return { conta, saldoAntes: saldoProjetado(conta, outras, data) };
  }

  const abaixoDoMinimo = situacaoDoMinimo();

  function fatosDoMinimo() {
    if (!abaixoDoMinimo) return [];
    const { conta, saldoAntes } = abaixoDoMinimo;
    const saldoDepois = saldoAntes - valorParcela;
    return [
      `Conta: ${conta.banco}`,
      `Saldo projetado do mês sem este lançamento: ${formatarMoeda(saldoAntes)}`,
      `Saldo projetado com este lançamento: ${formatarMoeda(saldoDepois)}`,
      `Seu mínimo: ${formatarMoeda(conta.saldoMinimo!)}`,
    ];
  }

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

  function escolherContaOuCartao(valor: string) {
    const [origem, id] = [valor.slice(0, valor.indexOf(":")), valor.slice(valor.indexOf(":") + 1)];
    if (origem === "cartao") {
      mudarCartao(id);
      return;
    }
    setCartaoId("");
    setContaId(id);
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
        kmHodometro: combustivel && km.trim() ? valorDigitado(km) : undefined,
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
            onChangeText={(texto) => setValor(mascararMoeda(texto))}
            editable={!compraMercadoId}
            keyboardType="number-pad"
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
            valorInicial={valor.replace(/\./g, "")}
            onFechar={() => setCalculadoraAberta(false)}
            onUsar={(v) => {
              setValor(mascararMoeda(v.toFixed(2)));
              setCalculadoraAberta(false);
            }}
          />
        ) : null}
        {resumoParcelado && !transferencia ? <Text className="text-sm font-semibold text-suave">Total: {resumoParcelado}</Text> : null}
        {(transferencia ? errosTransferencia.valor : erros.valor) ? (
          <Text className="text-xs text-despesa">{transferencia ? errosTransferencia.valor : erros.valor}</Text>
        ) : null}
        {abaixoDoMinimo ? (
          <View className="gap-1.5 self-stretch rounded-2xl bg-alerta/15 px-3.5 py-3">
            <Text className="text-sm font-bold text-alerta">
              {`Tem certeza que quer gastar ${formatarMoeda(valorParcela)}?`}
            </Text>
            {fatosDoMinimo().map((fato) => (
              <Text key={fato} className="text-[13px] text-texto">
                {fato}
              </Text>
            ))}
          </View>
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
        <SeletorCategoria categorias={categoriasDo(tipo)} valor={categoriaId} onChange={setCategoriaId} erro={erros.categoriaId} />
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
          <Campo rotulo="Km do hodômetro" valor={km} onChangeText={setKm} teclado="decimal-pad" erro={erros.km} placeholder="Opcional" />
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
          valor={cartaoId ? `cartao:${cartaoId}` : `conta:${contaId}`}
          opcoes={[
            ...dados.contas.map((c) => ({ valor: `conta:${c.id}`, texto: rotuloConta(c) })),
            ...(tipo === "despesa" ? dados.cartoes.map((c) => ({ valor: `cartao:${c.id}`, texto: `Cartão · ${c.nome}` })) : []),
          ]}
          onChange={escolherContaOuCartao}
          erro={erros.contaId}
        />
      )}
      {!transferencia ? (
        <>
          <Interruptor
            rotulo="Repetir esta transação"
            valor={tipoRecorrencia !== "unica"}
            onChange={(ligado) => setTipoRecorrencia(ligado ? "recorrente" : "unica")}
          />
          {tipoRecorrencia !== "unica" ? (
            <Chips<TipoRecorrencia> opcoes={TIPOS_DE_REPETICAO} valor={tipoRecorrencia} onChange={setTipoRecorrencia} />
          ) : null}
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
          {resumoDaRepeticao ? (
            <View className="rounded-2xl border border-marca/40 bg-marca-clara px-3.5 py-3">
              <Text className="text-sm text-texto">{resumoDaRepeticao}</Text>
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
