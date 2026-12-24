import { Flame, Puzzle, Trophy, Zap } from "lucide-react";

import type { ProfileMetric } from "@/components/shared/ProfileHero";
import { useUserActivity } from "@/hooks/user/useUserActivity";
import { useUserStore } from "@/providers/UserStoreProvider";
import { formatNumber, plural } from "@/utils/format";

/** Números da pessoa mostrados no início e no perfil. */
export function useProfileMetrics(): ProfileMetric[] {
  const points = useUserStore((state) => state.user?.points ?? 0);
  const { streak, bestStreak, totalQuestions } = useUserActivity();

  return [
    { label: "Questões resolvidas", value: formatNumber(totalQuestions), icon: Puzzle, iconClassName: "text-primary" },
    { label: "Sequência atual", value: plural(streak, "dia", "dias"), icon: Flame, iconClassName: "text-orange-500" },
    { label: "Melhor sequência", value: plural(Math.max(bestStreak, streak), "dia", "dias"), icon: Trophy, iconClassName: "text-warning" },
    { label: "XP total", value: formatNumber(points), icon: Zap, iconClassName: "text-violet-500" },
  ];
}
