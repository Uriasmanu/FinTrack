import { useEffect, useRef } from "react";
import { AppState, Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { criarFilaSerial } from "@/lib/fila";
import { planejarLembretes } from "@/lib/lembretes";
import { useFinanceStore } from "@/stores/useFinanceStore";

const CANAL = "lembretes";
const ATRASO_REAGENDAR_MS = 1000;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function notificacoesPermitidas(): Promise<boolean> {
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

async function pedirPermissao(): Promise<boolean> {
  const atual = await Notifications.getPermissionsAsync();
  if (atual.granted) return true;
  if (!atual.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

const naFila = criarFilaSerial();

/** Cancela o agendado e agenda o plano atual, uma rodada por vez e sempre com os dados do momento. */
export function reagendarLembretes(): Promise<void> {
  return naFila(async () => {
    try {
      const dados = useFinanceStore.getState().dados;
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (!dados || !(await notificacoesPermitidas())) return;
      for (const l of planejarLembretes(dados, new Date())) {
        await Notifications.scheduleNotificationAsync({
          identifier: l.id,
          content: { title: l.titulo, body: l.corpo, data: { destino: l.destino } },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: l.quando, channelId: CANAL },
        });
      }
    } catch (erro) {
      console.warn("Não foi possível agendar os lembretes:", erro);
    }
  });
}

/** Pede a permissão uma vez, agenda agora e reagenda a cada mudança relevante nos dados. */
export function iniciarLembretes(): () => void {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const agendar = () => void reagendarLembretes();

  void (async () => {
    try {
      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync(CANAL, {
          name: "Lembretes",
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      }
      await pedirPermissao();
    } catch (erro) {
      console.warn("Não foi possível preparar as notificações:", erro);
    }
    agendar();
  })();

  const cancelar = useFinanceStore.subscribe((estado, anterior) => {
    const a = estado.dados;
    const b = anterior.dados;
    if (
      !a ||
      (a.transacoes === b?.transacoes &&
        a.calibragens === b?.calibragens &&
        a.config === b?.config &&
        a.comprasMercado === b?.comprasMercado &&
        a.execucoesTreino === b?.execucoesTreino)
    ) {
      return;
    }
    clearTimeout(temporizador);
    temporizador = setTimeout(agendar, ATRASO_REAGENDAR_MS);
  });

  const estadoApp = AppState.addEventListener("change", (estado) => {
    if (estado === "active") agendar();
  });

  return () => {
    clearTimeout(temporizador);
    cancelar();
    estadoApp.remove();
  };
}

/** Abre a tela da notificação tocada, só depois de a navegação estar pronta e uma vez por toque. */
export function useAbrirDestinoDoLembrete(pronto: boolean): void {
  const resposta = Notifications.useLastNotificationResponse();
  const tratada = useRef<unknown>(null);
  useEffect(() => {
    if (!pronto || !resposta || tratada.current === resposta) return;
    if (resposta.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    tratada.current = resposta;
    const destino = resposta.notification.request.content.data?.destino;
    if (destino === "/carro" || destino === "/(tabs)/transacoes" || destino === "/(tabs)/mercado" || destino === "/academia")
      router.push(destino as never);
  }, [pronto, resposta]);
}
