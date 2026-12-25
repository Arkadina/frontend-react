import { FunctionsHttpError } from "@supabase/supabase-js";

type FunctionErrorBody = { error?: string; code?: string };

/** Corpo do erro devolvido por uma edge function ({ error, code }), ou null se ela nem respondeu. */
export async function functionErrorBody(error: unknown): Promise<FunctionErrorBody | null> {
  if (!(error instanceof FunctionsHttpError)) return null;
  try {
    return await (error.context as Response).json();
  } catch {
    return null;
  }
}

/** Mensagem de erro de uma edge function, ou `fallback` se ela não mandou nenhuma. */
export const functionErrorMessage = async (error: unknown, fallback: string) =>
  (await functionErrorBody(error))?.error ?? fallback;
