import { useQuery } from "@tanstack/react-query";

import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";

/** A date in the user's timezone, as YYYY-MM-DD. */
export function localDateKey(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().split("T")[0];
}

export type UserActivity = {
  streak: number;
  bestStreak: number;
  /** Active days (YYYY-MM-DD) among the last 7, today included. */
  recentDays: string[];
  totalQuestions: number;
};

const EMPTY: UserActivity = { streak: 0, bestStreak: 0, recentDays: [], totalQuestions: 0 };

/**
 * Registers today's activity and reads the streak, best streak, last 7 days and total answered
 * questions. One RPC (`user_activity_summary`) does all of it; react-query shares the result
 * between the header and the dashboard.
 */
export function useUserActivity(): UserActivity {
  const userId = useUserStore((state) => state.user?.id);

  const { data } = useQuery({
    queryKey: ["user-activity", userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<UserActivity> => {
      const { data, error } = await createClient()
        .rpc("user_activity_summary", { p_today: localDateKey() })
        .maybeSingle();
      if (error) {
        console.error("Erro ao carregar atividade do usuário:", error);
        throw error;
      }
      return {
        streak: data?.streak ?? 0,
        bestStreak: data?.best_streak ?? 0,
        recentDays: data?.recent_days ?? [],
        totalQuestions: Number(data?.total_questions ?? 0),
      };
    },
  });

  return data ?? EMPTY;
}
