import { useRouter } from "expo-router";
import { RolagemSegura } from "@/components/pagina";
import { Formulario } from "@/components/transacoes/formulario";
import type { DadosFormTransacao } from "@/lib/edicao-transacao";
import { useFinanceStore } from "@/stores/useFinanceStore";

export default function NovaTransacao() {
  const router = useRouter();
  const adicionarTransacao = useFinanceStore((s) => s.adicionarTransacao);
  const adicionarTransacoesRecorrentes = useFinanceStore((s) => s.adicionarTransacoesRecorrentes);

  async function salvar(dados: DadosFormTransacao) {
    if (dados.tipoRecorrencia === "unica") {
      await adicionarTransacao({ ...dados, grupoParcelaId: null });
    } else {
      await adicionarTransacoesRecorrentes({ ...dados, grupoParcelaId: null });
    }
    router.back();
  }

  return (
    <RolagemSegura>
      <Formulario rotuloBotao="Cadastrar transação" mensagemErro="A transação não foi salva." onSalvar={salvar} />
    </RolagemSegura>
  );
}
