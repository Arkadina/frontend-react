import { ChevronDown } from "lucide-react";

import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import type { Option } from "@/components/ui/multiselect";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type FilterDropdownProps = {
  placeholder: string;
  options: Option[];
  value: Option[] | null | undefined;
  onChange: (value: Option[] | null) => void;
  /** As opções ainda estão carregando. */
  loading?: boolean;
};

/** Estilo comum dos gatilhos da grade de filtros (dropdowns, busca de disciplina). */
export const DROPDOWN_TRIGGER_CLASS =
  "flex h-10 w-full items-center justify-between gap-2 rounded-md border border-border bg-card px-3.5 text-left text-sm text-foreground/85 outline-none transition-colors hover:border-foreground/20 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20";

/** Dropdown compacto de múltipla escolha: mostra só o nome do campo e quantos itens estão marcados. */
export default function FilterDropdown({ placeholder, options, value, onChange, loading }: FilterDropdownProps) {
  const selected = value ?? [];
  const isSelected = (option: Option) => selected.some((item) => item.value === option.value);

  function toggle(option: Option) {
    const next = isSelected(option) ? selected.filter((item) => item.value !== option.value) : [...selected, option];
    onChange(next.length ? next : null);
  }

  return (
    <Popover>
      <PopoverTrigger className={DROPDOWN_TRIGGER_CLASS}>
        <span className={cn("truncate", selected.length > 0 && "font-medium text-primary-soft-foreground")}>
          {placeholder}
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {selected.length > 0 && (
            <span className="rounded-full bg-primary px-1.5 text-[11px] font-semibold leading-[18px] tabular-nums text-primary-foreground">
              {selected.length}
            </span>
          )}
          <ChevronDown className="size-4 text-muted-foreground" />
        </span>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-64 p-0">
        <Command>
          {options.length > 8 && <CommandInput placeholder={`Buscar ${placeholder.toLowerCase()}`} />}
          <CommandList className="max-h-64">
            <CommandEmpty>
              {loading ? "Carregando opções..." : options.length ? "Nenhum resultado." : "Nenhuma opção disponível."}
            </CommandEmpty>
            {options.map((option) => (
              <CommandItem
                key={option.value}
                value={option.label}
                data-checked={isSelected(option)}
                onSelect={() => toggle(option)}
              >
                {option.label}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
