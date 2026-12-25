import { useCallback } from "react";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { Zap } from "lucide-react";
import { toast } from "sonner";

import LevelBadge from "@/components/shared/LevelBadge";
import { useUserStore } from "@/providers/UserStoreProvider";
import { useLevelUp } from "@/stores/levelUp";
import { formatNumber } from "@/utils/format";
import { tierFor } from "@/utils/levels";
import { createClient } from "@/utils/supabase/client";
import { levelFor, xpGainLabel, type XpGain } from "@/utils/xp";

export const XP_KEY = "xp";

type XpSummary = {
  total: number;
  weekXp: number;
  /** Dias seguidos com bônus diário, contando hoje. */
  dailyStreak: number;
  lastEventId: number;
};

const sumGains = (gained: XpGain[]) => gained.reduce((sum, gain) => sum + gain.amount, 0);

/** Aviso com a soma dos ganhos. */
function announceGains(gained: XpGain[]) {
  const amount = sumGains(gained);
  if (amount === 0) return;

  const counts = new Map<string, number>();
  for (const gain of gained) {
    const label = xpGainLabel(gain);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const description = [...counts].map(([label, count]) => (count > 1 ? `${count}x ${label}` : label)).join(" · ");

  // Mesmo id: responder várias questões seguidas troca o aviso em vez de empilhar.
  toast(`+${formatNumber(amount)} XP`, {
    id: "xp-gain",
    description,
    icon: <Zap className="size-4 fill-current text-violet-500" />,
    duration: 3000,
  });
}

/** Subir de nível dá um aviso; trocar de insígnia, a comemoração em tela cheia. */
function announceLevel(gained: XpGain[], total: number) {
  const before = levelFor(total - sumGains(gained));
  const after = levelFor(total);
  if (tierFor(after) !== tierFor(before)) {
    useLevelUp.getState().celebrate(before, after);
  } else if (after > before) {
    toast(`Você chegou ao nível ${after}!`, {
      id: "xp-level",
      icon: <LevelBadge level={after} className="size-5" />,
      duration: 5000,
    });
  }
}

const summaryKey = (userId: string | undefined) => [XP_KEY, "summary", userId];

/** Busca o resumo e o que foi ganho desde a última consulta. A mesma chamada concede o bônus do dia. */
async function loadSummary(queryClient: QueryClient, userId: string | undefined) {
  const previous = queryClient.getQueryData<XpSummary | null>(summaryKey(userId));
  const { data, error } = await createClient()
    .rpc("user_xp_summary", previous ? { p_after: previous.lastEventId } : {})
    .maybeSingle();
  if (error) {
    console.error("Erro ao carregar o XP:", error);
    throw error;
  }
  if (!data) return null;

  const gained = data.gained as XpGain[];
  announceLevel(gained, data.total);
  const summary: XpSummary = {
    total: data.total,
    weekXp: data.week_xp,
    dailyStreak: data.daily_streak,
    lastEventId: data.last_event_id,
  };
  return { summary, gained };
}

/** XP da pessoa (`user_xp_summary`). O que foi ganho desde a última consulta vira aviso na tela. */
export function useXp() {
  const queryClient = useQueryClient();
  const userId = useUserStore((state) => state.user?.id);

  const { data } = useQuery({
    queryKey: summaryKey(userId),
    enabled: !!userId,
    // O último evento conhecido fica aqui; perdê-lo faria um ganho passar sem aviso.
    gcTime: Infinity,
    queryFn: async (): Promise<XpSummary | null> => {
      const result = await loadSummary(queryClient, userId);
      if (!result) return null;
      announceGains(result.gained);
      return result.summary;
    },
  });

  return data ?? null;
}

/** Chame depois de uma ação que dá XP: atualiza os números e mostra o que foi ganho. */
export function useRefreshXp() {
  const queryClient = useQueryClient();
  return useCallback(() => queryClient.invalidateQueries({ queryKey: [XP_KEY] }), [queryClient]);
}

/**
 * Como useRefreshXp, mas sem o aviso: devolve os ganhos para a própria tela mostrar (ver XpGained).
 * Se a consulta falhar, devolve vazio: o XP já está salvo e aparece na próxima atualização.
 */
export function useCollectXp() {
  const queryClient = useQueryClient();
  const userId = useUserStore((state) => state.user?.id);

  return useCallback(async (): Promise<XpGain[]> => {
    try {
      const result = await loadSummary(queryClient, userId);
      if (!result) return [];
      queryClient.setQueryData(summaryKey(userId), result.summary);
      // Histórico.
      queryClient.invalidateQueries({ queryKey: [XP_KEY], predicate: ({ queryKey }) => queryKey[1] !== "summary" });
      return result.gained;
    } catch {
      return [];
    }
  }, [queryClient, userId]);
}
