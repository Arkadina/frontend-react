import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

type FilterSelectProps = {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  defaultValue: string;
  defaultLabel: string;
  children: ReactNode;
  className?: string;
};

export default function FilterSelect({
  ariaLabel,
  value,
  onChange,
  defaultValue,
  defaultLabel,
  children,
  className,
}: FilterSelectProps) {
  return (
    <label className="relative min-w-0">
      <span className="sr-only">{ariaLabel}</span>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "h-10 w-full appearance-none rounded-md border border-input bg-background pl-3 pr-9 text-sm text-foreground outline-none transition-colors hover:bg-muted/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 dark:bg-background",
          className,
        )}
      >
        <option value={defaultValue}>{defaultLabel}</option>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
    </label>
  );
}
