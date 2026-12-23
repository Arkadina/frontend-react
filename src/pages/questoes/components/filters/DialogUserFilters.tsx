import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, BookmarkX, Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { defaultFilter } from "@/pages/questoes/components/filters/filterOptions";
import { getFilterBadges } from "@/pages/questoes/components/filters/QuestionsFiltersBadge";
import { useUserStore } from "@/providers/UserStoreProvider";
import type { Filter } from "@/utils/fetchQuestions";
import { createClient } from "@/utils/supabase/client";

type SavedFilter = { id: number; created_at: string; filter: Filter };

/** O filtro é gravado com JSON.stringify; os antigos não têm todos os campos de hoje. */
function parseFilter(raw: unknown): Filter | null {
  try {
    const value = typeof raw === "string" ? JSON.parse(raw) : raw;
    return value && typeof value === "object" ? { ...defaultFilter, ...value } : null;
  } catch {
    return null;
  }
}

type DialogUserFiltersProps = {
  filter: Filter;
  onChangeFilter: (filter: Filter) => void;
  /** Visual dos botões "Salvar filtros" e "Filtros salvos". */
  actionClassName?: string;
};

/** Botões para guardar a combinação atual de filtros e reaplicar as já guardadas. */
export default function DialogUserFilters({ filter, onChangeFilter, actionClassName }: DialogUserFiltersProps) {
  const [supabase] = useState(createClient);
  const queryClient = useQueryClient();
  const userId = useUserStore((state) => state.user?.id);
  const [open, setOpen] = useState(false);
  const queryKey = ["user-filters", userId];

  const { data, isPending, isError, refetch } = useQuery({
    queryKey,
    enabled: open && Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("users_filters")
        .select("*")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data.flatMap((row): SavedFilter[] => {
        const parsed = parseFilter(row.filter);
        return parsed ? [{ id: row.id, created_at: row.created_at, filter: parsed }] : [];
      });
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("users_filters")
        .insert({ user_id: userId!, filter: JSON.stringify(filter) });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Filtros salvos.");
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => toast.error("Não foi possível salvar os filtros."),
  });

  const remove = useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.from("users_filters").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Filtro excluído.");
      return queryClient.invalidateQueries({ queryKey });
    },
    onError: () => toast.error("Não foi possível excluir o filtro."),
  });

  function handleSave() {
    if (!userId) return;
    if (!getFilterBadges(filter, onChangeFilter).length && !filter.search) {
      toast.error("Escolha ao menos um filtro para salvar.");
      return;
    }
    save.mutate();
  }

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <button type="button" onClick={handleSave} disabled={save.isPending} className={actionClassName}>
        {save.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
        Salvar filtros
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger className={actionClassName}>
          <Bookmark className="size-4" />
          Filtros salvos
        </DialogTrigger>

        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Filtros salvos</DialogTitle>
            <DialogDescription>Reaplique uma combinação de filtros que você já montou.</DialogDescription>
          </DialogHeader>

          {isPending ? (
            <div className="space-y-2">
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
            </div>
          ) : isError ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Não foi possível carregar seus filtros.{" "}
              <button
                type="button"
                onClick={() => refetch()}
                className="font-medium text-primary-soft-foreground hover:underline"
              >
                Tentar de novo
              </button>
            </div>
          ) : data.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-center">
              <BookmarkX className="size-7 text-muted-foreground" strokeWidth={1.5} />
              <p className="mt-3 text-sm font-semibold">Nenhum filtro salvo</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Marque os filtros que você mais usa e clique em "Salvar filtros".
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {data.map((saved) => {
                const badges = getFilterBadges(saved.filter, onChangeFilter);
                const deleting = remove.isPending && remove.variables === saved.id;
                return (
                  <li
                    key={saved.id}
                    className={cn("flex flex-col gap-3 p-4 sm:flex-row sm:items-center", deleting && "opacity-50")}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted-foreground">
                        Salvo em{" "}
                        {new Date(saved.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                      </p>
                      <ul className="mt-2 flex flex-wrap gap-1.5">
                        {saved.filter.search && (
                          <li className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                            "{saved.filter.search}"
                          </li>
                        )}
                        {badges.map((badge) => (
                          <li key={badge.id} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                            {badge.label}
                          </li>
                        ))}
                        {!badges.length && !saved.filter.search && (
                          <li className="text-sm text-muted-foreground">Sem filtros</li>
                        )}
                      </ul>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button
                        variant="soft"
                        size="sm"
                        onClick={() => {
                          onChangeFilter(saved.filter);
                          setOpen(false);
                        }}
                      >
                        Aplicar
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Excluir filtro"
                        disabled={remove.isPending}
                        onClick={() => remove.mutate(saved.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
