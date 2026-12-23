const AUTH_PATHS = ["/login", "/signup", "/auth/callback"];

/**
 * Caminho interno seguro para voltar depois do login.
 * Só aceita rotas deste app (nunca outro domínio) e converte links antigos (`/dashboard/listas` → `/listas`).
 */
export function safeRedirect(target: string | null | undefined, fallback = "/") {
  if (!target || !/^\/(?![/\\])/.test(target)) return fallback;

  const path = target.replace(/^\/dashboard(?=\/|\?|#|$)/, "") || "/";
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (/^\/[/\\]/.test(normalized)) return fallback;
  if (AUTH_PATHS.some((authPath) => normalized.startsWith(authPath))) return fallback;

  return normalized;
}
