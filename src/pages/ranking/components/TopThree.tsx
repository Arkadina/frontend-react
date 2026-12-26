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
  { order: "order-2", avatar: "size-22 sm:size-26", block: "h-38 sm:h-44", score: "text-xl sm:text-3xl", delay: 0.2 },
  { order: "order-1", avatar: "size-16 sm:size-19", block: "h-31 sm:h-35", score: "text-lg sm:text-2xl", delay: 0.1 },
  { order: "order-3", avatar: "size-16 sm:size-19", block: "h-27 sm:h-29", score: "text-lg sm:text-2xl", delay: 0 },
];

/** Distância para o vizinho: o 1º olha para quem vem atrás; os outros, para quem está logo acima. */
function gapLabel(rows: RankingRow[], index: number) {
  const other = rows[index === 0 ? 1 : index - 1];
  if (!other) return null;
  const gap = Math.abs(rows[index].score - other.score);
  if (gap === 0) return "Empate em XP";
  return `${formatNumber(gap)} ${index === 0 ? "à frente" : "atrás"} do ${index === 0 ? 2 : index}º`;
}

function Place({ rows, index }: { rows: RankingRow[]; index: number }) {
  const reduceMotion = useReducedMotion();
  const row: RankingRow | undefined = rows[index];
  const { order, avatar, block, score, delay } = PLACES[index];
  const isFirst = index === 0;
  const medal = MEDALS[index + 1];
  const gap = row && gapLabel(rows, index);

  return (
    <motion.li
      className={cn("flex min-w-0 flex-1 flex-col items-center text-center", order)}
      initial={reduceMotion ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: "easeOut" }}
    >
      <div className="relative">
        {row ? (
          <Avatar className={avatar} style={{ boxShadow: `0 0 0 ${isFirst ? 4 : 3}px ${medal.color}` }}>
            <AvatarImage src={row.avatar_url ?? undefined} alt="" />
            <AvatarFallback className="bg-primary-soft text-xl font-semibold text-primary-soft-foreground">
              {(row.username || "ES").slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        ) : (
          <div className={cn("rounded-full border-2 border-dashed border-muted-foreground/40", avatar)} />
        )}
        <span
          aria-label={`${index + 1}º lugar`}
          className="absolute -bottom-2.5 left-1/2 flex size-6.5 -translate-x-1/2 items-center justify-center rounded-full text-xs font-bold text-slate-900 ring-2 ring-background"
          style={{ backgroundColor: medal.color }}
        >
          {index + 1}
        </span>
      </div>

      <div className="mt-5 mb-3 flex h-6 w-full min-w-0 items-center justify-center gap-2 px-1">
        <p className={cn("truncate font-semibold", isFirst ? "text-base" : "text-sm")}>
          {row ? row.username || "Estudante" : "Lugar aberto"}
        </p>
        {row && <LevelBadge simple level={levelFor(row.total_xp)} className="size-5.5" />}
        {row?.is_me && <span className="hidden shrink-0 text-xs font-medium text-primary sm:inline">Você</span>}
      </div>

      {row ? (
        <div
          className={cn(
            "relative w-full overflow-hidden rounded-t-2xl px-1.5 pt-5 shadow-[0_-8px_24px_-12px_rgb(15_40_120/0.3)] sm:px-3 sm:pt-6",
            isFirst ? "bg-linear-to-b from-primary to-blue-700 text-primary-foreground" : "bg-card",
            block,
          )}
        >
          {/* Cor da medalha: filete no topo e, nos blocos claros, um tom que some para baixo. */}
          <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: medal.color }} />
          {!isFirst && (
            <span
              aria-hidden
              className="absolute inset-0"
              style={{ background: `linear-gradient(${medal.color}33, transparent 75%)` }}
            />
          )}

          <div className="relative flex flex-col items-center gap-2.5 sm:gap-3">
            <p className="flex items-baseline gap-1 leading-none whitespace-nowrap">
              <span className={cn("font-bold tracking-tight tabular-nums", score)}>{formatNumber(row.score)}</span>
              <span className={cn("text-xs font-semibold", isFirst ? "text-white/80" : "text-muted-foreground")}>XP</span>
            </p>
            {gap && (
              <p
                className={cn(
                  "rounded-xl px-2 py-1 text-[11px] leading-snug font-medium text-balance sm:px-3 sm:text-xs",
                  isFirst ? "bg-white/15" : "bg-foreground/5 text-foreground/75",
                )}
              >
                {gap}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div
          className={cn(
            "w-full rounded-t-2xl border-2 border-b-0 border-dashed border-muted-foreground/25 bg-card/50",
            block,
          )}
        />
      )}
    </motion.li>
  );
}

/** Pódio dos três primeiros. Lugar sem dono aparece vazio. */
export default function TopThree({ rows }: { rows: RankingRow[] }) {
  return (
    <ol aria-label="Três primeiros" className="mx-auto flex max-w-2xl items-end justify-center gap-2">
      {PLACES.map((_, index) => (
        <Place key={rows[index]?.user_id ?? index} rows={rows} index={index} />
      ))}
    </ol>
  );
}
