import React from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  CircleDashed,
  Clock3,
  FileText,
  Flame,
  Hash,
  Layers,
  ListChecks,
  type LucideIcon,
  PenLine,
  RotateCcw,
  Timer,
  XCircle,
} from "lucide-react";

import InstitutionLogo from "@/components/shared/InstitutionLogo";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { InstitutionList } from "@/constants/institutions";
import { formatDurationTimeInMinutes } from "@/utils/formatDurationTime";
import SubjectBadges from "@/pages/simulados/components/SubjectBadges";
import { OutcomeLegend, ScoreRing, SegmentedBar } from "@/pages/simulados/components/result/ResultCharts";
import { type OverallStats, formatPct, formatSeconds } from "@/pages/simulados/components/result/stats";

type Props = {
  exam: any;
  overall: OverallStats;
  attemptDate?: string | null;
};

function ExamResultHeader({ exam, overall, attemptDate }: Props) {
  if (!exam) return null;

  const series = exam.exams_series ?? {};
  const institutionKey = (exam.institution ?? series.institution) as string;
  const institution = InstitutionList[institutionKey];
  const year = exam.year ?? series.year;
  const stage = exam.stage ?? series.stage;
  const type = exam.type ?? series.type;
  const hasEssay = exam.has_essay ?? series.has_essay;
  const subjects: string[] = exam.subjects ?? series.subjects ?? [];
  /** Official exam duration, in minutes. */
  const officialMinutes: number | null = Number(exam.duration_time) || null;

  const answered = overall.correct + overall.wrong + overall.pending;
  const usedSeconds = overall.totalTime;
  const officialSeconds = officialMinutes ? officialMinutes * 60 : null;
  const timeShare = usedSeconds != null && officialSeconds ? (usedSeconds / officialSeconds) * 100 : null;
  const availablePerQuestion = officialSeconds && overall.total ? officialSeconds / overall.total : null;

  const legendOutcomes = (["correct", "wrong", "blank", "pending"] as const).filter(
    (o) => o !== "pending" || overall.pending > 0,
  );

  const facts = [
    attemptDate && {
      icon: CalendarDays,
      label: "Realizado em",
      value: new Date(attemptDate).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }),
    },
    stage && { icon: Layers, label: "Etapa", value: String(stage) },
    type && { icon: ListChecks, label: "Tipo", value: String(type) },
    { icon: Hash, label: "Questões", value: String(overall.total || exam.total_questions || "—") },
    officialMinutes && { icon: Clock3, label: "Duração oficial", value: formatDurationTimeInMinutes(officialMinutes) },
    hasEssay != null && { icon: PenLine, label: "Redação", value: hasEssay ? "Sim" : "Não" },
  ].filter(Boolean) as { icon: LucideIcon; label: string; value: string }[];

  return (
    <>
      <PageHeader
        variant="plain"
        className="px-0 pb-0 sm:px-0"
        breadcrumb={[
          { label: "Simulados", href: "/simulados" },
          { label: exam.title, href: `/simulados/${exam.id}` },
          { label: "Resultado" },
        ]}
        title={
          <span className="flex items-center gap-3">
            <InstitutionLogo institution={institutionKey} />
            {exam.title}
          </span>
        }
        description={[institution?.name ?? institutionKey, year].filter(Boolean).join(" · ")}
        actions={
          <Button nativeButton={false} className="h-10 px-4" render={<Link to={`/simulados/${exam.id}`} />}>
            <RotateCcw className="size-4" />
            Refazer simulado
          </Button>
        }
      />
      <section className="w-full overflow-hidden rounded-xl border border-border bg-card">
        <div className="p-5 sm:p-6">
          {/* Facts */}
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:flex lg:flex-wrap lg:gap-x-8">
            {facts.map((f) => (
              <div key={f.label} className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <f.icon className="h-4 w-4 text-muted-foreground" aria-hidden />
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{f.label}</dt>
                  <dd className="truncate text-sm font-semibold text-foreground">{f.value}</dd>
                </div>
              </div>
            ))}
          </dl>

          {subjects.length > 0 && (
            <div className="mt-5">
              <SubjectBadges subjects={subjects} />
            </div>
          )}
        </div>

        {/* ── Result ────────────────────────────────────── */}
        <div className="grid border-t border-border lg:grid-cols-[260px_minmax(0,1fr)]">
          <div className="flex flex-col items-center justify-center gap-2 border-b border-border p-6 lg:border-b-0 lg:border-r">
            <ScoreRing value={overall.accuracy} />
            <p className="text-xs text-muted-foreground">
              <span className="font-semibold tabular-nums text-foreground">{overall.correct}</span> de{" "}
              <span className="tabular-nums font-semibold">{overall.graded}</span> questões
            </p>
          </div>

          <div className="flex min-w-0 flex-col gap-6 p-5 sm:p-6">
            <div>
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 className="text-sm font-semibold text-foreground">Distribuição das respostas</h2>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {answered}/{overall.total} respondidas
                </span>
              </div>
              <SegmentedBar
                variant="tall"
                segments={[
                  { outcome: "correct", value: overall.correct },
                  { outcome: "wrong", value: overall.wrong },
                  { outcome: "blank", value: overall.blank },
                  { outcome: "pending", value: overall.pending },
                ]}
                ariaLabel={`${overall.correct} acertos, ${overall.wrong} erros, ${overall.blank} em branco${
                  overall.pending ? `, ${overall.pending} pendentes` : ""
                } de ${overall.total} questões`}
              />
              <OutcomeLegend outcomes={[...legendOutcomes]} className="mt-3" />
            </div>

            <div className="grid grid-cols-2 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
              <Stat
                label="Acertos"
                value={overall.correct}
                suffix={`/${overall.total}`}
                icon={CheckCircle2}
                tone="good"
              />
              <Stat label="Erros" value={overall.wrong} suffix={`/${overall.total}`} icon={XCircle} tone="bad" />
              <Stat label="Em branco" value={overall.blank} suffix={`/${overall.total}`} icon={CircleDashed} />
              <Stat label="Tempo total" value={formatSeconds(overall.totalTime)} icon={Clock3} />
              <Stat label="Por questão" value={formatSeconds(overall.avgTime)} icon={Timer} />
              <Stat label="Sequência" value={overall.longestStreak} suffix=" seguidas" icon={Flame} />
            </div>
          </div>
        </div>

        {/* ── Time usage ────────────────────────────────── */}
        {(timeShare != null || overall.avgTimeCorrect != null) && (
          <div className="grid gap-6 border-t border-border p-5 sm:p-6 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            {timeShare != null && officialMinutes ? (
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <FileText className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                    Uso do tempo de prova
                  </h3>

                  <span className="text-xs tabular-nums text-muted-foreground">
                    <span className="font-semibold text-foreground">{formatSeconds(usedSeconds)}</span> de{" "}
                    {formatDurationTimeInMinutes(officialMinutes)} · {formatPct(timeShare)}
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-700"
                    style={{
                      width: `${Math.min(100, Math.max(1, timeShare))}%`,
                    }}
                  />
                </div>

                {availablePerQuestion != null && (
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    A prova oficial dá cerca de{" "}
                    <span className="font-medium tabular-nums text-foreground">
                      {formatSeconds(availablePerQuestion)}
                    </span>{" "}
                    por questão; você usou{" "}
                    <span className="font-medium tabular-nums text-foreground">{formatSeconds(overall.avgTime)}</span>.
                  </p>
                )}
              </div>
            ) : (
              <div className="hidden md:block" />
            )}

            {overall.avgTimeCorrect != null && (
              <div className="grid grid-cols-2 items-center gap-4 md:border-l md:border-border md:pl-5">
                <PaceCard label="Média nos acertos" value={formatSeconds(overall.avgTimeCorrect)} tone="good" />

                <PaceCard label="Média nos erros" value={formatSeconds(overall.avgTimeWrong)} tone="bad" />
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}

export default ExamResultHeader;

function Stat({
  label,
  value,
  suffix,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  suffix?: string;
  icon: LucideIcon;
  tone?: "default" | "good" | "bad";
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5">
        <Icon
          className={cn(
            "h-3.5 w-3.5 shrink-0",
            tone === "good" && "text-success",
            tone === "bad" && "text-destructive",
            tone === "default" && "text-muted-foreground",
          )}
          aria-hidden
        />
        <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
      </div>
      <p className="mt-1 truncate text-lg font-semibold tabular-nums leading-tight tracking-tight text-foreground">
        {value}
        {suffix && <span className="text-xs font-medium text-muted-foreground">{suffix}</span>}
      </p>
    </div>
  );
}

function PaceCard({ label, value, tone }: { label: string; value: string; tone: "good" | "bad" }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span
        className={cn("h-2 w-2 shrink-0 rounded-full", tone === "good" ? "bg-success" : "bg-destructive")}
        aria-hidden
      />

      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className="mt-0.5 text-base font-semibold leading-tight tabular-nums text-foreground">{value}</p>
      </div>
    </div>
  );
}
