import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Botao } from "@/components/botao";
import { Campo } from "@/components/campo";
import { Chips } from "@/components/chips";
import { ChipsMulti } from "@/components/chips-multi";
import { ModalFormulario } from "@/components/modal-formulario";
import { GRUPOS_MUSCULARES, ROTULOS_GRUPO, type GrupoMuscular } from "@/lib/corpo";
import { diasEntre } from "@/lib/corpo";
import { normalizarTexto } from "@/lib/mercado-produtos";
import { CATALOGO_TECNICAS_BJJ, ROTULOS_TIPO_TECNICA, rotuloDiasAtras, TIPOS_TECNICA, tecnicasDoTipo } from "@/lib/jiujitsu";
import { useCores } from "@/tema";
import type { EntradaTecnica, SessaoJiujitsu, Tecnica, TipoTecnica } from "@/types";

type Props = {
  tecnicas: Tecnica[];
  selecionadasHoje: string[];
  gruposMuscularesHoje: GrupoMuscular[];
  luteiHoje: boolean;
  onFechar: () => void;
  onSalvar: (tecnicaIds: string[], gruposMusculares: GrupoMuscular[], lutei: boolean) => Promise<void>;
  ultimaSessao: SessaoJiujitsu | null;
  hoje: string;
  onCriarTecnica: (entrada: EntradaTecnica) => Promise<"ok" | "duplicado">;
};

