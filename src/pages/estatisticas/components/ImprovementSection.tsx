import { usePlansDialog } from "@/stores/plansDialog";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { toast } from "sonner";
import {
  ArrowRight,
  CheckCircle2,
  Crosshair,
  History,
  Layers,
  ListChecks,
  Loader2,
  Lock,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/client";
import { useUserStore } from "@/providers/UserStoreProvider";
import { isPlanLimitError, showPlanLimitToast, useRefreshPlanUsage } from "@/hooks/user/usePlanUsage";
import { defaultFilter } from "@/pages/questoes/components/filters/filterOptions";
import { disciplineConfig, tags } from "@/constants/disciplines";
import ReviewLists, { REVIEW_ICON } from "@/pages/estatisticas/components/ReviewLists";

// ---------------------------------------------------------------- tipos e helpers

type WrongQuestion = { id: number; subject: string | null; category: string | null };
type CategoryRow = {
  subject: string;
  category: string | null;
  correct_questions: number | string;
  incorrect_questions: number | string;
};

type Topic = {
  key: string;
  subject: string;
  category: string | null;
  correct: number;
  total: number;
  accuracy: number;
  /** Ids das questões erradas (e nunca acertadas) desse assunto. */
  wrongIds: number[];
};

type Mode = "old" | "new";

const QUANTITIES = [10, 20, 30] as const;
const MIN_ANSWERS = 3;
const MAX_TOPICS = 6;

const num = (v: number | string | null | undefined) => Number(v ?? 0);
const subjectStyle = (subject: string) =>
  disciplineConfig[subject] ?? { color: "bg-muted text-muted-foreground", icon: Layers };
const accuracyText = (v: number) => (v >= 70 ? "text-success" : v >= 40 ? "text-warning-strong" : "text-destructive");
const accuracyBar = (v: number) => (v >= 70 ? "bg-success" : v >= 40 ? "bg-warning" : "bg-destructive");
const tagFor = (subject?: string | null) => tags.find((t) => t.value === subject)?.value ?? "Geral";
const plural = (count: number, one: string, many: string) =>
  `${count.toLocaleString("pt-BR")} ${count === 1 ? one : many}`;

function shuffle<T>(items: T[]) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ---------------------------------------------------------------- dados

/**
 * Tudo que o aluno já respondeu (não depende do período escolhido na página):
 * - questões erradas e nunca acertadas (view user_unanswered_questions, que junta
 *   questões avulsas, listas e simulados);
 * - acerto por assunto, para achar os pontos fracos.
 */
function useImprovementData() {
  const userId = useUserStore((state) => state.user?.id);
  return useQuery({
    queryKey: ["statistics-improvement", userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const supabase = createClient();
      const [wrong, categories, queued] = await Promise.all([
        supabase
          .from("user_unanswered_questions")
          .select("id, subject, category")
          .eq("is_correct", false)
          .not("is_invalid", "is", true)
          .limit(2000),
        supabase.rpc("questions_stats_by_category_over_time", {
          p_from: "2000-01-01T00:00:00Z",
          p_to: new Date().toISOString(),
          p_granularity: "year",
        }),
        // Questões que já estão em alguma lista e ainda não foram respondidas lá.
        supabase
          .from("lists_answers")
          .select("question_id")
          .eq("user_id", userId!)
          .not("is_answered", "is", true)
          .limit(5000),
      ]);
      if (wrong.error) throw wrong.error;
      if (categories.error) throw categories.error;
      if (queued.error) throw queued.error;

      // Quem já está numa lista pendente sai daqui até ser respondido; assim a mesma
      // questão não entra em várias listas de revisão. Se errar de novo, volta.
      const inLists = new Set((queued.data ?? []).map((r) => r.question_id));
      const allWrong = (wrong.data ?? []) as WrongQuestion[];
      const wrongQuestions = allWrong.filter((q) => !inLists.has(q.id));
      const queuedCount = allWrong.length - wrongQuestions.length;
      const topics = new Map<string, Topic>();
      const topicFor = (subject: string, category: string | null) => {
        const key = `${subject}::${category ?? ""}`;
        let topic = topics.get(key);
        if (!topic) {
          topic = { key, subject, category, correct: 0, total: 0, accuracy: 0, wrongIds: [] };
          topics.set(key, topic);
        }
        return topic;
      };

      for (const row of (categories.data ?? []) as CategoryRow[]) {
        if (!row.subject) continue;
        const topic = topicFor(row.subject, row.category);
        topic.correct += num(row.correct_questions);
        topic.total += num(row.correct_questions) + num(row.incorrect_questions);
      }
      for (const q of wrongQuestions) {
        if (!q.subject) continue;
        topicFor(q.subject, q.category).wrongIds.push(q.id);
      }

      const all = Array.from(topics.values()).map((t) => ({
        ...t,
        accuracy: t.total ? (t.correct / t.total) * 100 : 0,
      }));

      // Prioridade: muitas questões erradas e acerto baixo pesam mais.
      const weakTopics = all
        .filter((t) => t.category && t.total >= MIN_ANSWERS && t.accuracy < 70)
        .sort(
          (a, b) =>
            b.wrongIds.length * (100 - b.accuracy) - a.wrongIds.length * (100 - a.accuracy) || a.accuracy - b.accuracy,
        )
        .slice(0, MAX_TOPICS);

      const bySubject = new Map<string, number>();
      for (const q of wrongQuestions) {
        const subject = q.subject ?? "Outros";
        bySubject.set(subject, (bySubject.get(subject) ?? 0) + 1);
      }

      return {
        wrongQuestions,
        queuedCount,
        wrongBySubject: Array.from(bySubject.entries())
          .map(([subject, count]) => ({ subject, count }))
          .sort((a, b) => b.count - a.count),
        weakTopics,
        answeredAnything: all.some((t) => t.total > 0),
      };
    },
  });
}

// ---------------------------------------------------------------- criação das listas

function useCreateReviewList() {
  const navigate = useNavigate();
  const user = useUserStore((state) => state.user);
  const refreshUsage = useRefreshPlanUsage();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<string | null>(null);

  const goToPlans = () => usePlansDialog.getState().openPlans("plans");

  const done = (listId: string) => {
    refreshUsage();
    queryClient.invalidateQueries({ queryKey: ["statistics-improvement"] });
    toast.success("Lista de revisão criada.");
    navigate(`/listas/${listId}`);
  };

  /** Lista com questões que o aluno já errou (feita aqui mesmo, como adicionar questões a uma lista). */
  async function createFromWrong(id: string, name: string, tag: string, questionIds: number[], quantity: number) {
    if (!user || !questionIds.length || pending) return;
    setPending(id);
    try {
      const supabase = createClient();
      const { data: list, error } = await supabase
        .from("lists")
        .insert({ user_id: user.id, name, tag, status: 0, icon: REVIEW_ICON.old })
        .select("id")
        .single();

      if (error || !list) {
        if (isPlanLimitError(error, "list")) {
          refreshUsage();
          showPlanLimitToast("list", undefined, goToPlans);
        } else {
          toast.error("Não foi possível criar a lista. Tente novamente.");
        }
        return;
      }

      const payload = shuffle(questionIds)
        .slice(0, quantity)
        .map((questionId) => ({
          list_id: list.id,
          question_id: questionId,
          user_id: user.id,
          is_correct: null,
          answer: null,
        }));
      const { error: answersError } = await supabase.from("lists_answers").insert(payload);
      if (answersError) {
        await supabase.from("lists").delete().eq("id", list.id);
        toast.error("Não foi possível adicionar as questões à lista.");
        return;
      }
      done(list.id);
    } finally {
      setPending(null);
    }
  }

  /** Lista com questões inéditas dos assuntos (edge function generate-user-list, planos pagos). */
  async function createNew(
    id: string,
    name: string,
    tag: string,
    scope: { subjects: string[]; categories?: string[] },
    quantity: number,
  ) {
    if (!user || pending) return;
    if (user.plan_type === "free" || !user.plan_type) {
      toast("Gerar listas com questões novas é do plano Premium.", {
        description: "No plano grátis você pode refazer as questões que errou.",
        action: { label: "Ver planos", onClick: goToPlans },
      });
      return;
    }

    setPending(id);
    try {
      const supabase = createClient();
      const toOptions = (values: string[]) => values.map((value) => ({ value, label: value }));
      const { data, error } = await supabase.functions.invoke("generate-user-list", {
        body: {
          list: { name, tag, icon: REVIEW_ICON.new },
          quantity,
          filter: {
            ...defaultFilter,
            isInvalid: true,
            userQuestionStatus: ["unanswered"],
            subject: toOptions(scope.subjects),
            category: scope.categories?.length ? toOptions(scope.categories) : null,
          },
        },
      });

      if (error) {
        let code: string | undefined;
        let status: number | undefined;
        if (error instanceof FunctionsHttpError) {
          status = error.context.status;
          code = await error.context
            .json()
            .then((body: { error?: string }) => body.error)
            .catch(() => undefined);
        }
        if (code === "list_limit") {
          refreshUsage();
          showPlanLimitToast("list", undefined, goToPlans);
        } else if (status === 404) {
          toast("Você já respondeu todas as questões desse assunto.", {
            description: "Que tal refazer as que você errou?",
          });
        } else if (status === 403) {
          toast("Gerar listas com questões novas é do plano Premium.", {
            action: { label: "Ver planos", onClick: goToPlans },
          });
        } else {
          toast.error("Não foi possível gerar a lista. Tente novamente.");
        }
        return;
      }
      if (data?.list_id) done(data.list_id);
    } finally {
      setPending(null);
    }
  }

  return { pending, createFromWrong, createNew, isFree: !user?.plan_type || user.plan_type === "free" };
}

// ---------------------------------------------------------------- UI

export default function ImprovementSection() {
  const { data, isLoading, isError } = useImprovementData();
  const actions = useCreateReviewList();

  return (
    <section className="space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <Crosshair className="size-5 text-primary" />O que melhorar
        </h2>
        <p className="text-sm text-muted-foreground">
          Com base em tudo que você já respondeu. Monte uma lista de revisão em um clique.
        </p>
      </div>

      {isError ? (
        <p className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          Não foi possível carregar seus pontos de melhoria.
        </p>
      ) : isLoading || !data ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
          <div className="h-[420px] animate-pulse rounded-xl bg-muted/60" />
          <div className="h-[420px] animate-pulse rounded-xl bg-muted/60" />
        </div>
      ) : !data.answeredAnything ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border/80 bg-card px-6 py-12 text-center">
          <Target className="size-7 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium">Ainda não dá para saber onde você precisa melhorar</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Responda algumas questões e voltamos com um plano de revisão.
          </p>
          <Link to="/questoes" className="mt-4 text-xs font-semibold text-primary hover:underline">
            Resolver questões
          </Link>
        </div>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
          <MistakesCard data={data} actions={actions} />
          <TopicsCard topics={data.weakTopics} actions={actions} />
        </div>
      )}

      <ReviewLists />
    </section>
  );
}

