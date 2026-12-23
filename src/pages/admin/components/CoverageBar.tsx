import { cn } from "@/lib/utils";

/** Linked questions vs. the exam's declared total. */
export function CoverageBar({ linked, expected, className }: { linked: number; expected: number; className?: string }) {
  const ratio = expected > 0 ? Math.min(linked / expected, 1) : linked > 0 ? 1 : 0;
  const state = expected === 0 ? "unknown" : linked === expected ? "complete" : linked > expected ? "over" : "partial";

  return (
    <span className={cn("flex min-w-0 flex-1 items-center gap-2", className)}>
      <span className="h-1.5 min-w-12 flex-1 overflow-hidden rounded-full bg-muted">
        <span
          className={cn(
            "block h-full rounded-full transition-all",
            state === "complete" && "bg-success",
            state === "over" && "bg-warning",
            (state === "partial" || state === "unknown") && "bg-primary",
          )}
          style={{ width: `${ratio * 100}%` }}
        />
      </span>
      <span
        className={cn(
          "shrink-0 text-xs tabular-nums",
          state === "over" ? "font-semibold text-warning-strong" : "text-muted-foreground",
        )}
      >
        {linked}
        {expected > 0 ? `/${expected}` : ""} questões
      </span>
    </span>
  );
}
