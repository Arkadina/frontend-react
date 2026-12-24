import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FileQuestion, Search, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { QuestionContainer } from "@/pages/questoes/components/QuestionContainer";
import { createClient } from "@/utils/supabase/client";
import ListHeader from "@/pages/listas/components/ListHeader";
import ListStats from "@/pages/listas/components/ListStats";
import GenerateListDialog from "@/pages/questoes/components/GenerateListDialog";

import { usePageTitle } from "@/hooks/usePageTitle";
import type { QuestionsAnswerWithQuestion, UserList } from "@/types";

export default function ListIdPage() {
  const supabase = createClient();
  const { id } = useParams() as { id: string };
  const navigate = useNavigate();

  // TODO: permitir que o usuário escolha mostrar as questões já respondidas com o gabarito.

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [questionsAnswers, setQuestionsAnswers] = useState<QuestionsAnswerWithQuestion[]>([]);
  const [list, setList] = useState<UserList | null>(null);
  const [hasError, setHasError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  async function getList(listId: string) {
    const { data, error } = await supabase.from("lists").select("*").eq("id", listId).single();

    if (error) throw error;
    return data as UserList;
  }

  async function getQuestionsAnswers(listId: string) {
    const { data, error } = await supabase
      .from("lists_answers")
      .select("*, question:questions(*)")
      .eq("list_id", listId)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

    if (error) throw error;

    // A questão vem nula quando foi apagada ou não está mais visível: sem ela não há o que mostrar.
    return (data as QuestionsAnswerWithQuestion[]).filter((questionAnswer) => questionAnswer.question);
  }

  useEffect(() => {
    // Ao trocar de lista, a resposta da anterior é ignorada.
    let ignore = false;

    (async () => {
      setIsLoading(true);
      setHasError(false);
      try {
        const [listData, questionsAnswersData] = await Promise.all([getList(id), getQuestionsAnswers(id)]);
        if (ignore) return;
        // TODO: o created_at de lists_answers é sobrescrito pelo de questions no join.
        setList(listData);
        setQuestionsAnswers(questionsAnswersData);
      } catch (error) {
        if (ignore) return;
        console.error("Erro ao buscar lista:", error);
        setHasError(true);
      }
      setIsLoading(false);
    })();

    return () => {
      ignore = true;
    };
  }, [id, attempt]);

  const totalQuestions = questionsAnswers.length;
  const totalAnswered = questionsAnswers.filter((questionAnswer) => questionAnswer.is_answered).length;
  usePageTitle(list?.name ?? "Lista");
  const isCompleted = totalQuestions > 0 && totalQuestions === totalAnswered;

  if (hasError && !isLoading) {
    return (
      <main className="page-container py-16 text-center">
        <h1 className="text-lg font-semibold">Não foi possível abrir esta lista</h1>
        <p className="mt-2 text-sm text-muted-foreground">Ela pode ter sido apagada, ou houve uma falha na conexão.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="outline" onClick={() => navigate("/listas")}>
            Minhas listas
          </Button>
          <Button onClick={() => setAttempt((value) => value + 1)}>Tentar de novo</Button>
        </div>
      </main>
    );
  }

  return (
    <main className="w-full pb-12">
      {isLoading ? (
        <ListPageSkeleton />
      ) : list !== null ? (
        <ListHeader
          list={list}
          isCompleted={isCompleted}
          totalQuestions={totalQuestions}
          onRenamed={(name) => setList({ ...list, name })}
        />
      ) : null}
      <div className="page-container flex flex-col gap-4">
        {!isLoading && <ListStats questionsAnswers={questionsAnswers} list={list} />}
        {isLoading && <ListStatsSkeleton />}
        {questionsAnswers.length === 0 && !isLoading && <EmptyQuestionsState />}
        <ul className="flex flex-col gap-4">
          {questionsAnswers.map((questionAnswer, index) => (
            <li key={questionAnswer.id} className="w-full min-w-0">
              <QuestionContainer
                question={questionAnswer.question}
                list={list}
                index={index}
                questionAnswer={questionAnswer}
                isAnswered={!!questionAnswer.is_answered}
              />
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

function ListPageSkeleton() {
  return (
    <div className="page-container py-6" aria-label="Carregando lista" role="status">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
          <div className="min-w-0 space-y-2">
            <Skeleton className="h-5 w-40 sm:w-56" />
            <Skeleton className="h-3 w-64 max-w-full" />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Skeleton className="hidden h-9 w-28 rounded-lg sm:block" />
          <Skeleton className="h-9 w-9 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

function ListStatsSkeleton() {
  return (
    <div className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-4 sm:px-5">
      <div className="flex items-center gap-3">
        <Skeleton className="h-9 w-9 rounded-lg" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <Skeleton className="h-4 w-4 rounded-full" />
    </div>
  );
}

export function EmptyQuestionsState() {
  const navigate = useNavigate();

  return (
    <div className="flex w-full flex-col items-center px-8 py-12 rounded-xl border border-border bg-card">
      {/* Icon */}
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
        <FileQuestion className="h-7 w-7 stroke-[1.8]" />
      </div>

      {/* Content */}
      <div className="max-w-md text-center">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">Sua lista ainda não possui questões</h2>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Para começar seus estudos, adicione questões manualmente da base ou gere uma lista automaticamente.
        </p>
      </div>

      {/* Actions */}
      <div className="mt-8 flex w-full max-w-xl gap-3 sm:flex-row flex-col">
        <Button
          variant="outline"
          onClick={() => navigate("/questoes")}
          className="h-auto flex-1 justify-start rounded-xl border-border px-4 py-4"
        >
          <Search className="mr-3 h-5 w-5 text-muted-foreground" />

          <div className="text-left">
            <p className="font-medium">Buscar questões</p>
            <p className="text-xs text-muted-foreground">Escolha manualmente da base.</p>
          </div>
        </Button>

        <GenerateListDialog>
          <Button className="h-auto flex-1 justify-start rounded-xl bg-primary px-4 py-4 hover:bg-primary/90">
            <Sparkles className="mr-3 h-5 w-5" />

            <div className="text-left">
              <p className="font-medium">Gerar lista</p>
              <p className="text-xs text-primary-foreground/80">A gente escolhe as questões</p>
            </div>
          </Button>
        </GenerateListDialog>
      </div>
    </div>
  );
}
