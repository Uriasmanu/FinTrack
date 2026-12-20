import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { alertar, confirmar } from "@/components/confirmacao";
import { EscolhaProduto } from "@/components/mercado/escolha-produto";
import { Interruptor } from "@/components/interruptor";
import { ModalFormulario } from "@/components/modal-formulario";
import { Seletor } from "@/components/seletor";
import {
  CATALOGO_TECNICAS_BJJ,
  CONFIANCA_MAXIMA,
  CONTEXTOS_TECNICA,
  ROTULOS_CONTEXTO,
  ROTULOS_TIPO_TECNICA,
  TIPOS_TECNICA,
  trocaApagaContadores,
} from "@/lib/jiujitsu";
import { useCores } from "@/tema";
import type { ContextoTecnica, EntradaTecnica, Tecnica, TipoTecnica } from "@/types";

type Props = {
  tecnica?: Tecnica;
  tipoInicial: TipoTecnica;
  onFechar: () => void;
  onSalvar: (entrada: EntradaTecnica) => Promise<"ok" | "duplicado">;
  onExcluir?: () => Promise<"ok">;
};

type EscalaNotaProps = { valor: number | undefined; onChange: (nota: number | undefined) => void; limpavel?: boolean };

/** Fileira de 0 a CONFIANCA_MAXIMA; com limpavel, tocar na nota escolhida a remove. */
function EscalaNota({ valor, onChange, limpavel }: EscalaNotaProps) {
  return (
    <View className="flex-row gap-1">
      {Array.from({ length: CONFIANCA_MAXIMA + 1 }, (_, n) => {
        const ativo = valor === n;
        return (
          <Pressable
            key={n}
            onPress={() => onChange(limpavel && ativo ? undefined : n)}
            className={`aspect-square flex-1 items-center justify-center rounded-lg active:opacity-70 ${ativo ? "bg-marca" : "bg-elevada"}`}
          >
            <Text className={`text-xs ${ativo ? "font-extrabold text-marca-sobre" : "text-suave"}`}>{n}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type ContadorProps = { titulo: string; valor: number; onMais: () => void; onDesfazer: () => void };

function Contador({ titulo, valor, onMais, onDesfazer }: ContadorProps) {
  return (
    <View className="flex-1 items-center gap-2 rounded-2xl bg-superficie p-3">
      <Text className="text-sm font-semibold text-suave">{titulo}</Text>
      <Text className="text-3xl font-bold text-texto">{valor}</Text>
      <Pressable onPress={onMais} className="w-full rounded-xl bg-marca py-2 active:opacity-80">
        <Text className="text-center text-base font-bold text-marca-sobre">+1</Text>
      </Pressable>
      <Pressable
        onPress={onDesfazer}
        disabled={valor === 0}
        className={`w-full rounded-xl border border-borda bg-elevada py-2 active:opacity-80 ${valor === 0 ? "opacity-40" : ""}`}
      >
        <Text className="text-center text-base font-semibold text-texto">Desfazer</Text>
      </Pressable>
    </View>
  );
}

export function FolhaTecnica({ tecnica, tipoInicial, onFechar, onSalvar, onExcluir }: Props) {
  const [nome, setNome] = useState(tecnica?.nome ?? "");
  const [tipo, setTipo] = useState<TipoTecnica>(tecnica?.tipo ?? tipoInicial);
  const [confianca, setConfianca] = useState(tecnica?.confianca ?? 0);
  const [contextos, setContextos] = useState<Partial<Record<ContextoTecnica, number>>>(tecnica?.contextos ?? {});
  const [defesa, setDefesa] = useState<number | undefined>(tecnica?.defesa);
  const [soDefesa, setSoDefesa] = useState(tecnica?.soDefesa === true);
  const [finalizei, setFinalizei] = useState(tecnica?.finalizei ?? 0);
  const [finalizaram, setFinalizaram] = useState(tecnica?.finalizaram ?? 0);
  const [erro, setErro] = useState<string | undefined>();
  const [salvando, setSalvando] = useState(false);
  const [escolhendoCatalogo, setEscolhendoCatalogo] = useState(false);
  const [contextosAbertos, setContextosAbertos] = useState(false);
  const cores = useCores();

  const ehFinalizacao = tipo === "finalizacao";

  async function salvar() {
    if (!nome.trim()) {
      setErro("Informe o nome da técnica.");
      return;
    }
    if (tecnica && trocaApagaContadores({ ...tecnica, finalizei, finalizaram }, tipo)) {
      const ok = await confirmar("Apagar contadores", "Os contadores Finalizei e Finalizaram desta técnica serão apagados.", "Continuar");
      if (!ok) return;
    }
    setSalvando(true);
    try {
      const r = await onSalvar({ nome, tipo, confianca, contextos, defesa, ...(soDefesa ? { soDefesa: true as const } : {}), finalizei, finalizaram });
      if (r === "duplicado") setErro("Já existe uma técnica com esse nome neste tipo.");
      else onFechar();
    } catch {
      setErro("Não foi possível salvar a técnica.");
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!onExcluir) return;
    if (!(await confirmar("Excluir técnica", "Tem certeza? Esta ação não pode ser desfeita.", "Excluir"))) return;
    try {
      await onExcluir();
      onFechar();
    } catch {
      void alertar("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  return (
    <ModalFormulario
      onFechar={onFechar}
      rodape={
        <>
          <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
            </View>
            {onExcluir ? (
              <View className="flex-1">
                <Botao titulo="Excluir" variante="perigo" onPress={() => void excluir()} />
              </View>
            ) : null}
          </View>
        </>
      }
    >
      <Text className="text-2xl font-bold tracking-tight text-texto">{tecnica ? "Editar técnica" : "Nova técnica"}</Text>
      <Campo rotulo="Nome" valor={nome} onChangeText={setNome} erro={erro} />
      {!tecnica ? (
        <Pressable onPress={() => setEscolhendoCatalogo(true)} className="self-start active:opacity-70">
          <Text className="text-sm font-semibold text-marca">Escolher de uma lista de técnicas comuns do BJJ</Text>
        </Pressable>
      ) : null}
      <Seletor<TipoTecnica>
        rotulo="Tipo"
        opcoes={TIPOS_TECNICA.map((t) => ({ valor: t, texto: ROTULOS_TIPO_TECNICA[t] }))}
        valor={tipo}
        onChange={setTipo}
      />
      <Interruptor rotulo="Só defesa (não executo)" valor={soDefesa} onChange={setSoDefesa} />
      {!soDefesa ? (
        <>
          <Text className="text-base font-bold text-texto">Execução</Text>
          <View className="gap-3 rounded-2xl border border-borda bg-superficie p-3.5">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-bold text-texto">{ROTULOS_CONTEXTO.base}</Text>
              <Text className="text-xs text-suave">parceiro leve</Text>
            </View>
            <EscalaNota valor={confianca} onChange={(n) => setConfianca(n ?? 0)} />
            <Text className="text-xs text-suave">0 = não sei fazer, 10 = faço com qualquer um.</Text>
          </View>
          <View className="gap-3 rounded-2xl border border-borda bg-superficie p-3.5">
            <Pressable onPress={() => setContextosAbertos((v) => !v)} className="flex-row items-center justify-between active:opacity-70">
              <View>
                <Text className="text-sm font-semibold text-texto">Outros contextos</Text>
                <Text className="text-xs text-suave">Pesado e faixas azul a preta (opcional)</Text>
              </View>
              <View className="flex-row items-center gap-2">
                {Object.keys(contextos).length > 0 ? (
                  <Text className="text-xs text-suave">
                    {Object.keys(contextos).length} {Object.keys(contextos).length === 1 ? "nota" : "notas"}
                  </Text>
                ) : null}
                <Ionicons name={contextosAbertos ? "chevron-up" : "chevron-down"} size={18} color={cores.suave} />
              </View>
            </Pressable>
            {contextosAbertos
              ? CONTEXTOS_TECNICA.map((c) => (
                  <View key={c} className="gap-2 border-t border-borda pt-3">
                    <View className="flex-row items-center justify-between">
                      <Text className="text-sm text-texto">{ROTULOS_CONTEXTO[c]}</Text>
                      <Text className="text-xs text-suave">{contextos[c] === undefined ? "sem nota" : contextos[c]}</Text>
                    </View>
                    <EscalaNota
                      valor={contextos[c]}
                      limpavel
                      onChange={(nota) =>
                        setContextos((atual) => {
                          const { [c]: _removido, ...resto } = atual;
                          return nota === undefined ? resto : { ...resto, [c]: nota };
                        })
                      }
                    />
                  </View>
                ))
              : null}
          </View>
        </>
      ) : null}
      <Text className="text-base font-bold text-texto">Defesa</Text>
      <View className="gap-3 rounded-2xl border border-borda bg-superficie p-3.5">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-texto">Quando fazem em mim</Text>
          <Text className="text-xs text-suave">{defesa === undefined ? "sem nota" : defesa}</Text>
        </View>
        <EscalaNota valor={defesa} onChange={setDefesa} limpavel />
      </View>
      {ehFinalizacao ? (
        <View className="flex-row gap-3">
          <Contador
            titulo="Finalizei"
            valor={finalizei}
            onMais={() => setFinalizei((n) => n + 1)}
            onDesfazer={() => setFinalizei((n) => Math.max(0, n - 1))}
          />
          <Contador
            titulo="Finalizaram"
            valor={finalizaram}
            onMais={() => setFinalizaram((n) => n + 1)}
            onDesfazer={() => setFinalizaram((n) => Math.max(0, n - 1))}
          />
        </View>
      ) : null}
      <EscolhaProduto
        visivel={escolhendoCatalogo}
        titulo="Técnicas comuns do BJJ"
        opcoes={CATALOGO_TECNICAS_BJJ.map((t, i) => ({ valor: String(i), texto: `${t.nome} · ${ROTULOS_TIPO_TECNICA[t.tipo]}` }))}
        onEscolher={(valor) => {
          const escolhida = CATALOGO_TECNICAS_BJJ[Number(valor)];
          setNome(escolhida.nome);
          setTipo(escolhida.tipo);
          setEscolhendoCatalogo(false);
        }}
        onFechar={() => setEscolhendoCatalogo(false)}
      />
    </ModalFormulario>
  );
}
