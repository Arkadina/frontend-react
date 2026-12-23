import type { AuthError } from "@supabase/supabase-js";

import { AUTH_CALLBACK_URL } from "@/constants/origin";
import { createClient } from "@/utils/supabase/client";
import { safeRedirect } from "@/utils/safeRedirect";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_credentials: "E-mail ou senha inválidos.",
  email_address_invalid: "E-mail inválido.",
  email_not_confirmed: "Confirme seu e-mail antes de entrar. O link está na sua caixa de entrada.",
  user_already_exists: "Este usuário já existe.",
  weak_password: "Escolha uma senha mais forte.",
  same_password: "A nova senha precisa ser diferente da atual.",
  over_email_send_rate_limit: "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
  over_request_rate_limit: "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
};

export function authErrorMessage(error: AuthError) {
  if (error.name === "AuthRetryableFetchError") return "Sem conexão com o servidor. Tente de novo.";
  return (error.code && ERROR_MESSAGES[error.code]) || error.message;
}

/** Endereço de volta do OAuth e dos e-mails. Precisa estar nas Redirect URLs do Supabase. */
function callbackUrl(redirectTo?: string) {
  const url = new URL(AUTH_CALLBACK_URL);
  if (redirectTo && redirectTo !== "/") url.searchParams.set("redirect_to", redirectTo);
  return url.toString();
}

export const signIn = (email: string, password: string) => createClient().auth.signInWithPassword({ email, password });

export const signUp = (email: string, password: string) =>
  createClient().auth.signUp({ email, password, options: { emailRedirectTo: callbackUrl() } });

export const signInWithGoogle = (from: string | null) =>
  createClient().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(safeRedirect(from)) },
  });

export const sendPasswordReset = (email: string) =>
  createClient().auth.resetPasswordForEmail(email, { redirectTo: callbackUrl("/atualizar-senha") });

export const updatePassword = (password: string) => createClient().auth.updateUser({ password });
