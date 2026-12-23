import { Navigate, Outlet, useLocation, useSearchParams } from "react-router-dom";

import FullPageLoader from "@/components/shared/FullPageLoader";
import { useSession } from "@/providers/SessionProvider";
import { safeRedirect } from "@/utils/safeRedirect";

/** Só deixa passar quem está logado; os outros vão para o login e voltam para cá depois. */
export function RequireAuth() {
  const { session, isLoading } = useSession();
  const { pathname, search } = useLocation();

  if (isLoading) return <FullPageLoader />;
  if (!session) {
    const from = `${pathname}${search}`;
    return <Navigate to={from === "/" ? "/login" : `/login?from=${encodeURIComponent(from)}`} replace />;
  }
  return <Outlet />;
}

/** Login e cadastro: quem já está logado segue para onde queria ir (`?from=`) ou para o início. */
export function GuestOnly() {
  const { session, isLoading } = useSession();
  const [params] = useSearchParams();

  if (isLoading) return <FullPageLoader />;
  if (session) return <Navigate to={safeRedirect(params.get("from"))} replace />;
  return <Outlet />;
}
