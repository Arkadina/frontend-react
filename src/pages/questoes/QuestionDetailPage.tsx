import { useQuery } from "@tanstack/react-query";
import { SearchX } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import PageHeader from "@/components/shared/PageHeader";
import { buttonVariants } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";
import { QuestionContainer } from "@/pages/questoes/components/QuestionContainer";
import { QuestionSkeleton } from "@/pages/questoes/components/QuestionSkeleton";
import type { Question } from "@/types";
import { createClient } from "@/utils/supabase/client";

export default function QuestionDetailPage() {
  const { id } = useParams<{ id: string }>();
  usePageTitle(`Questão ${id}`);

  const {
    data: question,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["question", id],
    queryFn: async () => {
      const questionId = Number(id);
      if (!Number.isInteger(questionId)) return null;
      const { data, error } = await createClient().from("questions").select().eq("id", questionId).maybeSingle();
      if (error) throw error;
      return data as Question | null;
    },
  });

  return (
    <div className="w-full pb-12">
      <PageHeader
        breadcrumb={[{ label: "Questões", href: "/questoes" }, { label: `Q${id}` }]}
        title={`Questão ${id}`}
      />
      <div className="page-container">
        {isLoading ? (
          <QuestionSkeleton />
        ) : question ? (
          <QuestionContainer key={question.id} question={question} index={0} />
        ) : (
          <div className="rounded-xl border border-dashed border-border px-6 py-12 text-center">
            <SearchX className="mx-auto size-6 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium text-foreground">
              {isError ? "Não foi possível carregar a questão." : "Questão não encontrada."}
            </p>
            {isError ? (
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-2 text-sm font-medium text-primary-soft-foreground hover:underline"
              >
                Tentar de novo
              </button>
            ) : (
              <Link to="/questoes" className={buttonVariants({ variant: "outline", className: "mt-4" })}>
                Ver todas as questões
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
