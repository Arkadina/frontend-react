import { Layers } from "lucide-react";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { disciplineConfig, tags } from "@/constants/disciplines";

type SubjectChipsProps = {
  counts: Map<string, number>;
  total: number;
  value: string;
  onChange: (value: string) => void;
};

export default function SubjectChips({ counts, total, value, onChange }: SubjectChipsProps) {
  // Mantém a ordem definida em `tags` e mostra só as matérias que o usuário tem.
  const subjects = tags.filter((tag) => counts.has(tag.value));

  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-0.5 pb-0.5 [scrollbar-width:none]">
      <Chip isActive={value === "all"} onClick={() => onChange("all")} label="Todas" count={total} />

      {subjects.map((subject) => {
        const Icon = disciplineConfig[subject.value]?.icon ?? Layers;
        return (
          <Chip
            key={subject.value}
            isActive={value === subject.value}
            onClick={() => onChange(subject.value)}
            label={subject.label}
            count={counts.get(subject.value) ?? 0}
            icon={<Icon className="size-3.5" />}
          />
        );
      })}
    </div>
  );
}

function Chip({
  isActive,
  onClick,
  label,
  count,
  icon,
}: {
  isActive: boolean;
  onClick: () => void;
  label: string;
  count: number;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={onClick}
      className={cn(
        "flex h-8 shrink-0 items-center gap-2 rounded-full border px-3 text-sm font-medium transition-colors",
        isActive
          ? "border-primary/30 bg-primary-soft text-primary-soft-foreground"
          : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {icon}
      {label}
      <span className={cn("text-xs tabular-nums", !isActive && "text-muted-foreground")}>{count}</span>
    </button>
  );
}
