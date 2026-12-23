import { useEffect, useState } from "react";

import { useUserStore } from "@/providers/UserStoreProvider";
import { useListsStore } from "@/providers/ListStoreProvider";

import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { Bookmark } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import type { UserListWithQuestionsAnswered } from "@/types";
import { cn } from "@/lib/utils";
import { disciplineConfig } from "@/constants/disciplines";
import { toast } from "sonner";

type DialogAddQuestionToListProps = {
  questionId: number;
};

export default function DialogAddQuestionToList({ questionId }: DialogAddQuestionToListProps) {
  const user = useUserStore((state) => state.user);
  const userLists = useListsStore((state) => state.lists);

  const [lists, setLists] = useState<UserListWithQuestionsAnswered[]>([]);
  const [listsChecked, setListsChecked] = useState<string[]>([]);
  const [alreadyAddedLists, setAlreadyAddedLists] = useState<string[]>([]);
  const [open, setOpen] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    if (userLists) {
      setLists([...userLists].reverse());
    }
  }, [userLists]);

  useEffect(() => {
    async function fetchAlreadyAddedLists() {
      if (!user || !questionId) return;

      const { data } = await supabase
        .from("lists_answers")
        .select("list_id")
        .eq("question_id", questionId)
        .eq("user_id", user.id);

      if (data) {
        setAlreadyAddedLists(data.flatMap((item) => (item.list_id ? [item.list_id] : [])));
      }
    }

    fetchAlreadyAddedLists();
  }, [user, questionId]);

  const handleAddToLists = async () => {
    if (!user || listsChecked.length === 0) return;

    const payload = listsChecked.map((listId) => ({
      user_id: user.id,
      question_id: questionId,
      list_id: listId,
      is_correct: null,
      answer: null,
    }));

    const { error } = await supabase.from("lists_answers").insert(payload);

    if (error) {
      toast.error("Não foi possível adicionar a questão.", {
        description: "Tente novamente.",
      });
      return;
    }

    setAlreadyAddedLists((prev) => [...listsChecked, ...prev]);
    setListsChecked([]);
    setOpen(false);

    toast.success("Questão adicionada às listas!");
  };

  const toggleListChecked = (listId: string, checked: boolean) => {
    setListsChecked((prev) => (checked ? [...prev, listId] : prev.filter((id) => id !== listId)));
  };

  if (!user) {
    return (
      <Button variant="ghost" size="icon-sm" aria-label="Adicionar à lista" disabled>
        <Bookmark />
      </Button>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label="Adicionar à lista" title="Adicionar à lista" />}
      >
        <Bookmark />
      </DialogTrigger>

      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-lg [--dialog-p:--spacing(4)] sm:[--dialog-p:--spacing(6)]">
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg">Adicionar questão às listas</DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Selecione uma ou mais listas para salvar esta questão.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[45vh] space-y-1.5 overflow-y-auto pr-1 sm:max-h-[350px]">
          {lists.length > 0 ? (
            lists.map((list) => {
              const isAlreadyAdded = alreadyAddedLists.includes(list.id);
              const isChecked = listsChecked.includes(list.id) || isAlreadyAdded;
              const colorTag = disciplineConfig[list.tag]?.color ?? "bg-muted text-muted-foreground";

              return (
                <label
                  key={list.id}
                  className={cn(
                    "flex min-w-0 items-center gap-2.5 rounded-lg border border-transparent px-2.5 py-2.5 transition-colors sm:gap-3 sm:px-3",
                    isAlreadyAdded ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-muted/60",
                    isChecked && !isAlreadyAdded && "border-primary/20 bg-primary/5",
                  )}
                >
                  <Checkbox
                    checked={isChecked}
                    disabled={isAlreadyAdded}
                    onCheckedChange={(checked) => {
                      if (!isAlreadyAdded) {
                        toggleListChecked(list.id, checked === true);
                      }
                    }}
                  />

                  <Badge
                    className={cn("shrink-0 rounded-md px-1.5 py-0.5 text-xs font-medium sm:px-2 sm:text-xs", colorTag)}
                  >
                    {list.tag}
                  </Badge>

                  <span className="min-w-0 flex-1 truncate text-xs text-foreground sm:text-sm">
                    {list.name.slice(0, 30)}
                  </span>

                  {isAlreadyAdded && (
                    <span className="shrink-0 text-xs text-muted-foreground sm:text-xs">Já adicionada</span>
                  )}
                </label>
              );
            })
          ) : (
            <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground sm:text-sm">
              Você ainda não possui nenhuma lista.
            </div>
          )}
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <Button
            size="sm"
            className="w-full sm:w-auto"
            disabled={listsChecked.length === 0}
            onClick={handleAddToLists}
          >
            Adicionar às listas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
