import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Clock3, LayoutGrid, Pencil } from "lucide-react";

import type { ExamSeriesType } from "@/types/exam";
import InstitutionLogo from "@/components/shared/InstitutionLogo";
import { Button } from "@/components/ui/button";

import SubjectBadges from "@/pages/simulados/components/SubjectBadges";
import { cn } from "@/lib/utils";

export default function ExamCard({ series }: { series: ExamSeriesType }) {
  const exams = series.exams ?? [];

  if (exams.length === 0) {
    return null;
  }

  const firstExam = exams[0];
  const duration =
    firstExam.duration_time && firstExam.duration_time % 60 === 0
      ? `${firstExam.duration_time / 60}h`
      : formatDuration(firstExam.duration_time);

  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-3">
        <InstitutionLogo institution={series.institution} />

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-foreground sm:text-base">{series.title}</h3>
          <p className="mt-0.5 truncate text-xs text-muted-foreground sm:text-sm">
            {[firstExam.stage, series.year].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>

      <ul className="my-5 grid grid-cols-2 gap-x-3 gap-y-3 text-sm text-muted-foreground">
        <li className="flex min-w-0 items-center gap-2">
          <Clock3 className="size-4 shrink-0" />
          <span className="truncate">{duration ? `${duration} de prova` : "Duração não informada"}</span>
        </li>
        <li className="flex min-w-0 items-center gap-2">
          <LayoutGrid className="size-4 shrink-0" />
          <span className="truncate">{firstExam.total_questions} questões</span>
        </li>
        <li className="flex min-w-0 items-center gap-2">
          <Pencil className="size-4 shrink-0" />
          <span className="truncate">{firstExam.type}</span>
        </li>
        <li className="flex min-w-0 items-center gap-2">
          <BookOpen className="size-4 shrink-0" />
          <span className="truncate">{firstExam.has_essay ? "Com redação" : "Sem redação"}</span>
        </li>
      </ul>

      <SubjectBadges subjects={series.subjects} max={5} />

      <div className={cn("mt-auto grid gap-2 pt-5", exams.length === 2 && "grid-cols-2")}>
        {exams.map((exam, index) => {
          const optionLabel = exam.options?.length ? exam.options.join(", ") : `Opção ${index + 1}`;

          return (
            <Button
              key={exam.id}
              variant="outline"
              nativeButton={false}
              className="group h-10 w-full min-w-0"
              aria-label={`Explorar ${series.title}${exams.length > 1 ? `, ${optionLabel}` : ""}`}
              render={<Link to={`/simulados/${exam.id}`} />}
            >
              <span className="truncate">{exams.length === 1 ? "Explorar simulado" : optionLabel}</span>
              {exams.length === 1 && (
                <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
              )}
            </Button>
          );
        })}
      </div>
    </article>
  );
}

function formatDuration(minutes: number | null | undefined) {
  if (!minutes) {
    return "";
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (!hours) {
    return `${remainingMinutes}min`;
  }

  return remainingMinutes ? `${hours}h${String(remainingMinutes).padStart(2, "0")}` : `${hours}h`;
}
