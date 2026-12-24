import { useEffect, useMemo, useState } from "react";
import { BookOpen, Check, Clock3, LineChart, Loader2 } from "lucide-react";

import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";
import { type ExamAttemptExtendedType, ExamAttemptTypeStatus, type ExamSeriesType, type ExamType } from "@/types/exam";

import LastExamsContainer from "@/pages/simulados/components/LastExamsContainer";
import ExamCard from "@/pages/simulados/components/ExamCard";
import ContinueExamSection from "@/pages/simulados/components/ContinueExamSection";
import FilterSelect from "@/components/shared/FilterSelect";
import FilterEmptyState from "@/components/shared/FilterEmptyState";
import SummaryStats, { type SummaryStat } from "@/components/shared/SummaryStats";
import PageHeader from "@/components/shared/PageHeader";
import SearchField from "@/components/shared/SearchField";
import SectionTabs from "@/components/shared/SectionTabs";
import { usePageTitle } from "@/hooks/usePageTitle";
import { formatNumber } from "@/utils/format";

type ExamAttemptStat = {
  status: number;
  accuracy: number;
};

type Tab = "explore" | "inProgress" | "finished";
type ExamTypeFilter = "all" | "objective" | "discursive";
type ExamSort = "recent" | "oldest" | "questions" | "duration";

