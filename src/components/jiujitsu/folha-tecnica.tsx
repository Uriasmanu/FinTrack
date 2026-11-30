import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { Chips } from "@/components/chips";
import { confirmar } from "@/components/confirmacao";
import { ModalFormulario } from "@/components/modal-formulario";
import {
  CONFIANCA_MAXIMA,
  ROTULOS_TIPO_TECNICA,
  somarLinha,
  TIPOS_TECNICA,
  tecnicasDoTipo,
  totaisDaFinalizacao,
  trocaApagaListas,
  usosDaFinalizacao,
} from "@/lib/jiujitsu";
import type { EntradaTecnica, LinhaFinalizacao, Tecnica, TipoTecnica } from "@/types";

type Props = {
  tecnica?: Tecnica;
  tipoInicial: TipoTecnica;
  tecnicas: Tecnica[];
  onFechar: () => void;
  onSalvar: (entrada: EntradaTecnica) => Promise<"ok" | "duplicado" | "em-uso">;
  onExcluir?: () => Promise<"ok" | "em-uso">;
};

function avisoEmUso(n: number) {
  Alert.alert("Não é possível", `Usada em ${n} ${n === 1 ? "registro" : "registros"}.`);
}

function Passo({ rotulo, onPress }: { rotulo: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} className="h-9 w-9 items-center justify-center rounded-full bg-elevada active:opacity-70">
      <Text className="text-lg font-semibold text-texto">{rotulo}</Text>
    </Pressable>
  );
}

type SecaoProps = {
  titulo: string;
  linhas: LinhaFinalizacao[];
  tecnicas: Tecnica[];
  onMudar: (finalizacaoId: string, delta: number) => void;
};

function Secao({ titulo, linhas, tecnicas, onMudar }: SecaoProps) {
  const [escolhendo, setEscolhendo] = useState(false);
  const finalizacoes = tecnicasDoTipo(tecnicas, "finalizacao");

  function abrirSeletor() {
    if (finalizacoes.length === 0) {
      Alert.alert("Sem finalizações", "Cadastre uma Técnica do tipo Finalização primeiro.");
      return;
    }
    setEscolhendo((v) => !v);
  }

  return (
    <View className="gap-2">
      <Text className="text-sm font-semibold text-suave">{titulo}</Text>
      {linhas.map((l) => (
        <View key={l.finalizacaoId} className="flex-row items-center justify-between">
          <Text className="flex-1 text-base text-texto">{tecnicas.find((t) => t.id === l.finalizacaoId)?.nome ?? "—"}</Text>
          <View className="flex-row items-center gap-3">
            <Passo rotulo="−" onPress={() => onMudar(l.finalizacaoId, -1)} />
            <Text className="w-6 text-center text-base text-texto">{l.vezes}</Text>
            <Passo rotulo="+" onPress={() => onMudar(l.finalizacaoId, 1)} />
          </View>
        </View>
      ))}
      <Botao titulo="Adicionar finalização" variante="secundario" onPress={abrirSeletor} />
      {escolhendo
        ? finalizacoes.map((f) => (
            <Pressable
              key={f.id}
              onPress={() => {
                onMudar(f.id, 1);
                setEscolhendo(false);
              }}
              className="rounded-xl border border-borda px-3 py-2 active:opacity-70"
            >
              <Text className="text-base text-texto">{f.nome}</Text>
            </Pressable>
          ))
        : null}
    </View>
  );
}

export function FolhaTecnica({ tecnica, tipoInicial, tecnicas, onFechar, onSalvar, onExcluir }: Props) {
  const [nome, setNome] = useState(tecnica?.nome ?? "");
  const [tipo, setTipo] = useState<TipoTecnica>(tecnica?.tipo ?? tipoInicial);
  const [confianca, setConfianca] = useState(tecnica?.confianca ?? 0);
  const [sofridas, setSofridas] = useState<LinhaFinalizacao[]>(tecnica?.finalizacoesSofridas ?? []);
  const [aplicadas, setAplicadas] = useState<LinhaFinalizacao[]>(tecnica?.finalizacoesAplicadas ?? []);
  const [erro, setErro] = useState<string | undefined>();
  const [salvando, setSalvando] = useState(false);

  const ehFinalizacao = tipo === "finalizacao";

  async function salvar() {
    if (!nome.trim()) {
      setErro("Informe o nome da técnica.");
      return;
    }
    if (tecnica && trocaApagaListas({ ...tecnica, finalizacoesSofridas: sofridas, finalizacoesAplicadas: aplicadas }, tipo)) {
      const ok = await confirmar("Apagar listas", "As listas de finalizações desta técnica serão apagadas.", "Continuar");
      if (!ok) return;
    }
    setSalvando(true);
    try {
      const r = await onSalvar({ nome, tipo, confianca, finalizacoesSofridas: sofridas, finalizacoesAplicadas: aplicadas });
      if (r === "duplicado") setErro("Já existe uma técnica com esse nome neste tipo.");
      else if (r === "em-uso" && tecnica) avisoEmUso(usosDaFinalizacao(tecnicas, tecnica.id));
      else onFechar();
    } catch {
      setErro("Não foi possível salvar a técnica.");
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!onExcluir || !tecnica) return;
    if (!(await confirmar("Excluir técnica", "Tem certeza? Esta ação não pode ser desfeita.", "Excluir"))) return;
    try {
      const r = await onExcluir();
      if (r === "em-uso") avisoEmUso(usosDaFinalizacao(tecnicas, tecnica.id));
      else onFechar();
    } catch {
      Alert.alert("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  const totais = tecnica && ehFinalizacao ? totaisDaFinalizacao(tecnicas, tecnica.id) : null;

  return (
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">{tecnica ? "Editar técnica" : "Nova técnica"}</Text>
      <Campo rotulo="Nome" valor={nome} onChangeText={setNome} erro={erro} />
      <Chips<TipoTecnica>
        opcoes={TIPOS_TECNICA.map((t) => ({ valor: t, texto: ROTULOS_TIPO_TECNICA[t] }))}
        valor={tipo}
        onChange={setTipo}
      />
      <View className="gap-2">
        <Text className="text-sm font-semibold text-suave">Confiança</Text>
        <View className="flex-row items-center gap-4">
          <Passo rotulo="−" onPress={() => setConfianca((c) => Math.max(0, c - 1))} />
          <Text className="w-10 text-center text-2xl font-bold text-texto">{confianca}</Text>
          <Passo rotulo="+" onPress={() => setConfianca((c) => Math.min(CONFIANCA_MAXIMA, c + 1))} />
        </View>
      </View>
      {totais ? (
        <Text className="text-base text-texto">
          Aplicada {totais.aplicada} {totais.aplicada === 1 ? "vez" : "vezes"} · Sofrida {totais.sofrida}{" "}
          {totais.sofrida === 1 ? "vez" : "vezes"}
        </Text>
      ) : null}
      {!ehFinalizacao ? (
        <>
          <Secao
            titulo="Fui finalizada"
            linhas={sofridas}
            tecnicas={tecnicas}
            onMudar={(id, d) => setSofridas((l) => somarLinha(l, id, d))}
          />
          <Secao
            titulo="Finalizei"
            linhas={aplicadas}
            tecnicas={tecnicas}
            onMudar={(id, d) => setAplicadas((l) => somarLinha(l, id, d))}
          />
        </>
      ) : null}
      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
      {onExcluir ? <Botao titulo="Excluir" variante="perigo" onPress={() => void excluir()} /> : null}
    </ModalFormulario>
  );
}
