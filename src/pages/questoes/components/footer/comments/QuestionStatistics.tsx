import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { BarChart3, Check, Target, Users } from "lucide-react";

import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/client";

type Alternative = { alternative_id: number; count: number };

type QuestionStatisticsData = {
  total_answers: number;
  correct_percentage: number | null;
  incorrect_percentage: number | null;
  correct_answer: number | null;
  correct_answers: number;
  incorrect_answers: number;
  alternatives: Alternative[];
};

type Props = {
  questionId: number;
  /** Quantas alternativas a questão tem, para mostrar também as que ninguém marcou. */
  alternativesCount?: number;
  /** Só destaca a alternativa correta depois que o usuário respondeu. */
  revealAnswer?: boolean;
};

const COLORS = { correct: "var(--success)", incorrect: "var(--destructive)" };

const pct = (value: number) => `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const letter = (id: number) => String.fromCharCode(65 + id);

export function QuestionStatistics({ questionId, alternativesCount, revealAnswer = true }: Props) {
  const {
    data: stats,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["question-statistics", questionId],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await createClient().rpc("get_question_answer_statistics", {
        p_question_id: questionId,
      });
      if (error) throw error;
      return data as QuestionStatisticsData | null;
    },
  });

  const rows = useMemo(() => {
    if (!stats) return [];
    const counts = new Map(stats.alternatives.map((a) => [a.alternative_id, Number(a.count)]));
    const maxId = Math.max(
      (alternativesCount ?? 0) - 1,
      stats.correct_answer ?? -1,
      ...stats.alternatives.map((a) => a.alternative_id),
    );
    const total = stats.total_answers;

    return Array.from({ length: maxId + 1 }, (_, id) => {
      const count = counts.get(id) ?? 0;
      return {
        id,
        count,
        percentage: total > 0 ? (count / total) * 100 : 0,
        isCorrect: revealAnswer && id === stats.correct_answer,
      };
    });
  }, [stats, alternativesCount, revealAnswer]);

  if (isLoading) {
    return (
      <section
        className="grid gap-6 px-4 lg:grid-cols-[minmax(0,1fr)_260px]"
        role="status"
        aria-label="Carregando estatísticas"
      >
        <div className="space-y-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-9 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
        <div className="mx-auto size-44 animate-pulse rounded-full bg-muted" />
      </section>
    );
  }

  if (isError || !stats || stats.total_answers === 0) {
    return (
      <section className="mx-4 flex flex-col items-center rounded-xl border border-dashed border-border/80 px-6 py-8 text-center">
        <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
          <BarChart3 className="size-5" />
        </span>
        <p className="mt-3 text-sm font-semibold">
          {isError ? "Não foi possível carregar as estatísticas" : "Ainda sem respostas"}
        </p>
        <p className="mt-1 max-w-xs text-xs text-muted-foreground">
          {isError
            ? "Tente de novo em instantes."
            : "Quando os estudantes responderem, você verá como cada alternativa foi marcada."}
        </p>
      </section>
    );
  }

  const correctPct = Number(stats.correct_percentage ?? 0);
  const chartData = [
    { name: "Acertos", value: stats.correct_answers, fill: COLORS.correct },
    { name: "Erros", value: stats.incorrect_answers, fill: COLORS.incorrect },
  ];

  return (
    <section className="space-y-6 px-4">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
        {/* Alternativas */}
        <div>
          <p className="mb-3 text-xs font-semibold">Como cada alternativa foi marcada</p>
          {!revealAnswer && (
            <p className="-mt-1 mb-3 text-xs text-muted-foreground">Responda a questão para ver qual é a correta.</p>
          )}
          <ul className="space-y-2">
            {rows.map((row) => (
              <li
                key={row.id}
                className={cn(
                  "relative overflow-hidden rounded-xl border px-3 py-2.5",
                  row.isCorrect ? "border-success/40" : "border-border/60",
                )}
              >
                {/* Barra de fundo */}
                <div
                  className={cn(
                    "absolute inset-y-0 left-0 transition-[width] duration-700",
                    row.isCorrect ? "bg-success/15" : "bg-muted/70",
                  )}
                  style={{ width: `${row.percentage}%` }}
                />
                <div className="relative flex items-center gap-3">
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold",
                      row.isCorrect
                        ? "bg-success text-success-foreground"
                        : "bg-background text-muted-foreground ring-1 ring-border",
                    )}
                  >
                    {row.isCorrect ? <Check className="size-4" /> : letter(row.id)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs">
                    {row.isCorrect ? (
                      <span className="font-semibold text-success">Alternativa {letter(row.id)} · correta</span>
                    ) : (
                      <span className="text-muted-foreground">Alternativa {letter(row.id)}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums">
                    <span className="font-semibold">{pct(row.percentage)}</span>
                    <span className="ml-1 text-muted-foreground">({row.count})</span>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Distribuição */}
        <div className="flex flex-col items-center border-t border-border/60 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div className="mb-6 grid w-full grid-cols-2 gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
                <Users className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-lg font-semibold leading-none tabular-nums">
                  {stats.total_answers.toLocaleString("pt-BR")}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stats.total_answers === 1 ? "resposta" : "respostas"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-xl",
                  correctPct >= 70
                    ? "bg-success/10 text-success"
                    : correctPct >= 40
                      ? "bg-warning/10 text-warning-strong"
                      : "bg-destructive/10 text-destructive",
                )}
              >
                <Target className="size-4" />
              </span>
              <div className="min-w-0 mt-5">
                <p className="text-lg font-semibold leading-none tabular-nums">{pct(correctPct)}</p>
                <p className="mt-1 text-xs text-muted-foreground">de acerto</p>
              </div>
            </div>
          </div>

          <div className="relative size-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="72%"
                  outerRadius="100%"
                  paddingAngle={stats.correct_answers && stats.incorrect_answers ? 2 : 0}
                  cornerRadius={4}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                >
                  {chartData.map((item) => (
                    <Cell key={item.name} fill={item.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-semibold tabular-nums">
                {stats.correct_answers.toLocaleString("pt-BR")}
              </span>
              <span className="text-xs text-muted-foreground">
                de {stats.total_answers.toLocaleString("pt-BR")} acertaram
              </span>
            </div>
          </div>

          <div className="mt-4 flex justify-center gap-6 text-xs text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-success" />
              Acertos <strong className="text-foreground">{pct(correctPct)}</strong>
            </span>
            <span className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-destructive" />
              Erros <strong className="text-foreground">{pct(Number(stats.incorrect_percentage ?? 0))}</strong>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
