import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";

export type PlanUsage = {
  listsCount: number;
  /** null = sem limite. */
  maxLists: number | null;
  examsThisMonth: number;
  /** null = sem limite. */
  monthlyExams: number | null;
  examsResetAt: string | null;
};

export const PLAN_USAGE_KEY = "plan-usage";

/** Listas criadas e simulados do mês contra os limites do plano (`user_plan_usage`). */
export function usePlanUsage(enabled = true) {
  const userId = useUserStore((state) => state.user?.id);
  const planType = useUserStore((state) => state.user?.plan_type);

  const query = useQuery({
    queryKey: [PLAN_USAGE_KEY, userId, planType],
    enabled: enabled && !!userId,
    // Sempre busca de novo ao abrir: listas podem ter sido apagadas em outra tela.
    staleTime: 0,
    queryFn: async (): Promise<PlanUsage> => {
      const { data, error } = await createClient().rpc("user_plan_usage").maybeSingle();
      if (error) throw error;
      return {
        listsCount: data?.lists_count ?? 0,
        maxLists: data?.max_lists ?? null,
        examsThisMonth: data?.exams_this_month ?? 0,
        monthlyExams: data?.monthly_exams ?? null,
        examsResetAt: data?.exams_reset_at ?? null,
      };
    },
  });

  const usage = query.data;
  return {
    ...query,
    usage,
    listLimitReached: usage?.maxLists != null && usage.listsCount >= usage.maxLists,
    examLimitReached: usage?.monthlyExams != null && usage.examsThisMonth >= usage.monthlyExams,
  };
}

export function useRefreshPlanUsage() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: [PLAN_USAGE_KEY] });
}

/** Os triggers do banco devolvem `list_limit` / `exam_limit` na mensagem do erro. */
export const isPlanLimitError = (error: { message?: string } | null | undefined, kind: "list" | "exam") =>
  !!error?.message?.includes(`${kind}_limit`);

const formatDay = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "long" }) : "o próximo mês";

export function showPlanLimitToast(kind: "list" | "exam", usage: PlanUsage | undefined, goToPlans: () => void) {
  const message =
    kind === "list"
      ? `Você chegou ao limite de ${usage?.maxLists != null ? `${usage.maxLists} ` : ""}listas do seu plano.`
      : `Você já fez ${usage?.monthlyExams != null ? `os ${usage.monthlyExams} ` : "todos os "}simulados do mês do seu plano.`;
  const description =
    kind === "list"
      ? "Apague uma lista ou faça upgrade para criar mais."
      : `O limite renova em ${formatDay(usage?.examsResetAt ?? null)}. Faça upgrade para fazer mais.`;

  toast.error(message, { description, action: { label: "Ver planos", onClick: goToPlans } });
}
