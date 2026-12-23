import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Target, TrendingUp, BookOpen, ClipboardList, type LucideIcon } from "lucide-react";

import { useUserStore } from "@/providers/UserStoreProvider";
import { useListsStore } from "@/providers/ListStoreProvider";
import { cn } from "@/lib/utils";

import CreateListButton from "@/components/shared/CreateListButton";
import DashboardListItems from "@/pages/dashboard/components/DashboardListItems";
import { Skeleton } from "@/components/ui/skeleton";

const VISIBLE_LISTS = 5;

const DashboardListSection = () => {
  const user = useUserStore((state) => state.user);
  const lists = useListsStore((state) => state.lists);

  const stats = useMemo(() => {
    let totalQuestions = 0;
    let answeredQuestions = 0;
    let correctAnswers = 0;

    lists?.forEach((list) => {
      list.lists_answers.forEach((answer) => {
        totalQuestions++;
        if (answer.is_answered) {
          answeredQuestions++;
          if (answer.is_correct) correctAnswers++;
        }
      });
    });

    const completedLists =
      lists?.filter(
        (list) => list.lists_answers.length > 0 && list.lists_answers.every((question) => question.is_answered),
      ).length ?? 0;

    return {
      totalLists: lists?.length ?? 0,
      totalQuestions,
      answeredQuestions,
      completedLists,
      progress: totalQuestions > 0 ? Math.round((answeredQuestions / totalQuestions) * 100) : 0,
      accuracyRate: answeredQuestions > 0 ? Math.round((correctAnswers / answeredQuestions) * 100) : null,
    };
  }, [lists]);

  const isLoading = !user || !lists;

  return (
    <section className="w-full min-w-0 overflow-hidden rounded-xl border border-border bg-card">
      {/* Header */}
      <header className="flex items-center justify-between gap-4 border-b border-border/60 px-4 py-4 sm:px-5">
        <div className="min-w-0">
          <div>
            <h2 className="text-base font-semibold text-foreground">Minhas listas</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {stats.totalLists} {stats.totalLists === 1 ? "lista" : "listas"} · {stats.answeredQuestions} de{" "}
              {stats.totalQuestions} questões feitas
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {stats.totalLists > 0 && (
            <Link
              to="/listas"
              className="hidden items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:inline-flex"
            >
              Ver todas <ArrowRight className="size-3.5" />
            </Link>
          )}
          <CreateListButton variant="icon" />
        </div>
      </header>

      {/* Resumo em linha */}
      {!isLoading && stats.totalLists > 0 && (
        <div className="grid grid-cols-2 border-b border-border/60 sm:grid-cols-4 sm:divide-x sm:divide-border/60">
          <SummaryItem
            icon={TrendingUp}
            tone="bg-primary-soft text-primary-soft-foreground"
            label="Progresso"
            value={`${stats.progress}%`}
          >
            <div className="mt-1.5 h-1 w-full max-w-[120px] overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${stats.progress}%` }} />
            </div>
          </SummaryItem>
          <SummaryItem
            icon={BookOpen}
            tone="bg-primary-soft text-primary-soft-foreground"
            label="Questões"
            value={stats.totalQuestions}
          />
          <SummaryItem
            icon={CheckCircle2}
            tone="bg-success/10 text-success"
            label="Concluídas"
            value={`${stats.completedLists}/${stats.totalLists}`}
          />
          <SummaryItem
            icon={Target}
            tone="bg-warning/10 text-warning-strong"
            label="Precisão"
            value={stats.accuracyRate === null ? "—" : `${stats.accuracyRate}%`}
          />
        </div>
      )}

      {/* Listas */}
      <div className="min-w-0 p-3 sm:p-4">
        {isLoading ? (
          <LoadingState />
        ) : lists.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <DashboardListItems lists={lists} limit={VISIBLE_LISTS} />
            {lists.length > VISIBLE_LISTS && (
              <Link
                to="/listas"
                className="mt-2 flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                Ver todas as {lists.length} listas <ArrowRight className="size-3.5" />
              </Link>
            )}
          </>
        )}
      </div>
    </section>
  );
};

function SummaryItem({
  icon: Icon,
  tone,
  label,
  value,
  children,
}: {
  icon: LucideIcon;
  tone: string;
  label: string;
  value: string | number;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", tone)}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-base font-semibold leading-tight tabular-nums">{value}</p>
        {children}
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex flex-col gap-1" aria-label="Carregando listas" role="status">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="flex min-w-0 items-center gap-3 rounded-lg border border-border/50 bg-card px-3 py-3"
        >
          <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />

          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-3 w-2/5" />
          </div>

          <div className="hidden w-28 shrink-0 space-y-1.5 sm:flex sm:flex-col">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-1.5 w-full rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center px-4 py-10 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <ClipboardList className="h-6 w-6" />
      </div>

      <h3 className="text-sm font-semibold text-foreground">Você ainda não possui listas</h3>

      <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-muted-foreground">
        Crie uma lista personalizada para começar a praticar.
      </p>

      <div className="mt-4">
        <CreateListButton variant="button" />
      </div>
    </div>
  );
}

export default DashboardListSection;
