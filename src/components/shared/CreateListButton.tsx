import { usePlansDialog } from "@/stores/plansDialog";
import { useState, type ReactElement } from "react";

import { createClient } from "@/utils/supabase/client";
import { useUserStore } from "@/providers/UserStoreProvider";
import { useListsStore } from "@/providers/ListStoreProvider";
import type { UserList } from "@/types";

import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Loader2, Plus } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { TagSelector } from "@/components/shared/TagSelector";
import { toast } from "sonner";

import { isPlanLimitError, showPlanLimitToast, usePlanUsage, useRefreshPlanUsage } from "@/hooks/user/usePlanUsage";

type Tag = {
  value: string;
  label: string;
};

export default function CreateListButton({
  variant = "icon",
  children,
}: {
  variant?: "icon" | "button";
  children?: ReactElement;
}) {
  const supabase = createClient();
  const user = useUserStore((state) => state.user);
  const addUserList = useListsStore((state) => state.addUserList);

  const [listName, setListName] = useState("");
  const [listTag, setListTag] = useState<Tag | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { usage, listLimitReached } = usePlanUsage(isDialogOpen);
  const refreshUsage = useRefreshPlanUsage();
  const goToPlans = () => {
    setIsDialogOpen(false);
    usePlansDialog.getState().openPlans("plans");
  };

  async function handleCreateList() {
    if (!user || !listName.trim() || !listTag) return;
    if (listLimitReached) {
      showPlanLimitToast("list", usage, goToPlans);
      return;
    }
    setIsLoading(true);
    const { data, error } = await supabase
      .from("lists")
      .insert({
        user_id: user.id,
        name: listName.trim(),
        tag: listTag.value,
        status: 0,
      })
      .select();

    if (error) {
      setIsLoading(false);
      if (isPlanLimitError(error, "list")) {
        refreshUsage();
        showPlanLimitToast("list", usage, goToPlans);
      } else {
        toast.error("Erro ao criar lista. Tente novamente.");
      }
      return;
    }

    refreshUsage();
    if (data?.[0]) {
      addUserList({ ...(data[0] as UserList), lists_answers: [] });
      setListName("");
      setListTag(null);
      setIsDialogOpen(false);
      setIsLoading(false);
    }
  }

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger
        render={
          children ??
          (variant === "icon" ? (
            <Button variant="outline" size="icon-sm" aria-label="Nova lista" title="Nova lista">
              <Plus />
            </Button>
          ) : (
            <Button>
              <Plus />
              Nova lista
            </Button>
          ))
        }
      />

      <DialogContent className="sm:max-w-sm [--dialog-p:--spacing(6)]">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-background/80 backdrop-blur-sm">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        )}

        <DialogHeader className="space-y-1">
          <DialogTitle className="text-base">Criar lista</DialogTitle>
          <DialogDescription className="text-sm">Organize suas questões da melhor forma.</DialogDescription>
        </DialogHeader>

        {usage?.maxLists != null && (
          <div
            className={
              listLimitReached
                ? "mt-3 rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 text-xs"
                : "mt-3 rounded-lg bg-muted/60 px-3 py-2 text-xs"
            }
          >
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Listas do seu plano</span>
              <span className="font-semibold tabular-nums">
                {usage.listsCount}/{usage.maxLists}
              </span>
            </div>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
              <div
                className={listLimitReached ? "h-full rounded-full bg-warning" : "h-full rounded-full bg-primary"}
                style={{ width: `${Math.min(100, (usage.listsCount / Math.max(1, usage.maxLists)) * 100)}%` }}
              />
            </div>
            {listLimitReached && (
              <p className="mt-2 text-warning-strong">
                Você chegou ao limite.{" "}
                <button type="button" onClick={goToPlans} className="font-semibold underline">
                  Faça upgrade
                </button>{" "}
                ou apague uma lista para criar outra.
              </p>
            )}
          </div>
        )}

        <div className="mt-4 space-y-5">
          {/* Nome */}
          <div className="space-y-2">
            <Label htmlFor="listname" className="text-sm">
              Nome da lista
            </Label>
            <Input
              id="listname"
              className="h-10 rounded-lg"
              value={listName}
              onChange={(e) => setListName(e.target.value)}
              disabled={isLoading}
            />
          </div>

          {/* Etiqueta */}
          <div className="space-y-2">
            <Label className="text-sm">Etiqueta</Label>

            <div className="flex flex-wrap gap-1.5">
              <TagSelector value={listTag} onChange={setListTag} />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 flex justify-end gap-2">
          <Button onClick={handleCreateList} disabled={isLoading || !listName || listLimitReached} className="h-9 px-4">
            Criar lista
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
