import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { nivelDoTanque } from "@/lib/carro";
import { useCores } from "@/tema";

type Ciclo = { dias: number; km: number };
type Props = { referencia: Ciclo | null; atual: Ciclo | null; onAtualizarKm: () => void };

const LARGURA = 120;
const ALTURA = 150;
const DURACAO_MS = 900;

const MENSAGEM = {
  normal: "Tanque tranquilo",
  atencao: "Chegando perto da reserva",
  reserva: "Hora de abastecer",
} as const;

function inteiro(n: number): string {
  return String(Math.round(n));
}

export function TanqueAnimado({ referencia, atual, onAtualizarKm }: Props) {
  const cores = useCores();
  const [aberto, setAberto] = useState(false);
  const restante = useRef(new Animated.Value(1)).current;
  const nivel = referencia && atual ? nivelDoTanque(referencia, atual) : null;
  /** Sem Ciclo do Tanque real ainda, mostra o tanque cheio em vez de um estado "sem dados". */
  const alvo = nivel ? Math.min(Math.max(1 - nivel.fracao, 0), 1) : 1;
  const estado = nivel?.estado ?? "normal";

  useEffect(() => {
    Animated.timing(restante, { toValue: alvo, duration: DURACAO_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [alvo, restante]);

  const cor = estado === "reserva" ? cores.despesa : estado === "atencao" ? cores.alerta : cores.receita;
  const faltamDias = nivel && referencia && atual ? Math.max(0, referencia.dias - atual.dias) : null;
  const faltamKm = nivel && referencia && atual ? Math.max(0, referencia.km - atual.km) : null;

  return (
    <View className="items-center gap-3">
      <Pressable
        onPress={() => nivel && setAberto((v) => !v)}
        accessibilityLabel="Ver detalhes do tanque"
        className="active:opacity-80"
      >
        <View
          style={{ width: LARGURA, height: ALTURA, borderColor: cores.borda }}
          className="justify-end overflow-hidden rounded-3xl border-2 bg-elevada"
        >
          <Animated.View
            style={{
              height: restante.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
              backgroundColor: cor,
              opacity: 0.85,
            }}
          />
          <View className="absolute inset-0 items-center justify-center">
            <Text className="text-2xl font-bold text-texto">{Math.round(alvo * 100)}%</Text>
          </View>
        </View>
      </Pressable>
      <Text className="text-base font-semibold" style={{ color: cor }}>
        {MENSAGEM[estado]}
      </Text>
      {aberto && nivel && referencia && atual ? (
        <View className="items-center gap-0.5">
          <Text className="text-sm text-texto">
            {inteiro(atual.dias)} de {inteiro(referencia.dias)} dias · {inteiro(atual.km)} de {inteiro(referencia.km)} km
          </Text>
          <Text className="text-xs text-suave">
            Faltam ~{inteiro(faltamDias as number)} dias ou ~{inteiro(faltamKm as number)} km, o que vier primeiro.
          </Text>
        </View>
      ) : nivel ? (
        <Text className="text-xs text-suave">Toque no tanque para ver os detalhes.</Text>
      ) : null}
      <Botao titulo="Atualizar km" variante="secundario" onPress={onAtualizarKm} />
    </View>
  );
}
