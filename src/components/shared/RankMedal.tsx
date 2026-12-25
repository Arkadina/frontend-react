import { useQuery } from "@tanstack/react-query";

import { cn } from "@/lib/utils";
import { useUserStore } from "@/providers/UserStoreProvider";
import { MEDALS } from "@/utils/medals";
import { createClient } from "@/utils/supabase/client";

/** Medalha redonda com a posição. O tamanho vem do className. */
export function MedalIcon({ position, label, className }: { position: number; label?: string; className?: string }) {
  const medal = MEDALS[position];
  if (!medal) return null;

  return (
    <svg viewBox="0 0 40 48" role="img" aria-label={label ?? medal.name} className={cn("size-5 shrink-0", className)}>
      {label && <title>{label}</title>}
      {/* Fita */}
      <path d="M8 0H18L23 16H14Z" fill="#2f68e8" />
      <path d="M32 0H22L17 16H26Z" fill="#1d48b0" />
      <circle cx={20} cy={30} r={17} fill={medal.shade} />
      <circle cx={20} cy={29} r={14} fill={medal.color} />
      <text x={20} y={30} textAnchor="middle" dominantBaseline="central" fontSize={18} fontWeight={800} fill="#fff" stroke={medal.shade} strokeWidth={3} paintOrder="stroke">
        {position}
      </text>
    </svg>
  );
}

/** Medalha ao lado do nome de quem está entre os três primeiros da semana em XP. Para os demais, nada. */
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

  return <MedalIcon position={position} label={`${position}º lugar da semana em XP`} className={className} />;
}
