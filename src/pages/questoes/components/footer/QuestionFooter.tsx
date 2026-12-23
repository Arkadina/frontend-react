import { Bot, ChartNoAxesCombined, MessageCircle, Pen, ShieldAlert } from "lucide-react";
import QuestionComments from "@/pages/questoes/components/footer/comments/QuestionComments";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { QuestionButtonBottom } from "@/pages/questoes/components/footer/QuestionButtonBottom";
import { useQuery } from "@tanstack/react-query";
import { useInView } from "@/hooks/useInView";
import { createClient } from "@/utils/supabase/client";
import { QuestionStatistics } from "@/pages/questoes/components/footer/comments/QuestionStatistics";
import QuestionReport from "@/pages/questoes/components/footer/QuestionReport";
import QuestionExplanation from "@/pages/questoes/components/footer/QuestionExplanation";
import QuestionAIChat from "@/pages/questoes/components/footer/QuestionAIChat";
import PlanPopover from "@/components/shared/PlanPopover";
import { useUserStore } from "@/providers/UserStoreProvider";

type QuestionSection = "explanation" | "ai" | "comments" | "statistics" | "report";

interface QuestionFooterProps {
  questionId: number;
  /** Número de alternativas (objetivas), usado nas estatísticas. */
  alternativesCount?: number;
  /** false enquanto o usuário não respondeu: as estatísticas não mostram a correta. */
  revealAnswer?: boolean;
}

export function QuestionFooter({ questionId, alternativesCount, revealAnswer = true }: QuestionFooterProps) {
  const [activeSection, setActiveSection] = useState<QuestionSection | null>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const user = useUserStore((state) => state.user);
  const { ref: footerRef, inView } = useInView<HTMLDivElement>();
  // O chat com a IA é só do plano complete (a edge function confere de novo).
  const canUseAI = user?.plan_type === "complete";

  // Counts load only when the footer scrolls into view (long lists mount many footers),
  // both in one query via the `question_comment_counts` RPC.
  const { data: counts } = useQuery({
    queryKey: ["question-comment-counts", questionId],
    enabled: inView && questionId != null,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await createClient()
        .rpc("question_comment_counts", { p_question_id: questionId })
        .single<{ comments: number; explanations: number }>();
      if (error) throw error;
      return { comments: Number(data?.comments ?? 0), explanations: Number(data?.explanations ?? 0) };
    },
  });
  const totalComments = counts?.comments ?? 0;
  const totalExplanations = counts?.explanations ?? 0;

  function handleSectionClick(section: QuestionSection) {
    setActiveSection((current) => (current === section ? null : section));
  }

  return (
    <div ref={footerRef} className="overflow-hidden print:hidden">
      <div className="border-t">
        <div className="flex items-stretch overflow-x-auto">
          <QuestionButtonBottom
            active={activeSection === "explanation"}
            onClick={() => handleSectionClick("explanation")}
          >
            <Pen className="h-4 w-4" />
            <span className="flex items-center gap-x-2 text-sm font-medium">
              Gabarito comentado
              <span
                className={cn(
                  "flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 text-xs font-semibold tabular-nums",
                )}
              >
                {totalExplanations}
              </span>
            </span>
          </QuestionButtonBottom>
          <PlanPopover
            title="Aprenda com a IA"
            description="Entenda o raciocínio por trás de cada questão com explicações personalizadas."
            enabled={!canUseAI}
            planType="complete"
          >
            <QuestionButtonBottom
              active={activeSection === "ai"}
              onClick={() => (canUseAI ? handleSectionClick("ai") : setActiveSection(null))}
            >
              <Bot className="h-4 w-4" />
              <span className="text-sm font-medium">Resposta por IA</span>
              <QuestionFooterBadge text="PRO" className="bg-warning/15 font-semibold text-warning-strong" />
            </QuestionButtonBottom>
          </PlanPopover>

          <QuestionButtonBottom active={activeSection === "comments"} onClick={() => handleSectionClick("comments")}>
            <MessageCircle className="h-4 w-4" />
            <span className="text-sm font-medium">Comentários</span>
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 text-xs font-semibold">
              {totalComments}
            </span>
          </QuestionButtonBottom>
          <QuestionButtonBottom
            active={activeSection === "statistics"}
            onClick={() => handleSectionClick("statistics")}
          >
            <ChartNoAxesCombined className="h-4 w-4" />
            <span className="text-sm font-medium">Estatísticas</span>
          </QuestionButtonBottom>
          <QuestionButtonBottom onClick={() => setIsReportOpen(true)}>
            <ShieldAlert className="h-4 w-4" />
            <span className="text-sm font-medium">Notificar erros</span>
          </QuestionButtonBottom>
        </div>
      </div>

      {activeSection && (
        <div className="border-t">
          <div className="px-4 pb-6 pt-5">
            {activeSection === "explanation" && <QuestionExplanation questionId={questionId} />}
            {activeSection === "ai" && canUseAI && <QuestionAIChat questionId={questionId} />}
            {activeSection === "comments" && <QuestionComments questionId={questionId} />}
            {activeSection === "statistics" && (
              <QuestionStatistics
                questionId={questionId}
                alternativesCount={alternativesCount}
                revealAnswer={revealAnswer}
              />
            )}
          </div>
        </div>
      )}

      <QuestionReport questionId={questionId} open={isReportOpen} onOpenChange={setIsReportOpen} />
    </div>
  );
}

export function QuestionFooterBadge({ text, className }: { text: string; className?: string }) {
  return <span className={cn("ml-0.5 rounded-full px-2 py-0.5 text-xs", className)}>{text}</span>;
}

export default QuestionFooter;
