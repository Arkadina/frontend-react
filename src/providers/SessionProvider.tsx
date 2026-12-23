import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";

import { createClient } from "@/utils/supabase/client";

type SessionContextValue = {
  session: Session | null;
  /** `true` até o Supabase dizer se há sessão salva (ou trocar o código do link por uma). */
  isLoading: boolean;
};

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

/** Sessão do Supabase para as rotas protegidas. Substitui o `proxy.ts` do app antigo. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState<SessionContextValue>({ session: null, isLoading: true });

  useEffect(() => {
    const { data } = createClient().auth.onAuthStateChange((event, session) => {
      // Sem isto, os dados em cache de uma conta apareceriam para a próxima.
      if (event === "SIGNED_OUT") queryClient.clear();
      setValue({ session, isLoading: false });
    });

    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSession precisa estar dentro de SessionProvider.");
  return context;
}
