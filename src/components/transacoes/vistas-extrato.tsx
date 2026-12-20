import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BolinhaCategoria } from "@/components/icone-categoria";
import { formatarData, formatarMoeda, formatarParcela } from "@/lib/calculos";
import { compraNoCartaoEfetivada } from "@/lib/fatura-cartao";
import { semSufixoParcela } from "@/lib/transacoes";
import { agruparPorCategoria, type DiaExtrato } from "@/lib/extrato";
import { iconeCategoria } from "@/lib/icones-categoria";
import { useCores } from "@/tema";
import type { Categoria, Conta, Transacao } from "@/types";

type Base = {
  categorias: Categoria[];
  contas: Conta[];
  onPress: (t: Transacao) => void;
};

function sinal(valor: number): string {
  return valor >= 0 ? "+" : "−";
}

function Valor({ t }: { t: Transacao }) {
  const receita = t.tipo === "receita";
  return (
    <View className="items-end gap-1">
      <Text className={`text-[13.5px] font-extrabold ${receita ? "text-receita" : "text-despesa"}`}>
        {t.valor === 0 ? "" : receita ? "+ " : "− "}
        {formatarMoeda(t.valor)}
      </Text>
      {compraNoCartaoEfetivada(t) ? null : (
        <View className="rounded-full bg-alerta/15 px-2 py-0.5">
          <Text className="text-[10px] font-bold text-alerta">Pendente</Text>
        </View>
      )}
    </View>
  );
}

function Meio({ t, detalhe }: { t: Transacao; detalhe: string }) {
  const cores = useCores();
  const parcelado = t.tipoRecorrencia === "parcelado";
  const recorrente = t.tipoRecorrencia === "recorrente" || t.tipoRecorrencia === "recorrente_personalizado";
  return (
    <View className="min-w-0 flex-1">
      <Text className="text-[13.5px] font-bold text-texto" numberOfLines={1}>
        {semSufixoParcela(t.descricao)}
      </Text>
      <View className="mt-px flex-row items-center gap-1">
        {recorrente ? <Ionicons name="repeat-outline" size={11} color={cores.suave} /> : null}
        {parcelado ? (
          <View className="rounded-full bg-marca-clara px-1.5 py-px">
            <Text className="text-[10px] font-bold text-marca">{formatarParcela(t.parcelaAtual, t.totalParcelas)}</Text>
          </View>
        ) : null}
        <Text className="flex-1 text-[11px] text-suave" numberOfLines={1}>
          {detalhe}
        </Text>
      </View>
    </View>
  );
}

export function VistaPorDia({ dias, hoje, categorias, contas, onPress }: Base & { dias: DiaExtrato[]; hoje: string }) {
  const cores = useCores();
  return (
    <View className="relative pl-[22px]">
      <View className="absolute bottom-1.5 left-[5px] top-1.5 w-0.5 bg-borda" />
      {dias.map((dia) => {
        const liquido = dia.itens.reduce((s, { transacao: t }) => s + (t.tipo === "receita" ? t.valor : -t.valor), 0);
        const positivo = Math.round(liquido * 100) >= 0;
        return (
          <View key={dia.data} className="relative mb-[18px]">
            <View
              className="absolute -left-[22px] top-px h-3 w-3 rounded-full bg-marca"
              style={{ borderWidth: 3, borderColor: cores.fundo }}
            />
            <View className="mb-2.5 flex-row flex-wrap items-center gap-x-2.5">
              <Text className="text-[13px] font-extrabold text-texto">
                {dia.data === hoje ? "Hoje · " : ""}
                {formatarData(dia.data)}
              </Text>
              <Text className="text-[11px] text-suave">
                · Saldo{" "}
                <Text className={`font-extrabold ${positivo ? "text-receita" : "text-despesa"}`}>
                  {sinal(liquido)} {formatarMoeda(Math.abs(liquido))}
                </Text>
              </Text>
            </View>
            {dia.itens.map(({ transacao: t }) => {
              const categoria = categorias.find((c) => c.id === t.categoriaId);
              const conta = contas.find((c) => c.id === t.contaId);
              const detalhe = [categoria?.nome, conta?.banco].filter(Boolean).join(" · ");
              return (
                <Pressable
                  key={t.id}
                  onPress={() => onPress(t)}
                  className={`relative flex-row items-center gap-2.5 py-2 pl-0.5 active:opacity-70 ${compraNoCartaoEfetivada(t) ? "opacity-60" : ""}`}
                >
                  <View
                    className={`absolute -left-[21.5px] h-[9px] w-[9px] rounded-full ${t.tipo === "receita" ? "bg-receita" : "bg-despesa"}`}
                  />
                  <BolinhaCategoria cor={categoria?.cor ?? "#6B7280"} icone={categoria?.icone} tamanho={34} />
                  <Meio t={t} detalhe={detalhe} />
                  <Valor t={t} />
                </Pressable>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

export function VistaPorCategoria({ transacoes, categorias, contas, onPress }: Base & { transacoes: Transacao[] }) {
  const cores = useCores();
  const grupos = agruparPorCategoria(transacoes);
  return (
    <View className="gap-3.5">
      {grupos.map((g) => {
        const categoria = categorias.find((c) => c.id === g.categoriaId);
        const positivo = Math.round(g.total * 100) >= 0;
        return (
          <View key={g.categoriaId} className="gap-2">
            <View className="flex-row items-center justify-between rounded-[14px] border border-borda bg-marca-clara px-3.5 py-[11px]">
              <View className="flex-1 flex-row items-center gap-2">
                <Ionicons name={iconeCategoria(categoria?.icone) as never} size={16} color={cores.texto} />
                <Text className="flex-1 text-[13.5px] font-extrabold text-texto" numberOfLines={1}>
                  {categoria?.nome ?? "Sem categoria"}
                </Text>
              </View>
              <Text className={`text-sm font-extrabold ${positivo ? "text-receita" : "text-despesa"}`}>
                {positivo ? "" : "− "}
                {formatarMoeda(Math.abs(g.total))}
              </Text>
            </View>
            {g.transacoes.map((t) => {
              const conta = contas.find((c) => c.id === t.contaId);
              const detalhe = [formatarData(t.data), conta?.banco].filter(Boolean).join(" · ");
              return (
                <Pressable
                  key={t.id}
                  onPress={() => onPress(t)}
                  className={`flex-row items-center gap-3 rounded-[14px] border border-borda bg-superficie px-3.5 py-[11px] active:bg-elevada ${compraNoCartaoEfetivada(t) ? "opacity-60" : ""}`}
                >
                  <BolinhaCategoria cor={categoria?.cor ?? "#6B7280"} icone={categoria?.icone} tamanho={34} />
                  <Meio t={t} detalhe={detalhe} />
                  <Valor t={t} />
                </Pressable>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}
