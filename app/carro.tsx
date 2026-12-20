import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Botao } from "@/components/botao";
import { FolhaCalibragem } from "@/components/carro/folha-calibragem";
import { FolhaKm } from "@/components/carro/folha-km";
import { FolhaPlaca } from "@/components/carro/folha-placa";
import { TanqueAnimado } from "@/components/carro/tanque-animado";
import { GraficoConsumo } from "@/components/carro/grafico-consumo";
import { Cartao } from "@/components/cartao";
import { alertar, confirmar } from "@/components/confirmacao";
import { RolagemSegura } from "@/components/pagina";
import { formatarData, formatarMoeda } from "@/lib/calculos";
import {
  autonomiaEstimada,
  CAPACIDADE_TANQUE_LITROS,
  cicloAtualDoTanque,
  ciclosDoTanque,
  configCarro,
  formatarConsumo,
  referenciaDoTanque,
  resumirCarro,
  statusCalibragem,
  type TendenciaConsumo,
} from "@/lib/carro";
import { hojeISO } from "@/lib/datas";
import { intervaloSugerido } from "@/lib/serie-por-dias";
import { useFinanceStore } from "@/stores/useFinanceStore";

const ULTIMAS_CALIBRAGENS = 5;

function textoTendencia(t: TendenciaConsumo): { texto: string; classe: string } | null {
  if (t.tipo === "sem-base") return null;
  const percentual = `${Math.abs(t.percentual).toFixed(1).replace(".", ",")}%`;
  if (t.tipo === "subiu") return { texto: `▲ ${percentual} acima dos anteriores`, classe: "text-receita" };
  if (t.tipo === "desceu") return { texto: `▼ ${percentual} abaixo dos anteriores`, classe: "text-despesa" };
  return { texto: "= estável em relação aos anteriores", classe: "text-suave" };
}

