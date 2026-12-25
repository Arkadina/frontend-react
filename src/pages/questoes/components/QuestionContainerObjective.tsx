import { usePlansDialog } from "@/stores/plansDialog";
import contentStyle from "@/pages/questoes/components/styles.module.css";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MathJax } from "better-react-mathjax";
import { marked } from "marked";
import DOMPurify from "dompurify";

import QuestionFooter from "@/pages/questoes/components/footer/QuestionFooter";
import QuestionHeader from "@/pages/questoes/components/QuestionHeader";
import QuestionAlternatives from "@/pages/questoes/components/QuestionAlternatives";
import QuestionFeedback from "@/pages/questoes/components/QuestionFeedback";

import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { createClient } from "@/utils/supabase/client";
import { isDailyLimitError, useQuestionProgress, useRefreshQuestionProgress } from "@/hooks/user/useQuestionProgress";
import { useCollectXp } from "@/hooks/user/useXp";
import { useUserStore } from "@/providers/UserStoreProvider";
import EditContentQuestion from "@/pages/questoes/components/edit/EditContentQuestion";
import EditAlternativesQuestion from "@/pages/questoes/components/edit/EditAlternativesQuestion";
import EditQuestionProperties from "@/pages/questoes/components/edit/EditQuestionProperties";

import type { Question, UserList } from "@/types";
import type { XpGain } from "@/utils/xp";

type QuestionContainerProps = {
  question: Question;
  index?: number;
  list?: UserList | null;
  isAnswered?: boolean;
  answeredAlternative?: number | null;
  questionAnswer?: any | null;
};

export const QuestionContainerObjective = ({
  question,
  index,
  list,
  isAnswered,
  answeredAlternative,
}: QuestionContainerProps) => {
  const user = useUserStore((state) => state.user);
  const navigate = useNavigate();
  const content = useMemo(() => marked(question.content), [question.content]);
  const sanitizedHtml = useMemo(() => ({ __html: DOMPurify.sanitize(content as string) }), [content]);
  const [isEditing, setIsEditing] = useState<boolean>(false);

  const [selectedAlternative, setSelectedAlternative] = useState<number | null>(answeredAlternative ?? null);

  const [isCorrectAnswer, setIsCorrectAnswer] = useState<boolean | null>(
    answeredAlternative != null ? answeredAlternative === question.correct_answer : null,
  );

  useEffect(() => {
    setSelectedAlternative(answeredAlternative ?? null);

    setIsCorrectAnswer(answeredAlternative != null ? answeredAlternative === question.correct_answer : null);
  }, [answeredAlternative, question.id, question.correct_answer]);

  const supabase = createClient();
  const listId = list?.id ?? null;

  const { limitReached, progress } = useQuestionProgress();
  const refreshProgress = useRefreshQuestionProgress();
  const collectXp = useCollectXp();
  const [xpGained, setXpGained] = useState<XpGain[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const showLimitToast = useCallback(() => {
    toast.error(`Você chegou ao limite de ${progress?.dailyLimit ?? 20} questões por dia do plano Free.`, {
      description: "Volte amanhã ou faça upgrade para responder sem limite.",
      action: { label: "Ver planos", onClick: () => usePlansDialog.getState().openPlans("plans") },
    });
  }, [progress?.dailyLimit, navigate]);

  const handleSubmitAnswer = useCallback(async () => {
    if (selectedAlternative === null || !user?.id || isSaving) return;
    if (limitReached) {
      showLimitToast();
      return;
    }

    const isCorrect = selectedAlternative === question.correct_answer;
    const answerData = {
      question_id: question.id,
      answer: selectedAlternative,
      user_id: user.id,
      is_correct: isCorrect,
      is_answered: true,
      updated_at: new Date().toISOString(),
    };

    // TODO: mover para o backend
    setIsSaving(true);
    setXpGained([]);
    const { error } =
      listId === null
        ? await supabase.from("questions_answer").upsert(answerData, { onConflict: "user_id,question_id" })
        : await supabase
            .from("lists_answers")
            .upsert({ ...answerData, list_id: listId }, { onConflict: "user_id,question_id,list_id" });
    setIsSaving(false);

    // O limite é conferido no banco: só mostra o resultado se a resposta foi aceita.
    if (isDailyLimitError(error)) {
      refreshProgress();
      showLimitToast();
      return;
    }
    if (error) console.error("Erro ao salvar resposta:", error);

    setIsCorrectAnswer(isCorrect);
    refreshProgress();
    setXpGained(await collectXp());
  }, [
    selectedAlternative,
    question.correct_answer,
    question.id,
    user?.id,
    listId,
    supabase,
    isSaving,
    limitReached,
    showLimitToast,
    refreshProgress,
    collectXp,
  ]);

  return (
    <article className="w-full overflow-hidden rounded-xl border border-border bg-card">
      {/* Header */}
      <QuestionHeader question={question} index={index} setIsEditing={setIsEditing} isEditing={isEditing} />
      {/* Content */}
      <div className="px-4 py-4 sm:px-6">
        {isEditing && (
          <EditContentQuestion
            content={content}
            question={question}
            isEditing={isEditing}
            setIsEditing={setIsEditing}
          />
        )}
        {!isEditing && (
          <MathJax>
            <div className={contentStyle.content} dangerouslySetInnerHTML={sanitizedHtml} key={question.id} />
          </MathJax>
        )}

        {/* Alternatives */}
        {!isEditing && (
          <QuestionAlternatives
            question={question}
            selectedAlternative={selectedAlternative}
            setSelectedAlternative={setSelectedAlternative}
            isCorrectAnswer={isCorrectAnswer}
            correctAnswer={question.correct_answer}
            showIfAnswered={answeredAlternative != null}
          />
        )}

        {isEditing && <EditQuestionProperties question={question} />}
        {isEditing && <EditAlternativesQuestion question={question} />}

        {answeredAlternative == null && (
          <QuestionFeedback
            handleSubmitAnswer={handleSubmitAnswer}
            isSubmitting={isSaving}
            isCorrectAnswer={isCorrectAnswer}
            correctAnswer={question.correct_answer}
            isAnswered={isAnswered}
            xpGained={xpGained}
          />
        )}
      </div>

      {/* Footer */}
      <QuestionFooter
        questionId={question.id}
        alternativesCount={question.alternatives?.length}
        revealAnswer={answeredAlternative != null || isCorrectAnswer !== null}
      />
    </article>
  );
};
