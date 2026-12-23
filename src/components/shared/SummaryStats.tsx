import type { LucideIcon } from "lucide-react";

export type SummaryStat = { label: string; value: string; icon: LucideIcon };

/** Faixa de números no topo das páginas. */
export default function SummaryStats({ label, stats }: { label: string; stats: SummaryStat[] }) {
  return (
    <section aria-label={label} className="overflow-hidden rounded-xl border border-border bg-card">
      <dl
        className={
          stats.length === 3 ? "-m-px grid grid-cols-1 sm:grid-cols-3" : "-m-px grid grid-cols-2 lg:grid-cols-4"
        }
      >
        {stats.map(({ label: name, value, icon: Icon }) => (
          <div
            key={name}
            className="flex flex-col-reverse justify-end gap-1 border-l border-t border-border p-4 sm:p-5"
          >
            <dd className="text-2xl font-semibold tabular-nums tracking-tight">{value}</dd>
            <dt className="flex items-center gap-2 text-sm text-muted-foreground">
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {name}
            </dt>
          </div>
        ))}
      </dl>
    </section>
  );
}