export default function Carro() {
  const dados = useFinanceStore((s) => s.dados);
  const adicionarCalibragem = useFinanceStore((s) => s.adicionarCalibragem);
  const excluirCalibragem = useFinanceStore((s) => s.excluirCalibragem);
  const atualizarConfig = useFinanceStore((s) => s.atualizarConfig);
  const aplicarIntervaloCombustivel = useFinanceStore((s) => s.aplicarIntervaloCombustivel);
  const [registrando, setRegistrando] = useState(false);
  const [atualizandoKm, setAtualizandoKm] = useState(false);
  const [editandoPlaca, setEditandoPlaca] = useState(false);

  const resumo = useMemo(() => (dados ? resumirCarro(dados.transacoes) : null), [dados]);
  const referenciaTanque = useMemo(() => (dados ? referenciaDoTanque(ciclosDoTanque(dados.transacoes)) : null), [dados]);
  const sugestao = useMemo(
    () => (dados ? intervaloSugerido(dados.transacoes, dados.config.intervaloCombustivelRecusado) : null),
    [dados]
  );
  if (!dados || !resumo) return null;

  const cicloAtual = cicloAtualDoTanque(resumo.ultimo?.data ?? null, dados.config.leituraKm, hojeISO());
  const { intervaloCalibragemDias } = configCarro(dados.config);
  const status = statusCalibragem(dados.calibragens, intervaloCalibragemDias, hojeISO());
  const tendencia = textoTendencia(resumo.tendencia);
  const autonomia = autonomiaEstimada(resumo.mediaGeral);
  const recentes = [...dados.calibragens].sort((a, b) => b.data.localeCompare(a.data)).slice(0, ULTIMAS_CALIBRAGENS);

  async function remover(id: string) {
    const ok = await confirmar("Excluir calibragem", "Tem certeza? Esta ação não pode ser desfeita.", "Excluir");
    if (!ok) return;
    try {
      await excluirCalibragem(id);
    } catch {
      void alertar("Não foi possível excluir", "Nada foi alterado.");
    }
  }

  return (
    <RolagemSegura className="flex-1 bg-fundo" contentContainerClassName="gap-3 p-4">
      <Cartao>
        <Pressable onPress={() => setEditandoPlaca(true)} className="active:opacity-70">
          <Text className="text-lg font-bold tracking-tight text-texto">
            Peugeot 208 1.0{dados.config.placaCarro ? ` · ${dados.config.placaCarro}` : ""}
          </Text>
        </Pressable>
        <View className="flex-row justify-between">
          <Text className="text-sm text-suave">Tanque</Text>
          <Text className="text-sm font-semibold text-texto">{CAPACIDADE_TANQUE_LITROS} litros</Text>
        </View>
        {autonomia !== null ? (
          <View className="flex-row justify-between">
            <Text className="text-sm text-suave">Tanque cheio rende</Text>
            <Text className="text-sm font-semibold text-texto">≈ {autonomia} km</Text>
          </View>
        ) : null}
      </Cartao>

      <Cartao>
        <Text className="text-sm font-semibold text-suave">Tanque</Text>
        <TanqueAnimado referencia={referenciaTanque} atual={cicloAtual} onAtualizarKm={() => setAtualizandoKm(true)} />
        {sugestao ? (
          <View className="gap-2 rounded-2xl border border-borda bg-elevada p-3">
            <Text className="text-sm text-texto">
              Seus últimos 3 ciclos duraram ~{sugestao.sugerido} dias, mas a repetição do combustível está em {sugestao.atual}.
              Ajustar para {sugestao.sugerido}?
            </Text>
            <Botao titulo="Ajustar" onPress={() => void aplicarIntervaloCombustivel(sugestao.grupoId, sugestao.sugerido)} />
            <Botao
              titulo="Agora não"
              variante="secundario"
              onPress={() => void atualizarConfig({ intervaloCombustivelRecusado: sugestao.sugerido })}
            />
          </View>
        ) : null}
      </Cartao>

      <Cartao>
        <Text className="text-sm font-semibold text-suave">Consumo</Text>
        {resumo.ultimo ? (
          <>
            <Text className="text-3xl font-bold tracking-tight text-texto">{formatarConsumo(resumo.ultimo.consumo)}</Text>
            <Text className="text-xs text-suave">Último abastecimento, {formatarData(resumo.ultimo.data)}</Text>
            {resumo.mediaUltimos !== null ? (
              <Text className="text-sm text-texto">Média dos últimos 5: {formatarConsumo(resumo.mediaUltimos)}</Text>
            ) : null}
            {tendencia ? <Text className={`text-sm font-semibold ${tendencia.classe}`}>{tendencia.texto}</Text> : null}
            <View className="flex-row justify-between pt-1">
              <Text className="text-sm text-suave">Preço por litro</Text>
              <Text className="text-sm text-texto">{formatarMoeda(resumo.ultimo.precoPorLitro)}</Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-sm text-suave">Custo por Km</Text>
              <Text className="text-sm text-texto">{formatarMoeda(resumo.ultimo.custoPorKm)}</Text>
            </View>
          </>
        ) : (
          <Text className="text-sm text-suave">
            Anote os litros e o Km na Despesa de Combustível, ao efetivar ou ao editar, para ver o consumo aqui.
          </Text>
        )}
      </Cartao>

      <Cartao>
        <Text className="text-sm font-semibold text-suave">Últimos abastecimentos</Text>
        <GraficoConsumo pontos={resumo.grafico} media={resumo.mediaGeral} />
      </Cartao>

      <Cartao>
        <Text className="text-sm font-semibold text-suave">Calibragem dos pneus</Text>
        {status.tipo === "sem-registro" ? (
          <Text className="text-base text-texto">Registrar primeira calibragem</Text>
        ) : status.tipo === "em-dia" ? (
          <Text className="text-base font-semibold text-texto">
            {status.diasRestantes === 0
              ? "Vence hoje"
              : `Faltam ${status.diasRestantes} ${status.diasRestantes === 1 ? "dia" : "dias"}`}{" "}
            <Text className="text-sm font-normal text-suave">(até {formatarData(status.vence)})</Text>
          </Text>
        ) : (
          <Text className="text-base font-semibold text-despesa">
            Atrasada há {status.diasAtraso} {status.diasAtraso === 1 ? "dia" : "dias"}
          </Text>
        )}
        <Text className="text-xs text-suave">Intervalo de {intervaloCalibragemDias} dias</Text>
        <Botao titulo="Registrar calibragem" onPress={() => setRegistrando(true)} />
        {recentes.map((c) => (
          <View key={c.id} className="flex-row items-center justify-between py-1">
            <Text className="text-sm text-texto">
              {formatarData(c.data)}
              {c.psi ? ` · ${String(c.psi).replace(".", ",")} PSI` : ""}
            </Text>
            <Pressable onPress={() => void remover(c.id)} className="px-2 py-1 active:opacity-70">
              <Text className="text-sm font-semibold text-despesa">Excluir</Text>
            </Pressable>
          </View>
        ))}
      </Cartao>

      {atualizandoKm ? (
        <FolhaKm
          kmAtual={cicloAtual?.km}
          onFechar={() => setAtualizandoKm(false)}
          onSalvar={(km) => atualizarConfig({ leituraKm: { data: hojeISO(), km } })}
        />
      ) : null}
      {registrando ? <FolhaCalibragem onFechar={() => setRegistrando(false)} onSalvar={adicionarCalibragem} /> : null}
      {editandoPlaca ? (
        <FolhaPlaca
          placaAtual={dados.config.placaCarro}
          onFechar={() => setEditandoPlaca(false)}
          onSalvar={(placa) => atualizarConfig({ placaCarro: placa || undefined })}
        />
      ) : null}
    </RolagemSegura>
  );
}
