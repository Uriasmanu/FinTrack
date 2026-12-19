import { TelaAcademia } from "@/components/academia/tela-academia";
import { RolagemSegura } from "@/components/pagina";

export default function Academia() {
  return (
    <RolagemSegura className="flex-1 bg-fundo" contentContainerClassName="gap-3 p-4">
      <TelaAcademia />
    </RolagemSegura>
  );
}
