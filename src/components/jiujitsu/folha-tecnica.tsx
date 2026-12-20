import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { Chips } from "@/components/chips";
import { alertar, confirmar } from "@/components/confirmacao";
import { EscolhaProduto } from "@/components/mercado/escolha-produto";
import { Interruptor } from "@/components/interruptor";
import { ModalFormulario } from "@/components/modal-formulario";
import {
  CATALOGO_TECNICAS_BJJ,
  CONFIANCA_MAXIMA,
  CONTEXTOS_TECNICA,
  ROTULOS_CONTEXTO,
  ROTULOS_TIPO_TECNICA,
  TIPOS_TECNICA,
  trocaApagaContadores,
} from "@/lib/jiujitsu";
import type { ContextoTecnica, EntradaTecnica, Tecnica, TipoTecnica } from "@/types";

type Props = {
  tecnica?: Tecnica;
  tipoInicial: TipoTecnica;
  onFechar: () => void;
  onSalvar: (entrada: EntradaTecnica) => Promise<"ok" | "duplicado">;
  onExcluir?: () => Promise<"ok">;
  abrirCatalogo?: boolean;
};

function Passo({ rotulo, onPress }: { rotulo: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} className="h-9 w-9 items-center justify-center rounded-full bg-elevada active:opacity-70">
      <Text className="text-lg font-semibold text-texto">{rotulo}</Text>
    </Pressable>
  );
}

type NotaContextoProps = { rotulo: string; nota: number | undefined; inicial: number; onChange: (nota: number | undefined) => void };

function NotaContexto({ rotulo, nota, inicial, onChange }: NotaContextoProps) {
  return (
    <View className="flex-row items-center justify-between">
      <Text className="flex-1 text-base text-texto">{rotulo}</Text>
      <View className="flex-row items-center gap-3">
        <Passo rotulo="−" onPress={() => onChange(Math.max(0, (nota ?? inicial) - (nota === undefined ? 0 : 1)))} />
        <Text className="w-8 text-center text-xl font-bold text-texto">{nota ?? "—"}</Text>
        <Passo rotulo="+" onPress={() => onChange(Math.min(CONFIANCA_MAXIMA, (nota ?? inicial) + (nota === undefined ? 0 : 1)))} />
        <Pressable
          onPress={() => onChange(undefined)}
          disabled={nota === undefined}
          className={`h-9 justify-center rounded-full bg-elevada px-3 active:opacity-70 ${nota === undefined ? "opacity-40" : ""}`}
        >
          <Text className="text-sm font-semibold text-texto">Limpar</Text>
        </Pressable>
      </View>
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

export function FolhaTecnica({ tecnica, tipoInicial, onFechar, onSalvar, onExcluir, abrirCatalogo = false }: Props) {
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
  const [escolhendoCatalogo, setEscolhendoCatalogo] = useState(abrirCatalogo);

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
    <ModalFormulario onFechar={onFechar}>
      <Text className="text-2xl font-bold tracking-tight text-texto">{tecnica ? "Editar técnica" : "Nova técnica"}</Text>
      <Campo rotulo="Nome" valor={nome} onChangeText={setNome} erro={erro} />
      {!tecnica ? (
        <Pressable onPress={() => setEscolhendoCatalogo(true)} className="self-start active:opacity-70">
          <Text className="text-sm font-semibold text-marca">Escolher de uma lista de técnicas comuns do BJJ</Text>
        </Pressable>
      ) : null}
      <Chips<TipoTecnica>
        opcoes={TIPOS_TECNICA.map((t) => ({ valor: t, texto: ROTULOS_TIPO_TECNICA[t] }))}
        valor={tipo}
        onChange={setTipo}
      />
      <Interruptor rotulo="Só defesa (não executo)" valor={soDefesa} onChange={setSoDefesa} />
      {!soDefesa ? (
        <>
      <View className="gap-2">
        <Text className="text-sm font-semibold text-suave">Confiança (faixa branca, parceiro leve)</Text>
        <View className="flex-row items-center gap-4">
          <Passo rotulo="−" onPress={() => setConfianca((c) => Math.max(0, c - 1))} />
          <Text className="w-10 text-center text-2xl font-bold text-texto">{confianca}</Text>
          <Passo rotulo="+" onPress={() => setConfianca((c) => Math.min(CONFIANCA_MAXIMA, c + 1))} />
        </View>
      </View>
      <View className="gap-3">
        <Text className="text-sm font-semibold text-suave">Em outros contextos (opcional)</Text>
        {CONTEXTOS_TECNICA.map((c) => (
          <NotaContexto
            key={c}
            rotulo={ROTULOS_CONTEXTO[c]}
            nota={contextos[c]}
            inicial={confianca}
            onChange={(nota) =>
              setContextos((atual) => {
                const { [c]: _removido, ...resto } = atual;
                return nota === undefined ? resto : { ...resto, [c]: nota };
              })
            }
          />
        ))}
      </View>
        </>
      ) : null}
      <View className="gap-2">
        <Text className="text-sm font-semibold text-suave">Defesa (opcional)</Text>
        <NotaContexto rotulo="Quando fazem em mim" nota={defesa} inicial={5} onChange={setDefesa} />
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
      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
      {onExcluir ? <Botao titulo="Excluir" variante="perigo" onPress={() => void excluir()} /> : null}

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
