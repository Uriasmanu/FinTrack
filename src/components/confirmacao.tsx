import { Modal, Pressable, Text, View } from "react-native";
import { create } from "zustand";
import { Botao } from "@/components/botao";

type EstiloBotaoDialogo = "cancelar" | "perigo" | "padrao";

export type BotaoDialogo = {
  texto: string;
  estilo?: EstiloBotaoDialogo;
  onPress?: () => void;
};

type PedidoDialogo = {
  titulo: string;
  mensagem: string;
  botoes: BotaoDialogo[];
};

const useDialogoStore = create<{ pedido: PedidoDialogo | null }>(() => ({ pedido: null }));

function mostrarDialogo(titulo: string, mensagem: string, botoes: BotaoDialogo[]): void {
  useDialogoStore.setState({ pedido: { titulo, mensagem, botoes } });
}

export function confirmar(titulo: string, mensagem: string, rotuloConfirmar: string): Promise<boolean> {
  return new Promise((resolver) => {
    mostrarDialogo(titulo, mensagem, [
      { texto: rotuloConfirmar, estilo: "perigo", onPress: () => resolver(true) },
      { texto: "Cancelar", estilo: "cancelar", onPress: () => resolver(false) },
    ]);
  });
}

export function alertar(titulo: string, mensagem: string, rotuloOk = "OK"): Promise<void> {
  return new Promise((resolver) => {
    mostrarDialogo(titulo, mensagem, [{ texto: rotuloOk, estilo: "padrao", onPress: () => resolver() }]);
  });
}

/** Lista de opções (2+ botões), equivalente ao Alert.alert nativo com vários botões. */
export function escolher(titulo: string, mensagem: string, botoes: BotaoDialogo[]): void {
  mostrarDialogo(titulo, mensagem, botoes);
}

const VARIANTE: Record<EstiloBotaoDialogo, "primario" | "secundario" | "perigo"> = {
  cancelar: "secundario",
  perigo: "perigo",
  padrao: "primario",
};

/** Janela própria do app, nunca o Alert nativo do sistema operacional. */
export function ModalDialogo() {
  const pedido = useDialogoStore((s) => s.pedido);
  if (!pedido) return null;

  function fechar() {
    useDialogoStore.setState({ pedido: null });
  }

  function responder(botao: BotaoDialogo) {
    fechar();
    botao.onPress?.();
  }

  function aoDispensar() {
    const cancelar = pedido!.botoes.find((b) => b.estilo === "cancelar");
    fechar();
    cancelar?.onPress?.();
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={aoDispensar}>
      <Pressable className="flex-1 items-center justify-center bg-black/60 px-6" onPress={aoDispensar}>
        <Pressable
          className="w-full max-w-sm gap-4 rounded-2xl border border-borda bg-superficie p-5"
          onPress={(e) => e.stopPropagation()}
        >
          <View className="gap-1.5">
            <Text className="text-lg font-bold text-texto">{pedido.titulo}</Text>
            <Text className="text-sm text-suave">{pedido.mensagem}</Text>
          </View>
          <View className="gap-2.5">
            {pedido.botoes.map((botao, i) => (
              <Botao
                key={i}
                titulo={botao.texto}
                variante={VARIANTE[botao.estilo ?? "padrao"]}
                onPress={() => responder(botao)}
              />
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
