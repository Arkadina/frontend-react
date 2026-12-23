import type { UserListWithQuestionsAnswered } from "@/types";

export type ListStatus = "not_started" | "in_progress" | "completed";

export function getListProgress(list: UserListWithQuestionsAnswered) {
  const answers = list.lists_answers ?? [];
  const total = answers.length;
  const answered = answers.filter((q) => q.is_answered).length;
  const correct = answers.filter((q) => q.is_correct).length;

  let status: ListStatus = "not_started";
  if (total > 0 && answered === total) status = "completed";
  else if (answered > 0) status = "in_progress";

  return {
    total,
    answered,
    correct,
    percent: total > 0 ? Math.round((answered / total) * 100) : 0,
    status,
  };
}
