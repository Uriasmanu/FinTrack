import { useState } from "react";
import { TelaAcademia } from "@/components/academia/tela-academia";
import { TelaJiujitsu } from "@/components/jiujitsu/tela-jiujitsu";
import { RolagemSegura } from "@/components/pagina";
import { Segmento } from "@/components/segmento";

type AbaTreino = "jiu" | "academia";

export default function Treino() {
  const [aba, setAba] = useState<AbaTreino>("jiu");

  return (
    <RolagemSegura className="flex-1 bg-fundo" contentContainerClassName="gap-3 p-4">
      <Segmento<AbaTreino>
        opcoes={[
          { valor: "jiu", texto: "Jiu" },
          { valor: "academia", texto: "Academia" },
        ]}
        valor={aba}
        onChange={setAba}
      />
      {aba === "jiu" ? <TelaJiujitsu /> : <TelaAcademia />}
    </RolagemSegura>
  );
}
