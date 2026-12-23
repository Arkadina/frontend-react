import React from "react";

import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { OUTCOME_META, type QuestionOutcome } from "@/pages/simulados/components/result/stats";

export type Segment = { outcome: QuestionOutcome; value: number };

const ORDER: QuestionOutcome[] = ["correct", "wrong", "blank", "pending"];

/**
 * One whole split into result parts. Thin variant (8px, no text) for rows,
 * tall variant (28px, share printed inside when it fits) for the headline.
 */
export function SegmentedBar({
  segments,
  variant = "thin",
  className,
  ariaLabel,
}: {
  segments: Segment[];
  variant?: "thin" | "tall";
  /** Optional reference tick, 0–100 (e.g. overall accuracy). */
  className?: string;
  ariaLabel?: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const parts = ORDER.map((o) => segments.find((s) => s.outcome === o)).filter((s): s is Segment => !!s && s.value > 0);

  return (
    <div className={cn("relative w-full", className)} role="img" aria-label={ariaLabel}>
      <div
        className={cn(
          "flex w-full overflow-hidden",
          variant === "thin" ? "h-2 rounded-lg" : "h-7 rounded-lg",
          total === 0 && "bg-muted",
        )}
      >
        {parts.map((s) => {
          const share = (s.value / total) * 100;
          const isDarkText = s.outcome === "blank" || s.outcome === "pending";
          return (
            <div
              key={s.outcome}
              className={cn(
                OUTCOME_META[s.outcome].bar,
                "flex h-full min-w-[3px] items-center transition-[width] duration-500",
                variant === "tall" && "px-2",
              )}
              style={{ width: `${share}%` }}
            >
              {variant === "tall" && share >= 12 && (
                <span
                  className={cn("text-xs font-semibold tabular-nums", isDarkText ? "text-foreground" : "text-white")}
                >
                  {Math.round(share)}%
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function OutcomeLegend({
  outcomes = ["correct", "wrong", "blank"],
  showMarker = false,
  className,
}: {
  outcomes?: QuestionOutcome[];
  showMarker?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground", className)}>
      {outcomes.map((o) => (
        <span key={o} className="inline-flex items-center gap-1.5">
          <span className={cn("h-2.5 w-2.5 rounded-sm", OUTCOME_META[o].dot)} />
          {OUTCOME_META[o].label}
        </span>
      ))}
      {showMarker && (
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-[2px] rounded-full bg-foreground/70" />
          Seu aproveitamento geral
        </span>
      )}
    </div>
  );
}

export function ScoreRing({ value, size = 148, stroke = 12 }: { value: number; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (clamped / 100) * c}
          className="stroke-primary transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold tabular-nums tracking-tight text-foreground">
          {Math.round(clamped)}%
        </span>
        <span className="mt-1 text-xs text-muted-foreground">de acerto</span>
      </div>
    </div>
  );
}

/** Hover/focus tooltip body with the full numbers behind a bar. */
export function StatsTooltip({
  children,
  title,
  subtitle,
  rows,
  footer,
}: {
  children: React.ReactElement;
  title: string;
  subtitle?: string | null;
  rows: { label: string; value: string; outcome?: QuestionOutcome }[];
  footer?: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger delay={80} render={children} />
      <TooltipContent side="top" className="w-60 p-0">
        <div className="border-b border-border px-3 py-2">
          <p className="truncate text-sm font-semibold text-foreground">{title}</p>
          {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        <dl className="space-y-1 px-3 py-2">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-3 text-xs">
              <dt className="flex items-center gap-1.5 text-muted-foreground">
                {r.outcome && <span className={cn("h-2 w-2 rounded-sm", OUTCOME_META[r.outcome].dot)} />}
                {r.label}
              </dt>
              <dd className="font-medium tabular-nums text-foreground">{r.value}</dd>
            </div>
          ))}
        </dl>
        {footer && <div className="border-t border-border px-3 py-2 text-xs text-muted-foreground">{footer}</div>}
      </TooltipContent>
    </Tooltip>
  );
}
