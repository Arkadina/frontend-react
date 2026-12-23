import { Navigate, useSearchParams } from "react-router-dom";

import FullPageLoader from "@/components/shared/FullPageLoader";
import { useSession } from "@/providers/SessionProvider";
import { safeRedirect } from "@/utils/safeRedirect";

/**
 * Volta do Google e dos links de e-mail. O cliente do Supabase troca o `?code=` por uma sessão ao iniciar;
 * aqui só esperamos o resultado. O perfil de quem entra pela primeira vez é criado pelo SessionSync.
 */
export default function AuthCallbackPage() {
  const { session, isLoading } = useSession();
  const [params] = useSearchParams();

  if (isLoading) return <FullPageLoader label="Entrando na sua conta" />;
  if (session) return <Navigate to={safeRedirect(params.get("redirect_to"))} replace />;

  return (
    <Navigate
      to="/login"
      replace
      state={{ authError: "Não foi possível entrar por este link. Ele pode ter expirado: tente de novo." }}
    />
  );
}
