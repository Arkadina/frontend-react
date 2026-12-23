import { type ReactElement, useState } from "react";
import { toast } from "sonner";
import { Trash2, ChevronRight } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import type { UserList } from "@/types";

export default function ListQuestionActionDialog({
  list,
  children,
  questionId,
  idx,
}: {
  list: UserList | null;
  children: ReactElement;
  questionId: number;
  idx: number;
}) {
  const supabase = createClient();
  const [isOpen, setIsOpen] = useState(false);
  if (!list) return <div>Carregando</div>;
  const { user_id, id, name } = list;

  async function handleDeleteQuestionFromList() {
    const { error } = await supabase
      .from("lists_answers")
      .delete()
      .eq("list_id", id)
      .eq("question_id", questionId)
      .eq("user_id", user_id);

    if (error) {
      toast.error("Erro ao remover a questão da lista.", {
        description: "Ocorreu um erro ao tentar remover a questão da lista.",
      });

      return;
    }

    toast.success("Questão removida da lista com sucesso!", {
      description: `A questão foi removida da ${name}`,
    });

    setIsOpen(false);
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger render={children} />

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-72 rounded-xl border border-border bg-popover p-2 text-popover-foreground"
      >
        {/* Header */}
        <div className="border-b border-border px-4 py-3">
          <p className="text-sm font-semibold text-foreground">Questão {idx + 1}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Ações disponíveis</p>
        </div>

        {/* Actions */}
        <div className="p-2">
          <button
            onClick={handleDeleteQuestionFromList}
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-destructive/10"
          >
            {/* Icon */}
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive transition-colors group-hover:bg-destructive/15">
              <Trash2 size={16} />
            </div>

            {/* Text */}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-none text-foreground">Remover da lista</p>
              <p className="mt-1 text-xs leading-none text-muted-foreground">Excluir esta questão</p>
            </div>

            {/* Arrow */}
            <ChevronRight
              size={14}
              className="shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5"
            />
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
