import { Segmento } from "@/components/segmento";
import type { FiltroOrigem } from "@/lib/mercado-consulta";

const OPCOES: { valor: FiltroOrigem; texto: string }[] = [
  { valor: "todas", texto: "Todas" },
  { valor: "ifood", texto: "iFood" },
  { valor: "presencial", texto: "Presencial" },
  { valor: "outra", texto: "Outra" },
];

export function FiltroOrigemMercado({ valor, onChange }: { valor: FiltroOrigem; onChange: (v: FiltroOrigem) => void }) {
  return <Segmento<FiltroOrigem> opcoes={OPCOES} valor={valor} onChange={onChange} />;
}
