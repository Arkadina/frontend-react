import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { BookOpen, ChartNoAxesCombined, Clock3, FolderOpen, Grid2X2, PencilLine, type LucideIcon } from "lucide-react";

import ExamButtonGroup from "@/pages/simulados/components/detail/ExamButtonGroup";
import InstitutionLogo from "@/components/shared/InstitutionLogo";
import PageHeader from "@/components/shared/PageHeader";
import { InstitutionList } from "@/constants/institutions";
import { usePageTitle } from "@/hooks/usePageTitle";

import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";
import { formatDurationTimeInMinutes } from "@/utils/formatDurationTime";

import type { ExamAttemptExtendedType, ExamSeriesType, ExamTypeWithSeries } from "@/types/exam";

import { EmptyQuestions } from "@/pages/questoes/components/EmptyQuestions";
import ExamViewQuestionContainer from "@/pages/simulados/components/question/ExamViewQuestionContainer";

import { useInfiniteQuery } from "@tanstack/react-query";
import { QuestionSkeleton } from "@/pages/questoes/components/QuestionSkeleton";
import InfiniteScroll from "@/components/shared/InfiniteScroll";
import LastExamsContainer from "@/pages/simulados/components/LastExamsContainer";

export default function ExamIdPage() {
  const user = useUserStore((state) => state.user);
  const { id } = useParams() as { id: string };

  const [exam, setExam] = useState<ExamTypeWithSeries | null>(null);
  const [examsAttempts, setExamsAttempts] = useState<ExamAttemptExtendedType[] | null>(null);

  const supabase = createClient();

  /*
   * Busca o exam específico.
   *
   * O ID da URL é o ID do exam, não da exam_series.
   */
  useEffect(() => {
    if (!user || exam) return;

    const fetchExam = async () => {
      /*
       * Busca o exam selecionado
       */
      const { data: examData, error: examError } = await supabase.from("exams").select("*").eq("id", id).single();

      if (examError) {
        console.error("Erro ao buscar simulado:", examError);
        return;
      }

      /*
       * Busca a série à qual esse exam pertence.
       *
       * A série também carrega todos os exams
       * que representam as diferentes opções da prova.
       */
      const { data: seriesData, error: seriesError } = examData.exam_series_id
        ? await supabase.from("exams_series").select("*").eq("id", examData.exam_series_id).maybeSingle()
        : {
            data: null as ExamSeriesType | null,
            error: null,
          };

      if (seriesError) {
        console.error("Erro ao buscar série do simulado:", seriesError);
      }

      setExam({
        ...examData,
        series: seriesData,
      } as ExamTypeWithSeries);

      /*
       * Busca as tentativas do usuário.
       */
      const { data: examsAttemptsData, error: examsAttemptsError } = await supabase.rpc("get_exam_attempts", {
        p_user_id: user.id,
        p_offset: 0,
        p_limit: 10,
      });

      if (examsAttemptsError) {
        console.error("Erro ao buscar tentativas:", examsAttemptsError);

        setExamsAttempts([]);
      } else {
        // Mantém somente as tentativas deste simulado. A RPC devolve `status` como texto.
        const examAttempts = (examsAttemptsData ?? []).filter((attempt) => attempt.exam_id === id);
        setExamsAttempts(examAttempts as unknown as ExamAttemptExtendedType[]);
      }
    };

    fetchExam();
  }, [user, exam, id, supabase]);

  /*
   * Paginação das questões
   */
  const PAGE_SIZE = 3;

  async function fetchExamsQuestions({ pageParam = 0 }: { pageParam?: number }) {
    const from = pageParam * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    const {
      data: examQuestions,
      error,
      count,
    } = await supabase
      .from("exams_questions")
      .select("exam_question_number, questions (*)", { count: "exact" })
      .eq("exam_id", id)
      .order("exam_question_number", {
        ascending: true,
      })
      .range(from, to);

    if (error) {
      throw error;
    }

    return {
      data: (examQuestions ?? []).map((item) => ({
        ...item.questions,
        exam_question_number: item.exam_question_number,
      })),
      count: count ?? 0,
    };
  }

  const { isLoading, data, isFetchingNextPage, hasNextPage, fetchNextPage } = useInfiniteQuery({
    queryKey: ["questions", id],

    queryFn: ({ pageParam }) =>
      fetchExamsQuestions({
        pageParam,
      }),

    initialPageParam: 0,

    getNextPageParam: (lastPage, allPages) => {
      const loadedQuestions = allPages.reduce((total, page) => total + page.data.length, 0);
      if (loadedQuestions >= lastPage.count) {
        return undefined;
      }

      return allPages.length;
    },
  });

  const institution = exam?.series?.institution ?? exam?.institution;
  usePageTitle(exam?.title ?? "Simulado");

  const questions = useMemo(() => data?.pages.flatMap((page) => page.data) ?? [], [data]);

  return (
    <main className="w-full pb-12">
      <PageHeader
        breadcrumb={[{ label: "Simulados", href: "/simulados" }, { label: exam?.title ?? "Simulado" }]}
        title={
          exam ? (
            <span className="flex items-center gap-3">
              <InstitutionLogo institution={institution} />
              {exam.title}
            </span>
          ) : (
            <span className="block h-11 w-64 max-w-full animate-pulse rounded-lg bg-muted" />
          )
        }
        description={
          exam && [InstitutionList[institution ?? ""]?.name ?? institution, exam.year].filter(Boolean).join(" · ")
        }
      />

      <div className="page-container flex flex-col gap-8">
        {exam ? (
          <section className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(340px,1fr)]">
            <article className="rounded-xl border border-border bg-card h-full p-5 text-card-foreground sm:p-6">
              <h2 className="text-lg font-semibold tracking-tight">Sobre a prova</h2>
              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 border-b border-border pb-6">
                <ExamFact
                  icon={Grid2X2}
                  label="Questões na prova"
                  value={`${exam.total_questions.toLocaleString("pt-BR")} questões`}
                />
                <ExamFact
                  icon={Clock3}
                  label="Duração oficial"
                  value={
                    exam.duration_time
                      ? exam.duration_time % 60 === 0
                        ? `${exam.duration_time / 60}h`
                        : formatDurationTimeInMinutes(exam.duration_time)
                      : "Não informada"
                  }
                />
                <ExamFact icon={PencilLine} label="Formato" value={exam.type || "Não informado"} />
                <ExamFact icon={BookOpen} label="Etapa" value={exam.stage || "Não informada"} />
              </dl>

              <div className="mt-5 space-y-3">
                <p className="flex items-start gap-3 text-sm leading-6 text-muted-foreground">
                  <Clock3 className="mt-1 size-4 shrink-0 text-muted-foreground" />
                  <span>
                    Seu tempo é salvo automaticamente. Você pode pausar e retomar seu simulado de onde parou, quando
                    quiser.
                  </span>
                </p>

                <p className="flex items-start gap-3 text-sm leading-6 text-muted-foreground">
                  <ChartNoAxesCombined className="mt-1 size-4 shrink-0 text-muted-foreground" />
                  <span>
                    Ao finalizar, você poderá conferir seus resultados e acompanhar seu desempenho para identificar onde
                    precisa melhorar.
                  </span>
                </p>
              </div>
            </article>

            <div className="flex flex-col gap-4">
              <aside className="rounded-xl border border-border bg-card p-5 sm:p-6">
                <h2 className="text-lg font-semibold tracking-tight">Pronto para começar?</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Treine sua concentração, explore as questões e acompanhe seu resultado ao finalizar.
                </p>

                <div className="mt-6">
                  <ExamButtonGroup exam={exam} totalQuestions={questions.length} />
                </div>

                <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
                  <FolderOpen className="mt-0.5 size-4 shrink-0" />
                  <span>
                    Suas tentativas ficam salvas na sua conta para você acompanhar seu desempenho. O resultado será
                    exibido após a finalização de todas as questões.
                  </span>
                </p>
              </aside>
            </div>
          </section>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(340px,1fr)]" aria-hidden="true">
            <div className="h-80 animate-pulse rounded-xl border border-border bg-card" />
            <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
          </div>
        )}

        {/* Últimas tentativas */}
        <LastExamsContainer title="Suas tentativas" examsAttempts={examsAttempts ?? []} />

        {/* Questões */}
        <section className="flex w-full flex-col gap-4">
          <div className="w-full">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">Questões do simulado</h2>
          </div>

          {/* Loading inicial */}
          {(isLoading || !data) && (
            <div className="wrapper snippets-wrapper flex flex-col gap-4">
              {[...Array(3)].map((_, index) => (
                <div key={index} className="w-full">
                  <QuestionSkeleton />
                </div>
              ))}
            </div>
          )}

          {/* Questões */}
          {!isLoading && (
            <InfiniteScroll
              isLoadingInitial={isLoading}
              isLoadingMore={isFetchingNextPage}
              loadMore={() => hasNextPage && fetchNextPage()}
            >
              <ul className="wrapper snippets-wrapper flex flex-col gap-4">
                {questions.map((question: any, index) => (
                  <li key={question.id} className="w-full">
                    <ExamViewQuestionContainer question={question} index={index} />
                  </li>
                ))}
              </ul>

              {/* Loading da próxima página */}
              {isFetchingNextPage && (
                <div className="wrapper snippets-wrapper flex flex-col gap-4">
                  <div className="w-full">
                    <QuestionSkeleton />
                  </div>
                </div>
              )}
            </InfiniteScroll>
          )}

          {/* Nenhuma questão */}
          {data && questions.length === 0 && (
            <EmptyQuestions
              title="Nenhuma questão disponível no momento"
              description="Assim que as questões estiverem disponíveis, elas aparecerão aqui."
            />
          )}
        </section>
      </div>
    </main>
  );
}

function ExamFact({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="truncate text-sm text-muted-foreground">{label}</dt>
        <dd className="mt-1 truncate text-sm font-semibold text-foreground sm:text-base">{value}</dd>
      </div>
    </div>
  );
}
