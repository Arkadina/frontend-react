import { Crown } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

import LevelBadge from "@/components/shared/LevelBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { RankingRow } from "@/pages/ranking/RankingPage";
import { formatNumber } from "@/utils/format";
import { MEDALS } from "@/utils/medals";
import { levelFor } from "@/utils/xp";

/** 1º no meio e mais alto, 2º à esquerda, 3º à direita. Entram do 3º para o 1º. */
const PLACES = [
  { order: "order-2 z-10", avatar: "size-24 sm:size-32", block: "h-38 sm:h-50", number: "text-7xl sm:text-8xl", delay: 0.3 },
  { order: "order-1", avatar: "size-17 sm:size-22", block: "h-29 sm:h-38", number: "text-5xl sm:text-7xl", delay: 0.15 },
  { order: "order-3", avatar: "size-17 sm:size-22", block: "h-23 sm:h-30", number: "text-4xl sm:text-6xl", delay: 0 },
];

function Place({ row, index }: { row: RankingRow | undefined; index: number }) {
  const reduceMotion = useReducedMotion();
  const { order, avatar, block, number, delay } = PLACES[index];
  const position = row?.pos ?? index + 1;
  const medal = MEDALS[position];

  return (
    <li className={cn("flex min-w-0 flex-1 flex-col items-center text-center text-white", order)}>
      <motion.div
        className="flex w-full min-w-0 flex-col items-center px-1"
        initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.85 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: delay + 0.25, type: "spring", stiffness: 220, damping: 18 }}
      >
        {index === 0 && row && (
          <Crown
            className="mb-1.5 size-9 fill-current drop-shadow-lg sm:size-11"
            style={{ color: medal.color }}
            strokeWidth={1.5}
            aria-hidden
          />
        )}
        {row ? (
          <Avatar
            className={avatar}
            style={{
              boxShadow: `0 0 0 ${index === 0 ? 5 : 4}px ${medal.color}, 0 14px 32px -8px rgb(0 0 0 / 0.45)`,
            }}
          >
            <AvatarImage src={row.avatar_url ?? undefined} alt="" />
            <AvatarFallback className="bg-white text-2xl font-bold text-blue-700">
              {(row.username || "ES").slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        ) : (
          <div className={cn("rounded-full border-2 border-dashed border-white/40 bg-white/5", avatar)} />
        )}

        <p className={cn("mt-3 w-full truncate font-semibold", index === 0 ? "text-base sm:text-xl" : "text-sm sm:text-base")}>
          {row ? row.username || "Estudante" : "Lugar aberto"}
        </p>
        <div className="mt-1.5 mb-4 flex h-7 items-center justify-center gap-2 text-xs font-semibold tabular-nums sm:text-sm">
          {row && (
            <>
              <span className="rounded-full bg-white/15 px-2.5 py-1 whitespace-nowrap">{formatNumber(row.score)} XP</span>
              <LevelBadge level={levelFor(row.total_xp)} className="hidden size-7 sm:mx-1 sm:block" />
            </>
          )}
        </div>
      </motion.div>

      {/* Degrau: tampo em perspectiva e frente */}
      <motion.div
        className="w-full origin-bottom"
        initial={reduceMotion ? false : { scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ delay, duration: 0.5, ease: [0.2, 0.9, 0.3, 1] }}
      >
        <div className="h-3 bg-[#7da5ff] [clip-path:polygon(7%_0,93%_0,100%_100%,0_100%)] sm:h-4 dark:bg-[#5078d8]" />
        <div
          className={cn(
            "flex justify-center bg-linear-to-b from-[#4a80fb] to-[#1f5cf0] pt-2 sm:pt-3 dark:from-[#2f56b8] dark:to-[#182f70]",
            block,
          )}
        >
          <span className={cn("leading-none font-black text-white/90", number)} aria-label={`${position}º lugar`}>
            {position}
          </span>
        </div>
      </motion.div>
    </li>
  );
}

/** Pódio dos três primeiros. Lugar sem dono aparece vazio. */
export default function TopThree({ rows }: { rows: RankingRow[] }) {
  return (
    <ol aria-label="Três primeiros" className="relative mx-auto flex max-w-2xl items-end justify-center">
      {PLACES.map((_, index) => (
        <Place key={rows[index]?.user_id ?? index} row={rows[index]} index={index} />
      ))}
    </ol>
  );
}
