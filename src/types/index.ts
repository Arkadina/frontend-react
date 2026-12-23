import type { Tables } from "@/types/database.types";
import type { UUID } from "@/types/exam";

export type UserList = {
  id: string;
  name: string;
  icon: string | null;
  user_id: string;
  created_at: string;
  updated_at: string | null;
  private: boolean;
  status: number | null;
  tag: string;
};

/**
 * Linha da tabela `questions` com os campos que o app trata como obrigatórios já estreitados.
 * Como é um subtipo da linha do banco, dá para converter com `data as Question`.
 */
export type Question = Omit<
  Tables<"questions">,
  | "title"
  | "correct_answer"
  | "alternatives"
  | "type"
  | "difficulty"
  | "created_at"
  | "content"
  | "is_invalid"
  | "origin"
> & {
  title: string;
  correct_answer: number;
  alternatives: string[];
  type: "objective" | "dissertative";
  difficulty: string;
  created_at: string;
  content: string;
  is_invalid: boolean;
  origin: "vestibular" | "concurso";
  /** Presente apenas quando a questão vem da view `user_unanswered_questions`. */
  is_answered?: boolean | null;
};

export type QuestionsAnswer = {
  id: number;
  created_at: string;
  updated_at: string | null;
  question_id: number;
  answer: number | null;
  is_correct: boolean | null;
  user_id: UUID;
  list_id: UUID;
  is_answered: boolean | null;
};

export type QuestionsAnswerWithQuestion = QuestionsAnswer & {
  question: Question;
};

export type ListsAnswers = {
  id: number;
  created_at: string;
  updated_at: string | null;
  user_id: UUID;
  question_id: number;
  list_id: UUID;
  answer: number | null;
  is_correct: boolean | null;
  is_answered: boolean | null;
  answer_text: string | null;
  model_answer: string | null;
  model_score: string | null;
};

export type UserListWithQuestions = UserList & {
  lists_answers: ListsAnswers[] | [];
};

export type UserListWithQuestionsAnswered = UserListWithQuestions;

export interface User extends UsersPrivate {
  id: string;
  email: string;
  username: string;
  created_at: string;
  avatar_url: string;
  banner_url?: string;
  lists?: UserList[];
  description?: string;
}

export interface UsersPrivate {
  id: string;
  plan_type: "free" | "premium" | "complete";
  is_verified: boolean;
  is_email_verified: boolean;
  provider: string;
  points: number;
  complete: boolean;
  role: "admin" | null;
  cpf?: string | null;
}
