import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";

import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { InstitutionList } from "@/constants/institutions";
import { normalizeInstitution, useInstitutionOptions } from "@/pages/admin/lib/useInstitutionOptions";

/**
 * Escolhe a instituição ou cria uma nova digitando o nome.
 * A nova é só texto: passa a existir quando a série, prova ou questão for salva com ela.
 */
export function InstitutionSelect({ value, onChange }: { value: string | null; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const options = useInstitutionOptions();

  const all = value && !options.includes(value) ? [value, ...options] : options;
  const name = search.trim().replace(/\s+/g, " ");
  const term = normalizeInstitution(search);
  const matches = all.filter((item) => normalizeInstitution(item).includes(term));
  // Já existe com outra grafia (ex.: "fuvest")? Mostra a existente em vez de duplicar.
  const canCreate = term !== "" && !all.some((item) => normalizeInstitution(item) === term);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) setSearch("");
  }

  function select(institution: string) {
    onChange(institution);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        aria-label={value ? `Instituição: ${value}` : "Selecionar instituição"}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent pr-2 pl-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 dark:hover:bg-input/50"
      >
        {value ? (
          <InstitutionLabel name={value} />
        ) : (
          <span className="truncate text-muted-foreground">Selecione ou crie</span>
        )}
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>

      <PopoverContent align="start" className="w-(--anchor-width) min-w-64 p-0">
        <Command shouldFilter={false}>
          <CommandInput
            value={search}
            onValueChange={setSearch}
            maxLength={80}
            placeholder="Buscar ou criar…"
            aria-label="Buscar ou criar instituição"
          />
          <CommandList>
            <CommandGroup>
              {matches.map((item) => (
                <CommandItem key={item} value={item} data-checked={item === value} onSelect={() => select(item)}>
                  <InstitutionLabel name={item} />
                </CommandItem>
              ))}
              {canCreate && (
                <CommandItem value={`criar:${name}`} onSelect={() => select(name)}>
                  <Plus className="text-primary" />
                  <span className="min-w-0 truncate">
                    Criar <strong className="font-semibold">{name}</strong>
                  </span>
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function InstitutionLabel({ name }: { name: string }) {
  const item = InstitutionList[name];

  return (
    <span className="flex min-w-0 items-center gap-2">
      {item?.logo && <img src={item.logo} alt="" className="size-4 shrink-0 object-contain" />}
      <span className="truncate">{item?.label ?? name}</span>
    </span>
  );
}
