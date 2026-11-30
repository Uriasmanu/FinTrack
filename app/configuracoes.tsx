import { Alert, Pressable, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import { storage } from "@/lib/storage";
import { parseBackup } from "@/lib/backup";
import { hojeISO } from "@/lib/datas";
import { useFinanceStore } from "@/stores/useFinanceStore";

async function exportar() {
  const json = await storage.exportarDados();
  const arquivo = new File(Paths.cache, `fintrack-${hojeISO()}.json`);
  arquivo.create({ overwrite: true });
  arquivo.write(json);
  await Sharing.shareAsync(arquivo.uri, { mimeType: "application/json" });
}

async function substituir(texto: string) {
  const dados = await storage.importarDados(texto);
  if (!dados) {
    Alert.alert("Importação", "Não foi possível gravar os dados.");
    return;
  }
  await useFinanceStore.getState().inicializar();
  Alert.alert("Importação", "Backup importado com sucesso.");
}

async function importar() {
  const escolha = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
  if (escolha.canceled) return;

  const texto = await new File(escolha.assets[0].uri).text();
  if (!parseBackup(texto)) {
    Alert.alert("Importação", "O arquivo não é um backup válido do FinTrack. Nada foi alterado.");
    return;
  }

  Alert.alert("Substituir dados?", "Isto substitui todos os dados do aparelho.", [
    { text: "Cancelar", style: "cancel" },
    { text: "Exportar antes", onPress: () => void exportar() },
    { text: "Substituir", style: "destructive", onPress: () => void substituir(texto) },
  ]);
}

function Botao({ titulo, onPress }: { titulo: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} className="rounded-xl bg-blue-600 p-4 active:opacity-80">
      <Text className="text-center font-semibold text-white">{titulo}</Text>
    </Pressable>
  );
}

export default function Configuracoes() {
  return (
    <View className="flex-1 gap-3 bg-white p-4 dark:bg-neutral-950">
      <Botao titulo="Exportar backup" onPress={() => void exportar()} />
      <Botao titulo="Importar backup" onPress={() => void importar()} />
    </View>
  );
}
