import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { createClient } from "@/utils/supabase/client";
import type { User } from "@/types";

import { useUserStore } from "@/providers/UserStoreProvider";
import { useListsStore } from "@/providers/ListStoreProvider";

/**
 * Keeps the user and lists stores in sync with the Supabase session.
 * Renders nothing. Also creates the profile row on the first access.
 */
export function SessionSync() {
  const setUser = useUserStore((state) => state.setUser);
  const clearUser = useUserStore((state) => state.clearUser);
  const setUserLists = useListsStore((state) => state.setUserLists);
  const clearUserLists = useListsStore((state) => state.clearUserLists);
  const loadedUserId = useRef<string | null>(null);

  useEffect(() => {
    const supabase = createClient();

    async function loadUserData(uid: string, profileCreated = false) {
      const [{ data: userData, error: userError }, { data: userLists }] = await Promise.all([
        supabase.from("users").select("*, ...users_private(*)").eq("id", uid).maybeSingle<User>(),
        // Only the columns the list summaries use (counts of answered / correct).
        supabase.from("lists").select("*, lists_answers(question_id, is_answered, is_correct)").eq("user_id", uid),
      ]);

      if (userError) {
        console.error("Erro ao carregar o perfil:", userError);
        loadedUserId.current = null;
        toast.error("Não foi possível carregar seu perfil. Recarregue a página.");
        return;
      }

      // Primeiro acesso (cadastro ou Google): a linha em "users" ainda não existe. A função cria uma vez só.
      if (!userData && !profileCreated) {
        const { error } = await supabase.functions.invoke("create-user");
        if (error) {
          console.error("Erro ao criar o perfil:", error);
          loadedUserId.current = null;
          toast.error("Não foi possível carregar seu perfil. Recarregue a página.");
          return;
        }
        await loadUserData(uid, true);
        return;
      }

      if (userData) {
        setUser(userData);
        if (userLists) setUserLists(userLists as any);
      }
    }

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session?.user) {
        loadedUserId.current = null;
        clearUser();
        clearUserLists();
        return;
      }

      // TOKEN_REFRESHED fires about every hour: don't reload everything for it.
      const isNewSession = event === "INITIAL_SESSION" || event === "SIGNED_IN" || event === "USER_UPDATED";
      if (!isNewSession) return;
      if (event !== "USER_UPDATED" && loadedUserId.current === session.user.id) return;

      loadedUserId.current = session.user.id;
      loadUserData(session.user.id);
    });

    return () => data.subscription.unsubscribe();
  }, [setUser, clearUser, setUserLists, clearUserLists]);

  return null;
}
