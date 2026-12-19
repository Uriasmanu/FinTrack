import { TelaJiujitsu } from "@/components/jiujitsu/tela-jiujitsu";
import { RolagemSegura } from "@/components/pagina";

export default function Jiujitsu() {
  return (
    <RolagemSegura className="flex-1 bg-fundo" contentContainerClassName="gap-3 p-4">
      <TelaJiujitsu />
    </RolagemSegura>
  );
}
