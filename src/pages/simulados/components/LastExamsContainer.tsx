import LastExamCard from "@/pages/simulados/components/LastExamCard";
import type { ExamAttemptExtendedType } from "@/types/exam";
import { ClipboardList } from "lucide-react";

export default function LastExamsContainer({
  examsAttempts,
  title,
}: {
  examsAttempts: ExamAttemptExtendedType[];
  /** Sem título, mostra só os cards. */
  title?: string;
}) {
  return (
    <div>
      {title && <h2 className="mb-4 text-lg font-semibold">{title}</h2>}

      {examsAttempts?.length === 0 && (
        <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-8 text-center">
          <div className="mb-4 flex size-14 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
            <ClipboardList className="size-6" />
          </div>

          <div className="max-w-sm space-y-1.5">
            <p className="font-semibold text-foreground">Sua jornada começa aqui</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Você ainda não realizou nenhum simulado. Que tal começar agora e acompanhar sua evolução?
            </p>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Seu histórico aparecerá aqui automaticamente.</p>
        </div>
      )}

      {examsAttempts && examsAttempts?.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {examsAttempts.map((examAttempt) => (
            <LastExamCard key={examAttempt.id} examAttempt={examAttempt} />
          ))}
        </div>
      )}
    </div>
  );
}
