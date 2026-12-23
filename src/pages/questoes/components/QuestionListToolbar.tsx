import { useState, type ReactNode } from "react";
import { useTheme } from "next-themes";
import { Check, ChevronDown, Printer, Settings } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { QuestionOrder } from "@/utils/fetchQuestions";

import { ORDER_OPTIONS, PAGE_SIZES } from "@/pages/questoes/components/filters/filterParams";

export const FONT_SCALES = [0.875, 1, 1.125, 1.25, 1.375] as const;
export const DEFAULT_FONT_SCALE_INDEX = 1;

type QuestionListToolbarProps = {
  /** Lado esquerdo da barra: contagem de resultados. */
  children: ReactNode;
  fontScaleIndex: number;
  onFontScaleIndexChange: (index: number) => void;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  order: QuestionOrder;
  onOrderChange: (order: QuestionOrder) => void;
  filtersHidden: boolean;
  onFiltersHiddenChange: (hidden: boolean) => void;
  onReset: () => void;
};

const ICON_BUTTON =
  "grid size-9 place-items-center rounded-md text-foreground/75 transition-colors hover:bg-muted hover:text-foreground";

const SELECT_TRIGGER =
  "flex h-9 min-w-0 flex-1 items-center justify-between gap-2 whitespace-nowrap sm:flex-none rounded-md bg-muted px-3 text-sm text-foreground/85 transition-colors hover:bg-border/70";

/** Menu simples de escolha única, aberto num popover. */
function MenuSelect<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: ReactNode;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={SELECT_TRIGGER}>
        <span className="truncate">{label}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 gap-0 p-1">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => {
              onChange(option.value);
              setOpen(false);
            }}
            className={cn(
              "flex items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-muted",
              option.value === value && "font-medium text-primary-soft-foreground",
            )}
          >
            {option.label}
            {option.value === value && <Check className="size-4" />}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

export default function QuestionListToolbar({
  children,
  fontScaleIndex,
  onFontScaleIndexChange,
  pageSize,
  onPageSizeChange,
  order,
  onOrderChange,
  filtersHidden,
  onFiltersHiddenChange,
  onReset,
}: QuestionListToolbarProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const orderLabel = ORDER_OPTIONS.find((option) => option.value === order)?.label;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-3 rounded-xl border border-border bg-card px-4 py-2.5 sm:px-6 print:hidden">
      <div className="mr-auto flex flex-wrap items-center gap-x-3 gap-y-1">{children}</div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Imprimir"
          title="Imprimir"
          onClick={() => window.print()}
          className={cn(ICON_BUTTON, "hidden sm:grid")}
        >
          <Printer className="size-5" strokeWidth={1.5} />
        </button>

        <Popover>
          <PopoverTrigger aria-label="Configurações" title="Configurações" className={ICON_BUTTON}>
            <Settings className="size-5" strokeWidth={1.5} />
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64 gap-3 p-3">
            <p className="text-xs font-semibold text-muted-foreground">Exibição</p>
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
              Recolher filtros
              <input
                type="checkbox"
                checked={filtersHidden}
                onChange={(event) => onFiltersHiddenChange(event.target.checked)}
                className="size-4 accent-primary"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
              Tema escuro
              <input
                type="checkbox"
                checked={isDark}
                onChange={(event) => setTheme(event.target.checked ? "dark" : "light")}
                className="size-4 accent-primary"
              />
            </label>
            <button
              type="button"
              onClick={onReset}
              className="mt-1 rounded-md border border-border px-3 py-1.5 text-sm text-foreground/85 transition-colors hover:bg-muted/50"
            >
              Restaurar padrões
            </button>
          </PopoverContent>
        </Popover>
      </div>

      <div className="flex overflow-hidden rounded-md border border-border" role="group" aria-label="Tamanho do texto">
        <button
          type="button"
          aria-label="Aumentar texto"
          disabled={fontScaleIndex >= FONT_SCALES.length - 1}
          onClick={() => onFontScaleIndexChange(fontScaleIndex + 1)}
          className="h-9 px-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent"
        >
          A+
        </button>
        <button
          type="button"
          aria-label="Diminuir texto"
          disabled={fontScaleIndex <= 0}
          onClick={() => onFontScaleIndexChange(fontScaleIndex - 1)}
          className="h-9 border-l border-border px-3 text-sm text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent"
        >
          A-
        </button>
      </div>

      <div className="flex w-full gap-2 sm:w-auto">
        <MenuSelect
          label={`Por página: ${pageSize}`}
          value={pageSize}
          options={PAGE_SIZES.map((size) => ({ value: size, label: `${size} questões` }))}
          onChange={onPageSizeChange}
        />
        <MenuSelect label={orderLabel} value={order} options={ORDER_OPTIONS} onChange={onOrderChange} />
      </div>
    </div>
  );
}
