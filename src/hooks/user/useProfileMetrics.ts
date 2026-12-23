import type { ProfileMetric } from "@/components/shared/ProfileHero";
import { useUserActivity } from "@/hooks/user/useUserActivity";
import { useUserStore } from "@/providers/UserStoreProvider";
import { formatNumber, plural } from "@/utils/format";

/** Números da pessoa mostrados no início e no perfil. */
export function useProfileMetrics(): ProfileMetric[] {
  const points = useUserStore((state) => state.user?.points ?? 0);
  const { streak, bestStreak, totalQuestions } = useUserActivity();

  return [
    { label: "Questões resolvidas", value: formatNumber(totalQuestions) },
    { label: "Sequência atual", value: plural(streak, "dia", "dias") },
    { label: "Melhor sequência", value: plural(Math.max(bestStreak, streak), "dia", "dias") },
    { label: "XP total", value: formatNumber(points) },
  ];
}
