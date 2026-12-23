import { cn } from "@/lib/utils";
import type { ExamQuestionAnswer } from "@/pages/simulados/ExamResultPage";
import { OutcomeLegend } from "@/pages/simulados/components/result/ResultCharts";
import { OUTCOME_META, getOutcome } from "@/pages/simulados/components/result/stats";

type Props = {
  answers: ExamQuestionAnswer[];
  selectedIndex: number;
  highlighted: Set<number> | null;
  onSelect: (index: number) => void;
};

/** Every question of the attempt in order, colored by result. Reveals streaks and where in the exam errors cluster. */
export default function QuestionMap({ answers, selectedIndex, highlighted, onSelect }: Props) {
  const hasPending = answers.some((a) => getOutcome(a) === "pending");

  return (
    <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">Mapa da prova</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Cada quadrado é uma questão, na ordem da prova.</p>
        </div>
        <OutcomeLegend outcomes={hasPending ? ["correct", "wrong", "blank", "pending"] : undefined} />
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-1.5">
        {answers.map((q, i) => {
          const outcome = getOutcome(q);
          const dim = highlighted && !highlighted.has(i);
          const number = (q as any).exam_question_number ?? i + 1;
          return (
            <button
              key={q.question_id ?? i}
              type="button"
              onClick={() => onSelect(i)}
              title={`Questão ${number} · ${q.subject}${q.category ? ` · ${q.category}` : ""} · ${OUTCOME_META[outcome].label.replace(/s$/, "")}`}
              aria-label={`Questão ${number}: ${OUTCOME_META[outcome].label}`}
              className={cn(
                "flex aspect-square items-center justify-center rounded-md text-xs font-semibold tabular-nums transition-all",
                "hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                OUTCOME_META[outcome].bar,
                outcome === "correct" || outcome === "wrong" ? "text-white" : "text-foreground",
                dim && "opacity-25",
                selectedIndex === i && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
              )}
            >
              {number}
            </button>
          );
        })}
      </div>
    </section>
  );
}
