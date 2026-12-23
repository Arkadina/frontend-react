import { usePlansDialog } from "@/stores/plansDialog";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ChevronRight, Loader2, Play } from "lucide-react";
import { ExamAttemptTypeStatus, type ExamTypeWithSeries } from "@/types/exam";
import { createClient } from "@/utils/supabase/client";
import { useUserStore } from "@/providers/UserStoreProvider";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { isPlanLimitError, showPlanLimitToast, usePlanUsage, useRefreshPlanUsage } from "@/hooks/user/usePlanUsage";

export default function ExamButtonGroup({
  exam,
  totalQuestions,
}: {
  exam: ExamTypeWithSeries;
  totalQuestions: number | null;
}) {
  const user = useUserStore((state) => state.user);
  const navigate = useNavigate();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();
  const [isOptionsDialogOpen, setIsOptionsDialogOpen] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState<string[]>(exam.options ?? []);
  const { usage, examLimitReached } = usePlanUsage();
  const refreshUsage = useRefreshPlanUsage();
  const goToPlans = () => usePlansDialog.getState().openPlans("plans");

  function handleOnClickStart() {
    if (totalQuestions === 0) return;
    if (examLimitReached) {
      showPlanLimitToast("exam", usage, goToPlans);
      return;
    }

    if (exam.options?.length) {
      setSelectedOptions(selectedOptions.length === 1 ? selectedOptions : [exam.options[0]]);

      setIsOptionsDialogOpen(true);
      return;
    }

    handleOnClickCreateAttempt([]);
  }

  function handleToggleOption(option: string) {
    setSelectedOptions((current) => (current.includes(option) ? [] : [option]));
  }

  async function handleOnClickCreateAttempt(options: string[]) {
    if (totalQuestions === 0 || (exam.options?.length && options.length === 0)) return;

    startTransition(async () => {
      const { data, error } = (await supabase
        .from("exams_attempts")
        .insert({
          exam_id: exam.id,
          user_id: user?.id,
          status: ExamAttemptTypeStatus.IN_PROGRESS,
          duration_time: exam.duration_time,
        })
        .select("id")
        .single()) as { data: { id: string } | null; error: { message: string } | null };

      if (error || !data) {
        if (isPlanLimitError(error, "exam")) {
          setIsOptionsDialogOpen(false);
          refreshUsage();
          showPlanLimitToast("exam", usage, goToPlans);
        } else {
          toast.error("Não foi possível iniciar o simulado. Tente novamente.");
        }
        return;
      }

      refreshUsage();
      setIsOptionsDialogOpen(false);
      navigate(`/simulados/${exam.id}/${data.id}`);
    });
  }

  return (
    <div>
      <Button
        size="lg"
        className="h-10 w-full"
        onClick={handleOnClickStart}
        disabled={totalQuestions === 0 || isPending}
      >
        {!isPending && (
          <>
            <Play className="h-4 w-4 fill-current" />
            Iniciar simulado
          </>
        )}

        {isPending && <Loader2 className="h-5 w-5 animate-spin" />}
      </Button>
      {usage?.monthlyExams != null && (
        <p
          className={
            examLimitReached
              ? "mt-2 text-center text-xs text-warning-strong"
              : "mt-2 text-center text-xs text-muted-foreground"
          }
        >
          {examLimitReached
            ? "Você já usou os simulados deste mês."
            : `${usage.monthlyExams - usage.examsThisMonth} de ${usage.monthlyExams} simulados restantes este mês`}
        </p>
      )}

      <Dialog open={isOptionsDialogOpen} onOpenChange={setIsOptionsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
              Escolha uma opção
            </DialogTitle>

            <DialogDescription className="mt-1 text-sm text-muted-foreground">
              Selecione uma opção para iniciar o simulado.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            {exam.options?.map((option) => {
              const isSelected = selectedOptions.includes(option);

              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleToggleOption(option)}
                  aria-pressed={isSelected}
                  className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors ${
                    isSelected ? "border-primary bg-primary-soft" : "border-border bg-card hover:bg-muted/50"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      isSelected ? "border-primary" : "border-border"
                    }`}
                  >
                    {isSelected && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
                  </span>

                  <span
                    className={`flex-1 text-sm ${isSelected ? "font-medium text-foreground" : "text-foreground/75"}`}
                  >
                    {option}
                  </span>
                </button>
              );
            })}
          </div>

          <DialogFooter className="flex-row items-center justify-between sm:justify-between">
            <span className="text-xs text-muted-foreground">
              {selectedOptions.length === 1 ? "1 opção selecionada" : "Nenhuma opção selecionada"}
            </span>

            <Button
              disabled={selectedOptions.length !== 1 || isPending}
              onClick={() => handleOnClickCreateAttempt(selectedOptions)}
              className="h-10 px-4"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Continuar
                  <ChevronRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
