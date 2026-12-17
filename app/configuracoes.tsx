import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { confirmar } from "@/components/confirmacao";
import { Interruptor } from "@/components/interruptor";
import { RolagemSegura } from "@/components/pagina";
import { storage } from "@/lib/storage";
import { parseBackup } from "@/lib/backup";
import { configCarro } from "@/lib/carro";
import { hojeISO } from "@/lib/datas";
import { notificacoesPermitidas } from "@/lib/notificacoes";
import { useFinanceStore } from "@/stores/useFinanceStore";
import type { Config } from "@/types";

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

function SecaoCotacoesFii() {
  const [token, setToken] = useState(() => storage.lerTokenBrapi() ?? "");
  const [salvo, setSalvo] = useState(false);

  function salvar() {
    storage.salvarTokenBrapi(token);
    setSalvo(true);
  }

  function editarToken(v: string) {
    setSalvo(false);
    setToken(v);
  }

  return (
    <View className="gap-3 pt-4">
      <Text className="text-sm font-semibold text-suave">Cotações de FII</Text>
      <Text className="text-sm text-suave">
        Token gratuito da brapi.dev (brapi.dev/dashboard), usado pra atualizar o preço da cota e importar o
        histórico de dividendos dos FIIs automaticamente ao abrir a tela de Investimentos.
      </Text>
      <Campo rotulo="Token brapi.dev" valor={token} onChangeText={editarToken} placeholder="Opcional" />
      {salvo ? <Text className="text-sm text-receita">Token salvo.</Text> : null}
      <Botao titulo="Salvar token" variante="secundario" onPress={salvar} />
    </View>
  );
}

function SecaoLembretes() {
  const config = useFinanceStore((s) => s.dados?.config);
  const atualizarConfig = useFinanceStore((s) => s.atualizarConfig);
  const atual = config ? configCarro(config) : null;
  const [hora, setHora] = useState(atual?.horaLembrete ?? "");
  const [intervalo, setIntervalo] = useState(String(atual?.intervaloCalibragemDias ?? ""));
  const [erro, setErro] = useState<string | undefined>();
  const [permitido, setPermitido] = useState(true);

  useEffect(() => {
    void notificacoesPermitidas().then(setPermitido);
  }, []);

  if (!atual) return null;

  async function gravar(parcial: Partial<Config>) {
    try {
      await atualizarConfig(parcial);
    } catch {
      Alert.alert("Não foi possível salvar", "A alteração não foi salva.");
    }
  }

  function salvar() {
    const dias = Number(intervalo);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora.trim())) {
      setErro("Informe o horário no formato HH:MM, como 09:00.");
      return;
    }
    if (!Number.isInteger(dias) || dias < 1) {
      setErro("Informe os dias da calibragem com um número inteiro maior que zero.");
      return;
    }
    setErro(undefined);
    void gravar({ horaLembrete: hora.trim(), intervaloCalibragemDias: dias });
  }

  return (
    <View className="gap-3 pt-4">
      <Text className="text-sm font-semibold text-suave">Lembretes</Text>
      <Interruptor
        rotulo="Avisar de pagamentos e calibragem"
        valor={atual.lembretesAtivos}
        onChange={(lembretesAtivos) => void gravar({ lembretesAtivos })}
      />
      {atual.lembretesAtivos && !permitido ? (
        <Text className="text-sm text-alerta">As notificações estão bloqueadas. Permita-as nas configurações do Android.</Text>
      ) : null}
      <Campo rotulo="Horário do aviso" valor={hora} onChangeText={setHora} placeholder="09:00" />
      <Campo rotulo="Calibrar a cada (dias)" valor={intervalo} onChangeText={setIntervalo} teclado="number-pad" />
      {erro ? <Text className="text-sm text-despesa">{erro}</Text> : null}
      <Botao titulo="Salvar lembretes" variante="secundario" onPress={salvar} />
    </View>
  );
}

export default function Configuracoes() {
  const [corrompido] = useState(() => storage.lerDadosCorrompidos());

  return (
    <RolagemSegura className="flex-1 bg-fundo" contentContainerClassName="gap-3 p-4">
      <SecaoLembretes />
      <SecaoCotacoesFii />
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
