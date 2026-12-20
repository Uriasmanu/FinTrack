import { Pressable, Text, TextInput, View } from "react-native";
import { SeloVariacao } from "@/components/mercado/selo-variacao";
import { formatarMoeda } from "@/lib/calculos";
import type { ResumoProduto } from "@/lib/mercado-consulta";
import { textoPrecoBase } from "@/lib/mercado-formato";
import { useCores } from "@/tema";

export function Marcador({ ativo }: { ativo: boolean }) {
  return <View className={`h-6 w-6 rounded-lg border-2 ${ativo ? "border-marca bg-marca" : "border-borda"}`} />;
}

export function rotuloItem(nome: string, marca?: string): string {
  return marca ? `${nome} — ${marca}` : nome;
}

export function DicaPreco({ resumo }: { resumo: ResumoProduto | null }) {
  if (!resumo) return <Text className="text-xs text-suave">sem histórico</Text>;
  return (
    <View className="flex-row items-center gap-2">
      <Text className="text-xs text-suave">
        último {textoPrecoBase(resumo.ultimo.precoPorUnidadeBase, resumo.unidadeBase)}
      </Text>
      {resumo.variacao.tipo !== "primeira" ? <SeloVariacao variacao={resumo.variacao} /> : null}
    </View>
  );
}

type PrecoProps = { valor: string; onChange: (texto: string) => void };

export function CampoPrecoRapido({ valor, onChange }: PrecoProps) {
  const cores = useCores();
  return (
    <TextInput
      value={valor}
      onChangeText={onChange}
      keyboardType="decimal-pad"
      placeholder="preço"
      placeholderTextColor={cores.suave}
      className="min-w-[88px] rounded-xl border border-borda bg-fundo px-3 py-2 text-right text-base text-texto"
    />
  );
}

type PassoProps = {
  quantidade: string;
  onMenos: () => void;
  onMais: () => void;
};

export function SeletorQuantidade({ quantidade, onMenos, onMais }: PassoProps) {
  return (
    <View className="flex-row items-center gap-3">
      <Pressable
        onPress={onMenos}
        className="h-8 w-8 items-center justify-center rounded-lg bg-elevada active:opacity-70"
      >
        <Text className="text-lg font-bold text-texto">−</Text>
      </Pressable>
      <Text className="min-w-[24px] text-center text-base font-bold text-texto">{quantidade}</Text>
      <Pressable
        onPress={onMais}
        className="h-8 w-8 items-center justify-center rounded-lg bg-elevada active:opacity-70"
      >
        <Text className="text-lg font-bold text-texto">+</Text>
      </Pressable>
    </View>
  );
}

export function TextoSubtotal({ subtotal }: { subtotal: number | null }) {
  return subtotal === null ? (
    <Text className="text-xs text-suave">sem preço</Text>
  ) : (
    <Text className="text-base font-bold text-texto">{formatarMoeda(subtotal)}</Text>
  );
}