export function FolhaSessao({
  tecnicas,
  selecionadasHoje,
  gruposMuscularesHoje,
  luteiHoje,
  onFechar,
  onSalvar,
  ultimaSessao,
  hoje,
  onCriarTecnica,
}: Props) {
  const [selecionadas, setSelecionadas] = useState<string[]>(selecionadasHoje);
  const [gruposMusculares, setGruposMusculares] = useState<GrupoMuscular[]>(gruposMuscularesHoje);
  const [lutei, setLutei] = useState(luteiHoje);
  const [salvando, setSalvando] = useState(false);
  const [adicionando, setAdicionando] = useState(false);
  const [verCatalogo, setVerCatalogo] = useState(false);
  const [buscaCatalogo, setBuscaCatalogo] = useState("");
  const [tiposFechados, setTiposFechados] = useState<TipoTecnica[]>([]);
  const [novoNome, setNovoNome] = useState("");
  const [novoTipo, setNovoTipo] = useState<TipoTecnica>("guarda");
  const [erroNovo, setErroNovo] = useState<string | undefined>();
  const [marcarAoAparecer, setMarcarAoAparecer] = useState<{ nome: string; tipo: TipoTecnica } | null>(null);
  const cores = useCores();

  const tecnicasAnteriores = (ultimaSessao?.tecnicaIds ?? [])
    .map((id) => tecnicas.find((t) => t.id === id))
    .filter((t): t is Tecnica => t !== undefined);

  function repetirAnterior() {
    setSelecionadas((atual) => [...new Set([...atual, ...tecnicasAnteriores.map((t) => t.id)])]);
    if (ultimaSessao && gruposMusculares.length === 0) setGruposMusculares(ultimaSessao.gruposMusculares);
  }

  useEffect(() => {
    if (!marcarAoAparecer) return;
    const alvo = normalizarTexto(marcarAoAparecer.nome);
    const criada = tecnicas.find((t) => t.tipo === marcarAoAparecer.tipo && normalizarTexto(t.nome) === alvo);
    if (!criada) return;
    setSelecionadas((atual) => (atual.includes(criada.id) ? atual : [...atual, criada.id]));
    setMarcarAoAparecer(null);
  }, [tecnicas, marcarAoAparecer]);

  async function adicionarPosicao(nome: string, tipo: TipoTecnica) {
    if (!nome.trim()) {
      setErroNovo("Informe o nome da posição.");
      return;
    }
    const existente = tecnicas.find((t) => t.tipo === tipo && normalizarTexto(t.nome) === normalizarTexto(nome));
    if (existente) {
      setSelecionadas((atual) => (atual.includes(existente.id) ? atual : [...atual, existente.id]));
    } else {
      await onCriarTecnica({ nome, tipo, confianca: 0, contextos: {}, finalizei: 0, finalizaram: 0 });
      setMarcarAoAparecer({ nome, tipo });
    }
    setNovoNome("");
    setErroNovo(undefined);
    setAdicionando(false);
  }

  const catalogo = [
    ...tecnicas.map((t) => ({ nome: t.nome, tipo: t.tipo, propria: true })),
    ...CATALOGO_TECNICAS_BJJ.filter(
      (c) => !tecnicas.some((t) => t.tipo === c.tipo && normalizarTexto(t.nome) === normalizarTexto(c.nome))
    ).map((c) => ({ nome: c.nome, tipo: c.tipo, propria: false })),
  ].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const termoNovo = normalizarTexto(novoNome);
  const sugestoes = termoNovo.length >= 2 ? catalogo.filter((c) => normalizarTexto(c.nome).includes(termoNovo)).slice(0, 5) : [];

  function alternar(id: string) {
    setSelecionadas((atual) => (atual.includes(id) ? atual.filter((a) => a !== id) : [...atual, id]));
  }

  async function salvar() {
    setSalvando(true);
    try {
      await onSalvar(selecionadas, selecionadas.length ? gruposMusculares : [], lutei);
      onFechar();
    } finally {
      setSalvando(false);
    }
  }

  if (verCatalogo) {
    const termo = normalizarTexto(buscaCatalogo);
    const grupos = TIPOS_TECNICA.map((tipo) => ({
      tipo,
      itens: catalogo.filter((c) => c.tipo === tipo && (!termo || normalizarTexto(c.nome).includes(termo))),
    })).filter((g) => g.itens.length > 0);
    const aberto = (tipo: TipoTecnica) => termo.length > 0 || !tiposFechados.includes(tipo);
    const marcadasDoTipo = (itens: typeof catalogo) =>
      itens.filter((c) => {
        const r = tecnicas.find((t) => t.tipo === c.tipo && normalizarTexto(t.nome) === normalizarTexto(c.nome));
        return r ? selecionadas.includes(r.id) : false;
      }).length;
    return (
      <ModalFormulario onFechar={() => setVerCatalogo(false)}>
        <Pressable onPress={() => setVerCatalogo(false)} className="flex-row items-center gap-1 self-start py-1 active:opacity-70">
          <Ionicons name="chevron-back" size={18} color={cores.marca} />
          <Text className="text-sm font-semibold text-marca">Treino de hoje</Text>
        </Pressable>
        <Text className="text-2xl font-bold tracking-tight text-texto">Catálogo de posições</Text>
        <TextInput
          value={buscaCatalogo}
          onChangeText={setBuscaCatalogo}
          placeholder="Buscar posição"
          placeholderTextColor={cores.suave}
          className="rounded-2xl border border-borda bg-superficie px-4 py-3.5 text-base text-texto"
        />
        {grupos.map(({ tipo, itens }) => (
          <View key={tipo} className="overflow-hidden rounded-2xl border border-borda bg-superficie">
            <Pressable
              onPress={() => setTiposFechados((atual) => (atual.includes(tipo) ? atual.filter((t) => t !== tipo) : [...atual, tipo]))}
              className="flex-row items-center justify-between px-4 py-3 active:opacity-70"
            >
              <Text className="text-sm font-bold text-texto">{ROTULOS_TIPO_TECNICA[tipo]}</Text>
              <View className="flex-row items-center gap-2">
                <Text className="text-xs text-suave">
                  {itens.length} {itens.length === 1 ? "posição" : "posições"}
                  {marcadasDoTipo(itens) > 0 ? ` · ${marcadasDoTipo(itens)} marcada${marcadasDoTipo(itens) > 1 ? "s" : ""}` : ""}
                </Text>
                <Ionicons name={aberto(tipo) ? "chevron-down" : "chevron-forward"} size={16} color={cores.suave} />
              </View>
            </Pressable>
            {aberto(tipo) ? itens.map((c) => {
              const registrada = tecnicas.find((t) => t.tipo === c.tipo && normalizarTexto(t.nome) === normalizarTexto(c.nome));
              const marcada = registrada ? selecionadas.includes(registrada.id) : false;
              return (
                <Pressable
                  key={`${c.tipo}-${c.nome}`}
                  onPress={() => (registrada ? alternar(registrada.id) : void adicionarPosicao(c.nome, c.tipo))}
                  className="flex-row items-center gap-3 border-t border-borda px-4 py-3 active:opacity-70"
                >
                  <Text className="flex-1 text-sm text-texto">{c.nome}</Text>
                  {c.propria ? <Text className="rounded-full bg-marca-clara px-2 py-0.5 text-[10px] font-bold text-marca">sua</Text> : null}
                  <View className={`h-7 w-7 items-center justify-center rounded-full ${marcada ? "bg-receita" : "bg-marca-clara"}`}>
                    <Ionicons name={marcada ? "checkmark" : "add"} size={16} color={marcada ? cores.fundo : cores.marca} />
                  </View>
                </Pressable>
              );
            }) : null}
          </View>
        ))}
        {grupos.length === 0 ? <Text className="py-4 text-center text-sm text-suave">Nenhuma posição encontrada.</Text> : null}
        <Botao titulo={`Voltar ao treino${selecionadas.length ? ` (${selecionadas.length} marcada${selecionadas.length > 1 ? "s" : ""})` : ""}`} onPress={() => setVerCatalogo(false)} />
      </ModalFormulario>
    );
  }

  return (
    <ModalFormulario onFechar={onFechar}>
      <View className="flex-row items-center justify-between">
        <Text className="text-2xl font-bold tracking-tight text-texto">Treino de hoje</Text>
        {selecionadas.length > 0 ? (
          <View className="rounded-full bg-marca-clara px-3 py-1">
            <Text className="text-xs font-semibold text-marca">{selecionadas.length} marcada{selecionadas.length > 1 ? "s" : ""}</Text>
          </View>
        ) : null}
      </View>
      <Text className="text-[13px] text-suave">Marque as posições que você treinou ou rolou hoje. Pode ser mais de uma.</Text>

      <View className="flex-row gap-2">
        <Pressable
          onPress={() => setAdicionando((v) => !v)}
          className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border border-marca py-3 active:opacity-80"
        >
          <Ionicons name={adicionando ? "remove" : "add"} size={18} color={cores.marca} />
          <Text className="text-sm font-bold text-marca">Adicionar posição</Text>
        </Pressable>
        <Pressable
          onPress={() => setVerCatalogo(true)}
          className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border border-borda bg-superficie py-3 active:opacity-80"
        >
          <Ionicons name="list-outline" size={18} color={cores.texto} />
          <Text className="text-sm font-bold text-texto">Catálogo</Text>
        </Pressable>
      </View>

      {adicionando ? (
        <View className="gap-3 rounded-2xl border border-borda bg-superficie p-3.5">
          <Campo rotulo="Nome da posição" valor={novoNome} onChangeText={setNovoNome} erro={erroNovo} />
          {sugestoes.length > 0 ? (
            <View className="gap-1.5">
              <Text className="text-xs text-suave">Sugestões do catálogo:</Text>
              <View className="flex-row flex-wrap gap-1.5">
                {sugestoes.map((c) => (
                  <Pressable
                    key={`${c.tipo}-${c.nome}`}
                    onPress={() => {
                      setNovoNome(c.nome);
                      setNovoTipo(c.tipo);
                    }}
                    className="rounded-full bg-elevada px-3 py-1.5 active:opacity-70"
                  >
                    <Text className="text-xs text-texto">
                      {c.nome} · {ROTULOS_TIPO_TECNICA[c.tipo]}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
          <Chips<TipoTecnica>
            opcoes={TIPOS_TECNICA.map((t) => ({ valor: t, texto: ROTULOS_TIPO_TECNICA[t] }))}
            valor={novoTipo}
            onChange={setNovoTipo}
          />
          <Botao titulo="Adicionar e marcar" onPress={() => void adicionarPosicao(novoNome, novoTipo)} />
        </View>
      ) : null}

      {ultimaSessao && tecnicasAnteriores.length > 0 ? (
        <View className="rounded-2xl border border-borda bg-superficie p-3.5">
          <Text className="mb-2 text-xs font-bold uppercase text-suave">
            Último treino ({rotuloDiasAtras(diasEntre(ultimaSessao.data, hoje)).toLowerCase()})
          </Text>
          <View className="flex-row flex-wrap gap-1.5">
            {tecnicasAnteriores.map((t) => (
              <Text key={t.id} className="rounded-full bg-elevada px-3 py-1.5 text-xs text-texto">
                {t.nome}
              </Text>
            ))}
          </View>
          <Pressable onPress={repetirAnterior} className="mt-2.5 flex-row items-center justify-center gap-1.5 rounded-xl bg-marca py-[11px] active:opacity-80">
            <Ionicons name="repeat-outline" size={15} color={cores.marcaSobre} />
            <Text className="text-[13px] font-bold text-marca-sobre">Repetir as mesmas técnicas</Text>
          </Pressable>
        </View>
      ) : null}

      <View className="gap-2 rounded-2xl border border-borda bg-superficie p-3.5">
        <Text className="text-sm font-semibold text-texto">O que rolou hoje?</Text>
        <View className="flex-row gap-2">
          {([false, true] as const).map((v) => (
            <Pressable
              key={String(v)}
              onPress={() => setLutei(v)}
              className={`flex-1 rounded-xl py-2.5 ${lutei === v ? "bg-marca" : "bg-elevada"}`}
            >
              <Text className={`text-center text-sm font-bold ${lutei === v ? "text-marca-sobre" : "text-suave"}`}>
                {v ? "Lutei" : "Só posição"}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text className="text-xs text-suave">Luta gasta mais energia e pesa mais na fadiga.</Text>
      </View>

      <View className="gap-2 rounded-2xl border border-borda bg-superficie p-3.5">
        <Text className="text-sm font-semibold text-texto">Onde você sentiu fadiga hoje?</Text>
        <Text className="text-xs text-suave">Marque os grupos musculares afetados. Só é salvo se houver técnica marcada.</Text>
        <ChipsMulti<GrupoMuscular>
          opcoes={GRUPOS_MUSCULARES.map((g) => ({ valor: g, texto: ROTULOS_GRUPO[g] }))}
          valores={gruposMusculares}
          onChange={setGruposMusculares}
        />
      </View>

      {TIPOS_TECNICA.map((tipo) => {
        const doTipo = tecnicasDoTipo(tecnicas, tipo);
        if (doTipo.length === 0) return null;
        return (
          <View key={tipo} className="gap-1">
            <Text className="text-xs font-semibold uppercase tracking-wide text-suave">{ROTULOS_TIPO_TECNICA[tipo]}</Text>
            <View className="rounded-2xl border border-borda bg-superficie px-4">
              {doTipo.map((t, i) => {
                const marcado = selecionadas.includes(t.id);
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => alternar(t.id)}
                    className={`flex-row items-center gap-3 py-3 active:opacity-70 ${i > 0 ? "border-t border-borda" : ""}`}
                  >
                    <Ionicons name={marcado ? "checkbox" : "square-outline"} size={22} color={marcado ? cores.marca : cores.suave} />
                    <Text className="flex-1 text-base text-texto">{t.nome}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
      {tecnicas.length === 0 ? (
        <View className="items-center gap-2.5 rounded-[18px] border border-borda p-[22px]">
          <View className="h-[52px] w-[52px] items-center justify-center rounded-[18px] bg-marca-clara">
            <Ionicons name="book-outline" size={22} color={cores.marca} />
          </View>
          <Text className="text-center text-[12.5px] text-suave">
            Nenhuma técnica cadastrada ainda. Comece escolhendo do catálogo de técnicas comuns do BJJ.
          </Text>
          <Pressable onPress={() => setVerCatalogo(true)} className="flex-row items-center gap-1.5 rounded-[14px] bg-marca px-4 py-[13px] active:opacity-80">
            <Ionicons name="list-outline" size={16} color={cores.marcaSobre} />
            <Text className="text-[13.5px] font-extrabold text-marca-sobre">Ver catálogo de técnicas BJJ</Text>
          </Pressable>
        </View>
      ) : null}

      <Botao titulo={salvando ? "Salvando..." : "Salvar"} desabilitado={salvando} onPress={() => void salvar()} />
      <Botao titulo="Cancelar" variante="secundario" onPress={onFechar} />
    </ModalFormulario>
  );
}
