import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { useRouteError } from "react-router-dom";

import { Button } from "@/components/ui/button";

/** Erro inesperado numa página (ou falha ao baixar o código dela depois de uma atualização do site). */
export default function RouteError() {
  const error = useRouteError();

  useEffect(() => console.error(error), [error]);

  return (
    <div role="alert" className="flex min-h-[60vh] w-full flex-col items-center justify-center px-6 text-center">
      <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
        <TriangleAlert className="size-6" />
      </span>
      <h1 className="mt-5 text-xl font-semibold text-foreground">Algo deu errado</h1>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
        Não foi possível abrir esta página. Recarregue para tentar de novo.
      </p>
      <Button className="mt-6" onClick={() => window.location.reload()}>
        <RotateCcw />
        Recarregar
      </Button>
    </div>
  );
}
