import { useState } from "react";
import {
  AlertCircle,
  Check,
  FileText,
  Flag,
  Image as ImageIcon,
  Loader2,
  MessageSquareText,
  PencilLine,
  Tag,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/client";
import type { TablesInsert } from "@/types/database.types";
import type { CreateUserReport } from "@/types/reports";
import { useUserStore } from "@/providers/UserStoreProvider";

const REPORT_REASONS = [
  {
    id: "subject",
    label: "Erro no assunto",
    description: "A questão está classificada incorretamente.",
    icon: Tag,
  },
  {
    id: "content",
    label: "Erro no conteúdo",
    description: "Há informações incorretas ou imprecisas.",
    icon: FileText,
  },
  {
    id: "statement",
    label: "Erro no enunciado",
    description: "O texto apresenta problemas ou ambiguidades.",
    icon: MessageSquareText,
  },
  {
    id: "wrong-alternative",
    label: "Alternativa incorreta",
    description: "Uma ou mais alternativas apresentam problemas.",
    icon: AlertCircle,
  },
  {
    id: "answer-key",
    label: "Gabarito errado",
    description: "A resposta indicada parece estar incorreta.",
    icon: Check,
  },
  {
    id: "formatting",
    label: "Formatação ou imagem",
    description: "Há problemas visuais, de formatação ou imagem.",
    icon: ImageIcon,
  },
  {
    id: "other",
    label: "Outro problema",
    description: "Encontrei algo diferente dos casos acima.",
    icon: PencilLine,
  },
] as const;

interface QuestionReportProps {
  questionId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function QuestionReport({ questionId, open, onOpenChange }: QuestionReportProps) {
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [details, setDetails] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const user = useUserStore((state) => state.user);
  const supabase = createClient();

  function toggleReason(reason: string) {
    setSelectedReasons((current) =>
      current.includes(reason) ? current.filter((item) => item !== reason) : [...current, reason],
    );
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSubmitting) return;

    if (!nextOpen) {
      setSelectedReasons([]);
      setDetails("");
    }

    onOpenChange(nextOpen);
  }

  async function handleSubmit() {
    if (selectedReasons.length === 0) {
      toast.error("Selecione pelo menos um problema.", {
        description: "Isso nos ajuda a entender o que precisa ser corrigido.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      if (!user) return;

      const report: CreateUserReport = {
        type: "question",
        user_id: user.id,
        target_id: questionId.toString(),
        description: details.trim() || null,
        page_url: window.location.href,
        target_type: selectedReasons.join(", "),
      };

      await supabase.from("users_reports").insert(report as TablesInsert<"users_reports">);

      toast.success("Relato enviado com sucesso!", {
        description: "Obrigado por ajudar a melhorar o Highus.",
      });

      handleOpenChange(false);
    } catch {
      toast.error("Não foi possível enviar o relato.", {
        description: "Verifique sua conexão e tente novamente.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] sm:max-w-[520px] gap-0 overflow-auto border border-border bg-card [--dialog-p:0px]">
        {/* Cabeçalho */}
        <div className="relative overflow-hidden border-b border-primary/20 bg-primary-soft/70 px-5 pb-5 pt-6 sm:px-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-12 h-36 w-36 rounded-full bg-primary-soft/30 blur-3xl"
          />

          <DialogHeader className="relative">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-card text-primary">
              <Flag className="h-5 w-5" />
            </div>

            <DialogTitle className="text-left text-lg font-semibold tracking-tight text-foreground sm:text-xl">
              Encontrou um erro?
            </DialogTitle>

            <DialogDescription className="max-w-[400px] text-left text-sm leading-relaxed text-foreground/75">
              Ajude a manter as questões do Highus corretas. Selecione os problemas encontrados e adicione detalhes, se
              necessário.
            </DialogDescription>
          </DialogHeader>

          <div className="relative mt-4 flex items-center gap-2 text-xs font-medium text-primary-soft-foreground">
            <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-primary-soft px-1.5">
              {selectedReasons.length}
            </span>
            {selectedReasons.length === 1 ? "problema selecionado" : "problemas selecionados"}
          </div>
        </div>

        {/* Conteúdo com rolagem */}
        <div className="overflow-auto px-5 py-5 sm:px-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-foreground">O que precisa ser corrigido?</h3>

            <span className="text-xs text-muted-foreground">Selecione todos os aplicáveis</span>
          </div>

          <div className="space-y-2">
            {REPORT_REASONS.map((reason) => {
              const checked = selectedReasons.includes(reason.id);
              const Icon = reason.icon;

              return (
                <label
                  key={reason.id}
                  className={cn(
                    "group flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors duration-150",
                    "focus-within:ring-2 focus-within:ring-primary/30",
                    checked
                      ? "border-primary/40 bg-primary-soft/80"
                      : "border-border bg-card hover:border-primary/20 hover:bg-muted/50",
                  )}
                >
                  <div
                    className={cn(
                      "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                      checked
                        ? "bg-primary-soft text-primary-soft-foreground"
                        : "bg-muted text-muted-foreground group-hover:bg-primary-soft group-hover:text-primary",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>

                  <div className="min-w-0 flex-1 py-0.5">
                    <span
                      className={cn(
                        "block text-sm font-medium",
                        checked ? "text-primary-soft-foreground" : "text-foreground",
                      )}
                    >
                      {reason.label}
                    </span>

                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                      {reason.description}
                    </span>
                  </div>

                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => toggleReason(reason.id)}
                    aria-label={reason.label}
                    className="mt-1 shrink-0 border-border data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground"
                  />
                </label>
              );
            })}
          </div>

          {/* Detalhes adicionais */}
          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="question-report-details" className="text-sm font-semibold text-foreground">
                Mais detalhes
                <span className="ml-1.5 font-normal text-muted-foreground">(opcional)</span>
              </label>

              <span
                className={cn(
                  "text-xs tabular-nums",
                  details.length >= 900 ? "text-warning-strong" : "text-muted-foreground",
                )}
              >
                {details.length}/1000
              </span>
            </div>

            <Textarea
              id="question-report-details"
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              placeholder="Descreva o erro e, se possível, indique como ele poderia ser corrigido..."
              maxLength={1000}
              className="min-h-24 resize-y rounded-xl border-border bg-muted/50 text-sm leading-relaxed placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-primary/20"
            />
          </div>
        </div>

        {/* Rodapé */}
        <DialogFooter className="flex-col-reverse gap-2 border-t border-border bg-muted/50 px-5 py-4 sm:flex-row sm:px-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting}
            className="h-10 rounded-lg border-border bg-card px-4 text-foreground/75 hover:bg-muted/50 hover:text-foreground dark:bg-transparent"
          >
            Cancelar
          </Button>

          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || selectedReasons.length === 0}
            className="h-10 gap-2 rounded-lg bg-primary px-5 font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
            {isSubmitting ? "Enviando..." : "Enviar relato"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
