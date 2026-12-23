import type { ReactNode } from "react";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type SectionTab<T extends string> = {
  value: T;
  label: string;
  /** Contagem ou selo ao lado do nome. */
  badge?: ReactNode;
};

type SectionTabsProps<T extends string> = {
  ariaLabel: string;
  tabs: SectionTab<T>[];
  value: T;
  onValueChange: (value: T) => void;
};

/** Abas sublinhadas que trocam a seção de uma página. */
export default function SectionTabs<T extends string>({ ariaLabel, tabs, value, onValueChange }: SectionTabsProps<T>) {
  return (
    <Tabs value={value} onValueChange={(next) => onValueChange(next as T)}>
      <div className="overflow-x-auto border-b border-border [scrollbar-width:none]">
        <TabsList
          variant="line"
          aria-label={ariaLabel}
          className="h-11 w-max justify-start gap-6 rounded-none p-0 group-data-horizontal/tabs:h-11"
        >
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="h-11 flex-none gap-2 rounded-none border-0 px-0 text-sm font-medium text-muted-foreground after:bg-primary group-data-horizontal/tabs:after:bottom-0 data-active:text-primary-soft-foreground dark:data-active:text-primary-soft-foreground"
            >
              {tab.label}
              {tab.badge != null && (
                <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
                  {tab.badge}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
    </Tabs>
  );
}
