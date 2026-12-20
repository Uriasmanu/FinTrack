import { useEffect, useState, type ReactNode } from "react";
import { Pressable, Switch, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import { Botao } from "@/components/botao";
import { alertar, confirmar, escolher } from "@/components/confirmacao";
import { RolagemSegura } from "@/components/pagina";
import { storage } from "@/lib/storage";
import { parseBackup } from "@/lib/backup";
import { configCarro } from "@/lib/carro";
import { hojeISO } from "@/lib/datas";
import { notificacoesPermitidas } from "@/lib/notificacoes";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useCores } from "@/tema";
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
    void alertar("Exportação", "Não foi possível exportar o arquivo.");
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
      void alertar("Importação", "Não foi possível gravar os dados.");
      return;
    }
    await useFinanceStore.getState().inicializar();
    void alertar("Importação", "Backup importado com sucesso.");
  } catch {
    void alertar("Importação", "A importação falhou. Reabra o app e confira seus dados.");
  }
}

function perguntarSubstituicao(): Promise<Escolha> {
  return new Promise((resolver) => {
    escolher("Substituir dados?", "Isto substitui todos os dados do aparelho.", [
      { texto: "Exportar e substituir", onPress: () => resolver("exportar") },
      { texto: "Substituir", estilo: "perigo", onPress: () => resolver("substituir") },
      { texto: "Cancelar", estilo: "cancelar", onPress: () => resolver("cancelar") },
    ]);
  });
}

async function importar() {
  let texto: string;
  try {
    const escolha = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
    if (escolha.canceled) return;
    texto = await new File(escolha.assets[0].uri).text();
  } catch {
    void alertar("Importação", "Não foi possível ler o arquivo. Nada foi alterado.");
    return;
  }

  if (!parseBackup(texto)) {
    void alertar("Importação", "O arquivo não é um backup válido do FinTrack. Nada foi alterado.");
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

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View>
      <Text className="px-1.5 pb-1.5 text-xs font-bold uppercase text-suave">{titulo}</Text>
      {children}
    </View>
  );
}

function Bloco({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <View className={`overflow-hidden rounded-[14px] border border-borda bg-superficie ${className}`}>{children}</View>;
}

function Linha({ rotulo, primeira, children }: { rotulo: string; primeira?: boolean; children: ReactNode }) {
  return (
    <View className={`flex-row items-center justify-between gap-2.5 px-3.5 py-3 ${primeira ? "" : "border-t border-borda"}`}>
      <Text className="flex-1 text-[15px] text-texto">{rotulo}</Text>
      {children}
    </View>
  );
}

function BotaoGrupo({ titulo, onPress }: { titulo: string; onPress: () => void }) {
  return (
    <Bloco className="mt-2.5">
      <Pressable onPress={onPress} className="p-3.5 active:bg-elevada">
        <Text className="text-center text-[15px] font-bold text-marca">{titulo}</Text>
      </Pressable>
    </Bloco>
  );
}

function CampoInline(props: { valor: string; onChangeText: (v: string) => void; placeholder?: string; teclado?: "default" | "number-pad" }) {
  const cores = useCores();
  return (
    <TextInput
      value={props.valor}
      onChangeText={props.onChangeText}
      placeholder={props.placeholder}
      placeholderTextColor={cores.suave}
      keyboardType={props.teclado ?? "default"}
      className="min-w-[70px] py-0 text-right text-sm text-suave"
    />
  );
}

function mascararToken(token: string): string {
  if (!token) return "Não informado";
  return `••••••${token.slice(-4)}`;
}

function SecaoCotacoesFii() {
  const cores = useCores();
  const [token, setToken] = useState(() => storage.lerTokenBrapi() ?? "");
  const [editando, setEditando] = useState(false);
  const [salvo, setSalvo] = useState(false);

  function salvar() {
    storage.salvarTokenBrapi(token);
    setSalvo(true);
    setEditando(false);
  }

  function editarToken(v: string) {
    setSalvo(false);
    setToken(v);
  }

  return (
    <Grupo titulo="Cotações de FII">
      <Bloco>
        <Text className="px-3.5 pb-0.5 pt-2 text-xs leading-5 text-suave">
          Para atualizar cotações e dividendos de FIIs automaticamente, informe um token gratuito da brapi.dev. Crie o seu em
          brapi.dev/dashboard.
        </Text>
        <Pressable onPress={() => setEditando(true)} disabled={editando}>
          <Linha rotulo="Token brapi.dev">
            {editando ? (
              <TextInput
                value={token}
                onChangeText={editarToken}
                autoFocus
                autoCapitalize="none"
                placeholder="Opcional"
                placeholderTextColor={cores.suave}
                className="min-w-[140px] py-0 text-right text-sm text-texto"
              />
            ) : (
              <View className="flex-row items-center gap-1.5">
                <Text className="text-sm text-suave">{mascararToken(token)}</Text>
                <Ionicons name="chevron-forward" size={14} color={cores.suave} />
              </View>
            )}
          </Linha>
        </Pressable>
      </Bloco>
      {salvo ? <Text className="px-3.5 pt-2 text-xs text-receita">Token salvo.</Text> : null}
      <BotaoGrupo titulo="Salvar token" onPress={salvar} />
    </Grupo>
  );
}

function SecaoLembretes() {
  const config = useFinanceStore((s) => s.dados?.config);
  const atualizarConfig = useFinanceStore((s) => s.atualizarConfig);
  const cores = useCores();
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
      void alertar("Não foi possível salvar", "A alteração não foi salva.");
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
    <Grupo titulo="Lembretes">
      <Bloco>
        <Linha rotulo="Avisar de pagamentos e calibragem" primeira>
          <Switch
            value={atual.lembretesAtivos}
            onValueChange={(lembretesAtivos) => void gravar({ lembretesAtivos })}
            trackColor={{ false: cores.elevada, true: cores.marca }}
            thumbColor={atual.lembretesAtivos ? cores.marcaSobre : cores.suave}
            ios_backgroundColor={cores.elevada}
          />
        </Linha>
        <Linha rotulo="Horário do aviso">
          <CampoInline valor={hora} onChangeText={setHora} placeholder="09:00" />
        </Linha>
        <Linha rotulo="Calibrar a cada (dias)">
          <CampoInline valor={intervalo} onChangeText={setIntervalo} teclado="number-pad" />
        </Linha>
      </Bloco>
      {atual.lembretesAtivos && !permitido ? (
        <Text className="px-3.5 pt-2 text-xs text-alerta">As notificações estão bloqueadas. Permita-as nas configurações do Android.</Text>
      ) : null}
      {erro ? <Text className="px-3.5 pt-2 text-xs text-despesa">{erro}</Text> : null}
      <BotaoGrupo titulo="Salvar lembretes" onPress={salvar} />
    </Grupo>
  );
}

export default function Configuracoes() {
  const [corrompido] = useState(() => storage.lerDadosCorrompidos());

  return (
    <RolagemSegura className="flex-1 bg-fundo" contentContainerClassName="gap-[26px] px-4 pt-2">
      <SecaoLembretes />
      <SecaoCotacoesFii />
      <Grupo titulo="Dados">
        <View className="gap-2.5">
          <Botao titulo="Exportar backup" onPress={() => void exportar()} />
          <Botao titulo="Importar backup" onPress={() => void importar()} />
        </View>
      </Grupo>
      {corrompido ? (
        <View className="gap-2">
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