type Data = NonNullable<ReturnType<typeof useImprovementData>["data"]>;
type Actions = ReturnType<typeof useCreateReviewList>;

function MistakesCard({ data, actions }: { data: Data; actions: Actions }) {
  const [mode, setMode] = useState<Mode>("old");
  const [quantity, setQuantity] = useState<number>(10);
  const total = data.wrongQuestions.length;
  const top = data.wrongBySubject.slice(0, 5);
  const max = top[0]?.count ?? 1;
  const busy = actions.pending === "mistakes";

  if (!total && data.queuedCount > 0) {
    return (
      <div className="rounded-xl border border-primary/25 bg-primary/[0.04] p-6">
        <ListChecks className="size-7 text-primary" />
        <p className="mt-3 font-semibold">Suas erradas já estão em listas</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {plural(data.queuedCount, "questão errada está", "questões erradas estão")} em listas que você ainda não
          terminou. Resolva essas listas: o que você errar de novo volta para cá.
        </p>
        <Link
          to="/listas"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          Ir para minhas listas <ArrowRight className="size-4" />
        </Link>
      </div>
    );
  }

  if (!total) {
    return (
      <div className="rounded-xl border border-success/25 bg-success/[0.04] p-6">
        <CheckCircle2 className="size-7 text-success" />
        <p className="mt-3 font-semibold">Nenhum erro pendente</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Você já acertou todas as questões que tinha errado. Continue resolvendo questões novas.
        </p>
      </div>
    );
  }

  const subjects = data.wrongBySubject.map((s) => s.subject).filter((s) => s !== "Outros");
  const create = () => {
    const date = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    if (mode === "old") {
      actions.createFromWrong(
        "mistakes",
        `Revisão dos meus erros · ${date}`,
        top.length === 1 ? tagFor(top[0].subject) : "Geral",
        data.wrongQuestions.map((q) => q.id),
        quantity,
      );
    } else {
      // Questões novas das disciplinas em que o aluno mais erra.
      const focus = subjects.slice(0, 3);
      actions.createNew(
        "mistakes",
        `Novas questões · ${focus.join(", ") || "revisão"}`,
        focus.length === 1 ? tagFor(focus[0]) : "Geral",
        { subjects: focus },
        quantity,
      );
    }
  };

  return (
    <div className="rounded-xl border border-border/60 bg-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">Questões que você errou</p>
          <p className="text-xs text-muted-foreground">E ainda não acertou em nenhuma tentativa</p>
        </div>
        <span className="flex size-9 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <RotateCcw className="size-4" />
        </span>
      </div>

      <p className="mt-4 text-4xl font-semibold tracking-tight tabular-nums">
        {total.toLocaleString("pt-BR")}
        <span className="ml-2 text-sm font-medium text-muted-foreground">{total === 1 ? "questão" : "questões"}</span>
      </p>
      {data.queuedCount > 0 && (
        <Link
          to="/listas"
          className="mt-1.5 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ListChecks className="size-3.5" />+ {plural(data.queuedCount, "já está", "já estão")} em listas pendentes
        </Link>
      )}

      <ul className="mt-5 space-y-2.5">
        {top.map(({ subject, count }) => {
          const { color, icon: Icon } = subjectStyle(subject);
          return (
            <li key={subject} className="flex items-center gap-2.5 text-sm">
              <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg", color)}>
                <Icon className="size-3.5" />
              </span>
              <span className="w-28 shrink-0 truncate">{subject}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <span
                  className="block h-full rounded-full bg-destructive"
                  style={{ width: `${(count / max) * 100}%` }}
                />
              </span>
              <span className="w-8 shrink-0 text-right text-xs font-semibold tabular-nums">{count}</span>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 border-t border-border/60 pt-5">
        <p className="text-xs font-semibold text-muted-foreground">Montar lista de revisão</p>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <ModeOption
            active={mode === "old"}
            onClick={() => setMode("old")}
            icon={History}
            title="Refazer as que errei"
            description="As mesmas questões, embaralhadas"
          />
          <ModeOption
            active={mode === "new"}
            onClick={() => setMode("new")}
            icon={Sparkles}
            title="Questões novas"
            description="Inéditas, das matérias em que você mais erra"
            locked={actions.isFree}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <span className="mr-1 text-xs text-muted-foreground">Quantidade</span>
            {QUANTITIES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQuantity(q)}
                className={cn(
                  "h-7 rounded-lg px-2.5 text-xs font-semibold tabular-nums transition-colors",
                  quantity === q
                    ? "bg-primary-soft text-primary-soft-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                {q}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={create}
            disabled={!!actions.pending}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
            Criar lista
            {mode === "old" && <span className="opacity-75">({Math.min(quantity, total)})</span>}
          </button>
        </div>
      </div>
    </div>
  );
}

function ModeOption({
  active,
  onClick,
  icon: Icon,
  title,
  description,
  locked,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof History;
  title: string;
  description: string;
  locked?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "relative rounded-xl border p-3 text-left transition-colors",
        active ? "border-primary bg-primary/[0.06] ring-1 ring-primary" : "border-border/70 hover:bg-muted/50",
      )}
    >
      <span className={cn("flex items-center gap-1.5 text-sm font-semibold", active && "text-primary")}>
        <Icon className="size-4" />
        {title}
      </span>
      <span className="mt-1 block text-xs leading-snug text-muted-foreground">{description}</span>
      {locked && <Lock className="absolute right-2.5 top-2.5 size-3 text-warning-strong" />}
    </button>
  );
}

function TopicsCard({ topics, actions }: { topics: Topic[]; actions: Actions }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">Assuntos para revisar</p>
          <p className="text-xs text-muted-foreground">
            Onde você mais erra (mínimo de {MIN_ANSWERS} questões respondidas)
          </p>
        </div>
        <span className="flex size-9 items-center justify-center rounded-xl bg-warning/10 text-warning-strong">
          <Target className="size-4" />
        </span>
      </div>

      {!topics.length ? (
        <div className="mt-5 rounded-xl border border-dashed border-border/80 px-6 py-10 text-center">
          <p className="text-sm font-medium">Nenhum assunto abaixo de 70% de acerto</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Responda mais questões de assuntos variados para termos um diagnóstico melhor.
          </p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-border/60">
          {topics.map((topic, index) => (
            <TopicRow key={topic.key} topic={topic} rank={index + 1} actions={actions} />
          ))}
        </ul>
      )}
    </div>
  );
}

function TopicRow({ topic, rank, actions }: { topic: Topic; rank: number; actions: Actions }) {
  const { color, icon: Icon } = subjectStyle(topic.subject);
  const wrong = topic.wrongIds.length;
  const category = topic.category ?? topic.subject;
  const oldId = `old:${topic.key}`;
  const newId = `new:${topic.key}`;

  return (
    <li className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className={cn("relative flex size-10 shrink-0 items-center justify-center rounded-xl", color)}>
          <Icon className="size-4" />
          <span className="absolute -left-1 -top-1 flex size-4 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-background">
            {rank}
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-sm font-medium">{category}</p>
            <span className={cn("shrink-0 text-sm font-semibold tabular-nums", accuracyText(topic.accuracy))}>
              {Math.round(topic.accuracy)}%
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn("h-full rounded-full", accuracyBar(topic.accuracy))}
              style={{ width: `${topic.accuracy}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {topic.subject} · {topic.correct}/{topic.total} certas
            {wrong > 0 && <> · {plural(wrong, "errada pendente", "erradas pendentes")}</>}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 gap-1.5 sm:w-auto">
        <button
          type="button"
          disabled={!wrong || !!actions.pending}
          onClick={() =>
            actions.createFromWrong(oldId, `Revisão · ${category}`, tagFor(topic.subject), topic.wrongIds, 20)
          }
          title={wrong ? "Refazer as questões que você errou neste assunto" : "Nenhuma questão errada pendente"}
          className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border/70 px-2.5 text-xs font-medium transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-50 sm:flex-none"
        >
          {actions.pending === oldId ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <RotateCcw className="size-3.5" />
          )}
          Refazer erradas
        </button>
        <button
          type="button"
          disabled={!!actions.pending}
          onClick={() =>
            actions.createNew(
              newId,
              `Treino · ${category}`,
              tagFor(topic.subject),
              { subjects: [topic.subject], categories: topic.category ? [topic.category] : undefined },
              10,
            )
          }
          title="Gerar uma lista com 10 questões que você ainda não respondeu"
          className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary-soft px-2.5 text-xs font-semibold text-primary-soft-foreground transition-colors hover:bg-primary/15 disabled:pointer-events-none disabled:opacity-50 sm:flex-none"
        >
          {actions.pending === newId ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : actions.isFree ? (
            <Lock className="size-3.5" />
          ) : (
            <Sparkles className="size-3.5" />
          )}
          Questões novas
        </button>
      </div>
    </li>
  );
}
