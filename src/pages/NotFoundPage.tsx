import { SearchX } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { buttonVariants } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function NotFoundPage() {
  usePageTitle("Página não encontrada");
  const { pathname } = useLocation();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <span className="grid size-14 place-items-center rounded-xl bg-muted text-muted-foreground">
        <SearchX className="size-7" strokeWidth={1.75} />
      </span>
      <h1 className="mt-6 text-[1.75rem] font-semibold tracking-tight text-foreground">Página não encontrada</h1>
      <p className="mt-2 max-w-full break-all text-sm leading-6 text-muted-foreground">
        O endereço <span className="font-medium text-foreground">{pathname}</span> não existe ou foi removido.
      </p>
      <Link to="/" className={buttonVariants({ className: "mt-8" })}>
        Voltar para o início
      </Link>
    </main>
  );
}
