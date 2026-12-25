import type { ReactNode } from "react";
import { Loader2, ShieldAlert } from "lucide-react";

import { useUserStore } from "@/providers/UserStoreProvider";

/** Mostra o conteúdo só para administradores. É só a tela: quem protege os dados é o banco. */
export function AdminOnly({ children }: { children?: ReactNode }) {
  const user = useUserStore((state) => state.user);

  if (!user) {
    return (
      <div className="flex min-h-[60dvh] w-full items-center justify-center">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (user.role !== "admin") {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-center px-6 py-16 text-center">
        <div className="mb-4 flex size-14 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <ShieldAlert className="size-7" />
        </div>
        <h1 className="text-2xl font-semibold text-foreground">Acesso restrito</h1>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">Esta área é exclusiva para administradores.</p>
      </div>
    );
  }

  return <>{children}</>;
}
