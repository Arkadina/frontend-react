import { useQuery } from "@tanstack/react-query";
import { Trophy } from "lucide-react";

import { cn } from "@/lib/utils";
import { useUserStore } from "@/providers/UserStoreProvider";
import { MEDALS } from "@/utils/medals";
import { createClient } from "@/utils/supabase/client";

/** Troféu de ouro, prata ou bronze ao lado do nome de quem está entre os três primeiros da semana em XP. Para os demais, nada. */
export default function RankMedal({ userId, className }: { userId: string | null | undefined; className?: string }) {
  const currentUserId = useUserStore((state) => state.user?.id);

  const { data: positions } = useQuery({
    queryKey: ["ranking-top", currentUserId],
    enabled: !!currentUserId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await createClient().rpc("ranking", { p_period: "week", p_limit: 3 });
      if (error) throw error;
      return new Map(data.map((row) => [row.user_id, row.pos]));
    },
  });

  const position = userId ? positions?.get(userId) : undefined;
  if (!position || position > 3) return null;

  const label = `${position}º lugar da semana em XP`;
  const { color } = MEDALS[position];

  // Mesmo traço do selo de verificado, que aparece ao lado.
  return (
    <span role="img" aria-label={label} title={label} className={cn("inline-flex size-5 shrink-0", className)}>
      <Trophy className="size-full" style={{ color, fill: `${color}26` }} aria-hidden />
    </span>
  );
}
