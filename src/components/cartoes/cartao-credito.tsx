import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { formatarMoeda } from "@/lib/calculos";
import { cicloDoCartao, faturaAberta, limiteDisponivel, limiteUtilizado, vencimentoDoCiclo } from "@/lib/fatura-cartao";
import { nomeDoMes, periodoDe } from "@/lib/periodo";
import { useCores } from "@/tema";
import type { Cartao, Transacao } from "@/types";

type Props = {
  cartao: Cartao;
  transacoes: Transacao[];
  hoje: string;
  onPress: () => void;
};

const diaMes = (data: string) => `${data.slice(8, 10)}/${data.slice(5, 7)}`;

export function CartaoCredito({ cartao, transacoes, hoje, onPress }: Props) {
  const cores = useCores();
  const fatura = faturaAberta(cartao, transacoes, hoje);
  const ciclo = cicloDoCartao(cartao, hoje);
  const vencimento = vencimentoDoCiclo(cartao, ciclo.fim);
  const mesFatura = periodoDe(vencimento);
  const disponivel = limiteDisponivel(cartao, transacoes);
  const percentual = cartao.limite > 0 ? Math.min((limiteUtilizado(cartao, transacoes) / cartao.limite) * 100, 100) : 0;

  return (
    <Pressable
      onPress={onPress}
      className="gap-3 rounded-[20px] border border-borda bg-superficie p-4 active:opacity-80"
    >
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-[14px] bg-marca-clara">
          <Ionicons name="card-outline" size={20} color={cores.marca} />
        </View>
        <View className="flex-1">
          <Text className="text-base font-bold text-texto" numberOfLines={1}>
            {cartao.nome}
          </Text>
          <Text className="text-xs text-suave">{cartao.bandeira}</Text>
        </View>
      </View>
      <View className="flex-row items-end justify-between">
        <View>
          <Text className="text-xs text-suave">
            Fatura de {nomeDoMes(mesFatura.mes)}/{mesFatura.ano} (aberta)
          </Text>
          <Text className="text-2xl font-bold tracking-tight text-texto">{formatarMoeda(fatura)}</Text>
        </View>
        <View className="items-end">
          <Text className="text-xs text-suave">Limite disponível</Text>
          <Text className={`text-base font-bold ${disponivel < 0 ? "text-despesa" : "text-texto"}`}>{formatarMoeda(disponivel)}</Text>
          <Text className="text-[11px] text-suave">de {formatarMoeda(cartao.limite)}</Text>
        </View>
      </View>
      <View className="h-2 overflow-hidden rounded-full bg-elevada">
        <View className="h-2 rounded-full bg-marca" style={{ width: `${percentual}%` }} />
      </View>
      <View className="flex-row justify-between">
        <Text className="text-xs text-suave">
          Ciclo {diaMes(ciclo.inicio)} a {diaMes(ciclo.fim)}
        </Text>
        <Text className="text-xs text-suave">Vence {diaMes(vencimento)}</Text>
      </View>
    </Pressable>
  );
}
