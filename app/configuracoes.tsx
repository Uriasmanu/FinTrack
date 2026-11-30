import { useState } from "react";
import { Alert, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import { Botao } from "@/components/botao";
import { confirmar } from "@/components/confirmacao";
import { RolagemSegura } from "@/components/pagina";
import { storage } from "@/lib/storage";
import { parseBackup } from "@/lib/backup";
import { hojeISO } from "@/lib/datas";
import { useFinanceStore } from "@/stores/useFinanceStore";

type Escolha = "cancelar" | "exportar" | "substituir";

async function compartilhar(json: string, nomeArquivo: string): Promise<boolean> {
  try {
    const arquivo = new File(Paths.cache, nomeArquivo);
    arquivo.create({ overwrite: true });
    arquivo.write(json);
    await Sharing.shareAsync(arquivo.uri, { mimeType: "application/json" });
    return true;
  } catch {
    Alert.alert("Exportação", "Não foi possível exportar o arquivo.");
    return false;
  }
}

async function exportar(): Promise<boolean> {
  return compartilhar(await storage.exportarDados(), `fintrack-${hojeISO()}.json`);
}

async function substituir(texto: string) {
  try {
    const dados = await storage.importarDados(texto);
    if (!dados) {
      Alert.alert("Importação", "Não foi possível gravar os dados.");
      return;
    }
    await useFinanceStore.getState().inicializar();
    Alert.alert("Importação", "Backup importado com sucesso.");
  } catch {
    Alert.alert("Importação", "A importação falhou. Reabra o app e confira seus dados.");
  }
}

function perguntarSubstituicao(): Promise<Escolha> {
  return new Promise((resolver) => {
    Alert.alert(
      "Substituir dados?",
      "Isto substitui todos os dados do aparelho.",
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolver("cancelar") },
        { text: "Exportar e substituir", onPress: () => resolver("exportar") },
        { text: "Substituir", style: "destructive", onPress: () => resolver("substituir") },
      ],
      { cancelable: true, onDismiss: () => resolver("cancelar") }
    );
  });
}

async function importar() {
  let texto: string;
  try {
    const escolha = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
    if (escolha.canceled) return;
    texto = await new File(escolha.assets[0].uri).text();
  } catch {
    Alert.alert("Importação", "Não foi possível ler o arquivo. Nada foi alterado.");
    return;
  }

  if (!parseBackup(texto)) {
    Alert.alert("Importação", "O arquivo não é um backup válido do FinTrack. Nada foi alterado.");
    return;
  }

  const escolha = await perguntarSubstituicao();
  if (escolha === "cancelar") return;
  if (escolha === "exportar") {
    if (!(await exportar())) return;
    const seguir = await confirmar(
      "Substituir agora?",
      "O backup foi aberto para compartilhamento. Continuar com a importação?",
      "Substituir"
    );
    if (!seguir) return;
  }
  await substituir(texto);
}

export default function Configuracoes() {
  const [corrompido] = useState(() => storage.lerDadosCorrompidos());

  return (
    <RolagemSegura className="flex-1 bg-fundo" contentContainerClassName="gap-3 p-4">
      <Botao titulo="Exportar backup" onPress={() => void exportar()} />
      <Botao titulo="Importar backup" onPress={() => void importar()} />
      {corrompido ? (
        <View className="gap-2 pt-4">
          <Text className="text-sm text-suave">
            Dados ilegíveis foram encontrados num carregamento anterior. A cópia foi guardada e pode ser exportada.
          </Text>
          <Botao
            titulo="Exportar cópia dos dados ilegíveis"
            variante="secundario"
            onPress={() => void compartilhar(corrompido, `fintrack-ilegivel-${hojeISO()}.json`)}
          />
        </View>
      ) : null}
    </RolagemSegura>
  );
}
