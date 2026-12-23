import { useState } from "react";
import { toast } from "sonner";
import { FileText, Settings } from "lucide-react";

import ListIsCompleted from "@/pages/listas/components/ListIsCompleted";
import { Button } from "@/components/ui/button";
import { tags } from "@/constants/disciplines";
import { ListActionsDialog } from "@/pages/listas/components/ListActionsDialog";
import type { UserList } from "@/types";
import PageHeader from "@/components/shared/PageHeader";
import { createClient } from "@/utils/supabase/client";
import { plural } from "@/utils/format";
import PlanPopover from "@/components/shared/PlanPopover";
import { useUserStore } from "@/providers/UserStoreProvider";

function ListHeader({
  list,
  totalQuestions,
  isCompleted,
  onRenamed,
}: {
  list: UserList;
  totalQuestions: number;
  isCompleted: boolean;
  onRenamed: (name: string) => void;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const user = useUserStore((state) => state.user);

  const { id, name, created_at, tag } = list;
  const subject = tags.find((item) => item.value === tag)?.label;

  async function handleGeneratePDF() {
    if (user?.plan_type === "free") return;

    setIsLoading(true);

    try {
      const {
        data: { session },
      } = await createClient().auth.getSession();

      const res = await fetch("/api/pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token ?? ""}`,
        },
        body: JSON.stringify({
          listId: id,
        }),
      });

      if (!res.ok) {
        toast.error("Erro ao gerar PDF. Tente novamente.");
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");

      a.href = url;
      a.download = "lista.pdf";
      a.click();

      URL.revokeObjectURL(url);
    } catch {
      toast.error("Erro ao gerar PDF. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <PageHeader
      breadcrumb={[{ label: "Minhas listas", href: "/listas" }, { label: name }]}
      title={name}
      actions={
        <>
          <PlanPopover
            title="Gerar listas"
            description="Gere listas personalizadas em PDF do seu jeito!"
            planType="premium"
            enabled={user?.plan_type === "free"}
          >
            <Button variant="outline" disabled={isLoading} className="h-10 px-4" onClick={handleGeneratePDF}>
              <FileText className="size-4" />
              {isLoading ? "Gerando PDF…" : "Gerar PDF"}
            </Button>
          </PlanPopover>

          <ListActionsDialog id={id} name={name} onRenamed={onRenamed}>
            <Button variant="outline" size="icon" className="size-10" aria-label="Configurações da lista">
              <Settings className="size-4" />
            </Button>
          </ListActionsDialog>
        </>
      }
    >
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
        <ListIsCompleted isCompleted={isCompleted} />
        {subject && <span>{subject}</span>}
        <span>{plural(totalQuestions, "questão", "questões")}</span>
        <span>
          Criada em{" "}
          {new Date(created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}
        </span>
      </div>
    </PageHeader>
  );
}

export default ListHeader;
