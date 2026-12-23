import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.types";

let client: SupabaseClient<Database> | undefined;

/** Cliente único do app: guarda a sessão no navegador e renova o token sozinho. */
export const createClient = () => {
  client ??= createSupabaseClient<Database>(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, {
    auth: { flowType: "pkce" },
  });
  return client;
};
