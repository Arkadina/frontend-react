import { Zap } from "lucide-react";

import { formatNumber } from "@/utils/format";
import { xpGainLabel, type XpGain } from "@/utils/xp";

/** "+25 XP" ao lado do resultado da questão. Bônus que vieram junto (lista, meta) aparecem pelo nome. */
export default function XpGained({ gained }: { gained: XpGain[] }) {
  const amount = gained.reduce((sum, gain) => sum + gain.amount, 0);
  if (amount === 0) return null;

  const bonuses = gained.filter((gain) => gain.kind !== "question" && gain.kind !== "question_fixed");

  return (
    <span
      role="status"
      className="inline-flex animate-in items-center gap-1 text-sm font-semibold tabular-nums text-violet-600 duration-300 fade-in slide-in-from-left-2 dark:text-violet-400"
    >
      <Zap className="size-4 shrink-0 fill-current" aria-hidden />+{formatNumber(amount)} XP
      {bonuses.length > 0 && (
        <span className="font-normal text-muted-foreground"> · {bonuses.map(xpGainLabel).join(" · ")}</span>
      )}
    </span>
  );
}
