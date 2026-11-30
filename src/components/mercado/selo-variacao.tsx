import { Text } from "react-native";
import type { VariacaoPreco } from "@/lib/mercado-consulta";
import { classeVariacao, textoVariacao } from "@/lib/mercado-formato";

export function SeloVariacao({ variacao }: { variacao: VariacaoPreco }) {
  return <Text className={`text-sm font-semibold ${classeVariacao(variacao)}`}>{textoVariacao(variacao)}</Text>;
}
