import { Alert } from "react-native";

export function confirmar(titulo: string, mensagem: string, rotuloConfirmar: string): Promise<boolean> {
  return new Promise((resolver) => {
    Alert.alert(
      titulo,
      mensagem,
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolver(false) },
        { text: rotuloConfirmar, style: "destructive", onPress: () => resolver(true) },
      ],
      { cancelable: true, onDismiss: () => resolver(false) }
    );
  });
}