export default function ExamsPage() {
  usePageTitle("Simulados");
  const user = useUserStore((state) => state.user);
  const [examSeries, setExamSeries] = useState<ExamSeriesType[] | null>(null);
  const [userExamAttempts, setUserExamAttempts] = useState<ExamAttemptExtendedType[] | null>(null);
  const [examAttemptStats, setExamAttemptStats] = useState<ExamAttemptStat[] | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState<ExamTypeFilter>("all");
  const [sortOrder, setSortOrder] = useState<ExamSort>("recent");
  const [activeTab, setActiveTab] = useState<Tab>("explore");

  const supabase = createClient();

  const examDetailsById = useMemo(() => {
    const examDetails = new Map<string, { series: ExamSeriesType; exam: ExamType }>();
    for (const series of examSeries ?? []) {
      for (const exam of series.exams ?? []) {
        examDetails.set(exam.id, { series, exam });
      }
    }
    return examDetails;
  }, [examSeries]);

  const subjects = useMemo(
    () =>
      Array.from(
        new Set(
          (examSeries ?? []).flatMap((series) => [
            ...(series.subjects ?? []),
            ...(series.exams ?? []).flatMap((exam) => exam.subjects ?? []),
          ]),
        ),
      ).sort((a, b) => a.localeCompare(b, "pt-BR")),
    [examSeries],
  );

  const filteredData = useMemo(() => {
    const search = inputValue.toLowerCase().trim();

    return (examSeries ?? [])
      .filter((series) => {
        // Série sem prova não vira cartão, então também não entra na contagem nem nos anos.
        if (!series.exams?.length) return false;
        const firstExam = series.exams?.[0];
        const seriesMatch = series.title?.toLowerCase().includes(search);
        const examMatch = series.exams?.some(
          (exam) =>
            exam.title?.toLowerCase().includes(search) ||
            exam.subjects?.some((subject) => subject.toLowerCase().includes(search)),
        );
        const hasSubject =
          subjectFilter === "all" ||
          series.subjects?.includes(subjectFilter) ||
          series.exams?.some((exam) => exam.subjects?.includes(subjectFilter));

        return (
          (!search || seriesMatch || examMatch) &&
          hasSubject &&
          matchesExamType(series.type ?? firstExam?.type, typeFilter)
        );
      })
      .sort((a, b) => compareSeries(a, b, sortOrder));
  }, [examSeries, inputValue, subjectFilter, typeFilter, sortOrder]);

  const seriesGroups = useMemo(() => groupByYear(filteredData, sortOrder), [filteredData, sortOrder]);

  useEffect(() => {
    if (!user || examSeries !== null) return;

    const fetchData = async () => {
      const [
        { data: seriesData, error: seriesError },
        { data: examsAttemptsData, error: examsAttemptsError },
        { data: examAttemptStatsData, error: examAttemptStatsError },
      ] = await Promise.all([
        supabase.from("exams_series").select("*, exams (*)").eq("is_visible", true).order("year", { ascending: false }),
        supabase.rpc("get_exam_attempts", { p_user_id: user.id, p_offset: 0, p_limit: 10 }),
        supabase.from("exams_attempts").select("status, accuracy").eq("user_id", user.id),
      ]);

      if (seriesError) {
        console.error("Erro ao buscar séries de simulados:", seriesError);
        setExamSeries([]);
      } else {
        setExamSeries((seriesData ?? []) as ExamSeriesType[]);
      }

      if (examsAttemptsError) {
        console.error("Erro ao buscar tentativas:", examsAttemptsError);
        setUserExamAttempts([]);
      } else {
        // A RPC devolve `status` como texto; os componentes comparam com `==` ou `Number()`.
        setUserExamAttempts((examsAttemptsData ?? []) as unknown as ExamAttemptExtendedType[]);
      }

      if (examAttemptStatsError) {
        console.error("Erro ao buscar estatísticas dos simulados:", examAttemptStatsError);
        setExamAttemptStats(null);
      } else {
        setExamAttemptStats((examAttemptStatsData ?? []) as ExamAttemptStat[]);
      }
    };

    fetchData();
  }, [user, examSeries, supabase]);

  const filteredUserExamAttempts = useMemo(() => {
    const search = inputValue.toLowerCase().trim();

    return (userExamAttempts ?? [])
      .filter((attempt) => {
        const details = examDetailsById.get(attempt.exam_id);
        const series = details?.series;
        const exam = details?.exam;
        const searchMatches =
          !search ||
          attempt.title?.toLowerCase().includes(search) ||
          series?.title?.toLowerCase().includes(search) ||
          attempt.subjects?.some((subject) => subject.toLowerCase().includes(search)) ||
          series?.subjects?.some((subject) => subject.toLowerCase().includes(search)) ||
          exam?.subjects?.some((subject) => subject.toLowerCase().includes(search));
        const hasSubject =
          subjectFilter === "all" ||
          attempt.subjects?.includes(subjectFilter) ||
          series?.subjects?.includes(subjectFilter) ||
          exam?.subjects?.includes(subjectFilter);
        const status = Number(attempt.status);
        const matchesTab =
          activeTab === "explore" ||
          (activeTab === "finished"
            ? status === ExamAttemptTypeStatus.FINISHED
            : status !== ExamAttemptTypeStatus.FINISHED);

        return searchMatches && hasSubject && matchesExamType(series?.type ?? exam?.type, typeFilter) && matchesTab;
      })
      .sort((a, b) => compareAttempts(a, b, sortOrder));
  }, [userExamAttempts, examDetailsById, inputValue, subjectFilter, typeFilter, activeTab, sortOrder]);

  const inProgressAttempts =
    examAttemptStats?.filter(({ status }) => Number(status) !== ExamAttemptTypeStatus.FINISHED) ?? [];
  const completedAttempts =
    examAttemptStats?.filter(({ status }) => Number(status) === ExamAttemptTypeStatus.FINISHED) ?? [];
  const averageAccuracy = completedAttempts.length
    ? Math.round(completedAttempts.reduce((total, attempt) => total + attempt.accuracy, 0) / completedAttempts.length)
    : null;

  const stats: SummaryStat[] = [
    {
      label: "Simulados disponíveis",
      value: examSeries === null ? "—" : formatNumber(examSeries.length),
      icon: BookOpen,
    },
    {
      label: "Em andamento",
      value: examAttemptStats === null ? "—" : formatNumber(inProgressAttempts.length),
      icon: Clock3,
    },
    {
      label: "Concluídos",
      value: examAttemptStats === null ? "—" : formatNumber(completedAttempts.length),
      icon: Check,
    },
    {
      label: "Acerto médio",
      value: averageAccuracy === null ? "—" : `${averageAccuracy}%`,
      icon: LineChart,
    },
  ];

  const nextAttempt = userExamAttempts?.find(({ status }) => Number(status) !== ExamAttemptTypeStatus.FINISHED);
  const resultCount = activeTab === "explore" ? filteredData.length : filteredUserExamAttempts.length;

  return (
    <main className="w-full pb-12">
      <PageHeader
        breadcrumb={[{ label: "Simulados" }]}
        title="Simulados"
        description="Provas completas, com tempo contado e resultado por matéria no final."
      />

      <div className="page-container flex flex-col gap-6">
        {nextAttempt && <ContinueExamSection attempt={nextAttempt} />}

        <SummaryStats label="Resumo dos simulados" stats={stats} />

        {userExamAttempts !== null && userExamAttempts.length > 0 && (
          <LastExamsContainer title="Atividade recente" examsAttempts={userExamAttempts.slice(0, 4)} />
        )}

        <section id="simulados" className="flex scroll-mt-20 flex-col gap-5">
          <SectionTabs
            ariaLabel="Seção de simulados"
            value={activeTab}
            onValueChange={setActiveTab}
            tabs={[
              { value: "explore", label: "Todos os simulados" },
              { value: "inProgress", label: "Em andamento", badge: inProgressAttempts.length },
              { value: "finished", label: "Concluídos", badge: completedAttempts.length },
            ]}
          />

          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <SearchField
              value={inputValue}
              onChange={setInputValue}
              placeholder="Buscar por prova ou matéria"
              label="Buscar simulados e tentativas"
            />

            <div className="grid grid-cols-2 gap-2 sm:flex">
              <FilterSelect
                ariaLabel="Filtrar por assunto"
                value={subjectFilter}
                onChange={setSubjectFilter}
                defaultValue="all"
                defaultLabel="Todos os assuntos"
              >
                {subjects.map((subject) => (
                  <option key={subject} value={subject}>
                    {subject}
                  </option>
                ))}
              </FilterSelect>

              <FilterSelect
                ariaLabel="Filtrar por tipo de prova"
                value={typeFilter}
                onChange={(value) => setTypeFilter(value as ExamTypeFilter)}
                defaultValue="all"
                defaultLabel="Todos os tipos"
              >
                <option value="objective">Objetivas</option>
                <option value="discursive">Dissertativas</option>
              </FilterSelect>

              <FilterSelect
                ariaLabel="Ordenar simulados e tentativas"
                value={sortOrder}
                onChange={(value) => setSortOrder(value as ExamSort)}
                defaultValue="recent"
                defaultLabel="Mais recentes"
              >
                <option value="oldest">Mais antigos</option>
                <option value="questions">Mais questões</option>
                <option value="duration">Menor duração</option>
              </FilterSelect>
            </div>
          </div>

          {(activeTab === "explore" ? examSeries : userExamAttempts) !== null && resultCount > 0 && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              <strong className="font-semibold tabular-nums text-foreground">{formatNumber(resultCount)}</strong>{" "}
              {activeTab === "explore"
                ? resultCount === 1
                  ? "simulado"
                  : "simulados"
                : resultCount === 1
                  ? "encontrado"
                  : "encontrados"}
            </p>
          )}

          {activeTab === "explore" && examSeries === null && (
            <div className="flex w-full items-center justify-center py-16">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          )}

          {activeTab === "explore" && examSeries !== null && filteredData.length === 0 && (
            <FilterEmptyState message="Tente mudar os filtros ou a busca para encontrar outros simulados." />
          )}

          {activeTab === "explore" && filteredData.length > 0 && (
            <div className="flex flex-col gap-8">
              {seriesGroups.map(({ year, series }) => (
                <section key={year ?? "all"} aria-label={year ? `Simulados de ${year}` : undefined}>
                  {year && (
                    <div className="mb-4 flex items-center gap-3">
                      <h2 className="text-sm font-semibold tabular-nums text-foreground">{year}</h2>
                      <span className="h-px flex-1 bg-border" aria-hidden />
                    </div>
                  )}
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {series.map((item) => (
                      <ExamCard key={item.id} series={item} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          {activeTab !== "explore" && userExamAttempts === null && (
            <div className="flex w-full items-center justify-center py-16">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          )}

          {activeTab !== "explore" && userExamAttempts !== null && filteredUserExamAttempts.length > 0 && (
            <LastExamsContainer examsAttempts={filteredUserExamAttempts} />
          )}

          {activeTab !== "explore" &&
            userExamAttempts !== null &&
            filteredUserExamAttempts.length === 0 &&
            (userExamAttempts.length === 0 && activeTab === "inProgress" ? (
              <LastExamsContainer examsAttempts={[]} />
            ) : (
              <FilterEmptyState message="Nenhuma tentativa corresponde aos filtros selecionados." />
            ))}
        </section>
      </div>
    </main>
  );
}

function matchesExamType(type: string | null | undefined, filter: ExamTypeFilter) {
  if (filter === "all") {
    return true;
  }

  const normalizedType = type?.toLowerCase() ?? "";
  return filter === "objective" ? normalizedType.includes("objet") : /dissert|discurs/.test(normalizedType);
}

function compareSeries(a: ExamSeriesType, b: ExamSeriesType, sortOrder: ExamSort) {
  const aExam = a.exams?.[0];
  const bExam = b.exams?.[0];

  if (sortOrder === "questions") {
    return (bExam?.total_questions ?? 0) - (aExam?.total_questions ?? 0);
  }

  if (sortOrder === "duration") {
    return (aExam?.duration_time ?? Number.POSITIVE_INFINITY) - (bExam?.duration_time ?? Number.POSITIVE_INFINITY);
  }

  const dateDifference = Date.parse(String(b.created_at)) - Date.parse(String(a.created_at));
  return sortOrder === "recent" ? dateDifference : -dateDifference;
}

/**
 * Separa os simulados por ano da prova, na direção da ordem escolhida. Por questões ou duração a lista
 * fica inteira (`year: null`): dividir por ano desmancharia a ordem.
 */
function groupByYear(seriesList: ExamSeriesType[], sortOrder: ExamSort) {
  if (sortOrder !== "recent" && sortOrder !== "oldest") return [{ year: null, series: seriesList }];

  const groups = new Map<number, ExamSeriesType[]>();
  for (const series of seriesList) {
    const year = Number(series.year) || 0;
    groups.set(year, [...(groups.get(year) ?? []), series]);
  }

  return Array.from(groups)
    .sort(([a], [b]) => {
      // Sem ano vai sempre para o fim.
      if (!a || !b) return a ? -1 : 1;
      return sortOrder === "recent" ? b - a : a - b;
    })
    .map(([year, series]) => ({ year: year ? String(year) : "Sem ano", series }));
}

function compareAttempts(a: ExamAttemptExtendedType, b: ExamAttemptExtendedType, sortOrder: ExamSort) {
  if (sortOrder === "questions") {
    return b.total_questions - a.total_questions;
  }

  if (sortOrder === "duration") {
    return a.duration_time - b.duration_time;
  }

  const dateDifference = Date.parse(String(b.created_at)) - Date.parse(String(a.created_at));
  return sortOrder === "recent" ? dateDifference : -dateDifference;
}
