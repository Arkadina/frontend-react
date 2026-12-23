export const INSTAGRAM_URL = "https://www.instagram.com/highus.io/";
export const DISCORD_URL = "https://discord.gg/wM7V8PKyvY";

/** Site público (Next.js): landing, banco de questões aberto e páginas legais. */
export const SITE_URL = import.meta.env.VITE_SITE_URL || "https://www.highus.com.br";
export const SITE_NAME = "Highus";
export const LEGAL_URL = `${SITE_URL}/legal`;

/** Endereço deste app, usado nos links de volta do Supabase (OAuth, e-mails). */
export const APP_ORIGIN = window.location.origin;
export const AUTH_CALLBACK_URL = `${APP_ORIGIN}/auth/callback`;
