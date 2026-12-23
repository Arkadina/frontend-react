import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";

export type QuestionProgress = {
  dailyGoal: number | null;
  weeklyGoal: number | null;
  todayCount: number;
  weekCount: number;
  /** null = sem limite (plano pago). */
  dailyLimit: number | null;
  /** Questões do dia que contam para o limite (avulsas + listas). */
  limitUsed: number;
  resetsAt: string | null;
};

export const QUESTION_PROGRESS_KEY = "question-progress";

/** Metas, progresso do dia/semana e limite diário do plano (`user_question_progress`). */
export function useQuestionProgress() {
  const userId = useUserStore((state) => state.user?.id);
  const planType = useUserStore((state) => state.user?.plan_type);

  const query = useQuery({
    queryKey: [QUESTION_PROGRESS_KEY, userId, planType],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<QuestionProgress> => {
      const { data, error } = await createClient().rpc("user_question_progress").maybeSingle();
      if (error) throw error;
      return {
        dailyGoal: data?.daily_goal ?? null,
        weeklyGoal: data?.weekly_goal ?? null,
        todayCount: data?.today_count ?? 0,
        weekCount: data?.week_count ?? 0,
        dailyLimit: data?.daily_limit ?? null,
        limitUsed: data?.limit_used ?? 0,
        resetsAt: data?.resets_at ?? null,
      };
    },
  });

  const limitReached = query.data?.dailyLimit != null && query.data.limitUsed >= query.data.dailyLimit;

  return { ...query, progress: query.data, limitReached };
}

/** Atualiza o progresso depois de uma resposta ou de mudar as metas. */
export function useRefreshQuestionProgress() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: [QUESTION_PROGRESS_KEY] });
}

/** O trigger do banco devolve esta mensagem quando o limite diário estoura. */
export const isDailyLimitError = (error: { message?: string } | null | undefined) =>
  !!error?.message?.includes("daily_question_limit");
