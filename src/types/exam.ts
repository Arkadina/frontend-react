import type { Question } from ".";
import { InstitutionList } from "@/constants/institutions";

export type UUID = string;

export type InstitutionKey = keyof typeof InstitutionList;

export type ExamsSeriesType = {
  id: UUID;
  title: string | null;
  institution: InstitutionKey | null;
  type: string | null;
  year: number | null;
  has_essay: boolean | null;
  stage: string | null;
  created_at: string;
  subjects: string[];
};

export type ExamSeriesWithExamsType = ExamsSeriesType & {
  exams: ExamType[] | null;
};

export type ExamType = {
  id: UUID;
  title: string;
  stage: string | null;
  duration_time: number | null;
  institution: InstitutionKey;
  year: number;
  total_questions: number;
  subjects?: string[] | null;
  options: string[] | null;
  type: string;
  has_essay?: boolean | null;
  is_private: boolean | null;
  exam_series_id: UUID | null;
};

export type ExamTypeWithSeries = ExamType & {
  series: ExamSeriesType | null;
};

export type ExamExtendedType = ExamType & {
  questions: Question[];
};

export type ExamSeriesType = {
  id: UUID;
  title: string | null;
  institution: InstitutionKey | null;
  type: string | null;
  year: number | null;
  created_at: string;
  has_essay: boolean | null;
  subjects: string[];
  stage: string | null;
  exams?: ExamType[] | null;
  options?: string[] | null;
};

export type ExamAttemptType = {
  id: UUID;
  created_at: string;
  exam_id: UUID;
  user_id: UUID;
  status: ExamAttemptTypeStatus;
  duration_time: number;
};

export type ExamAttemptExtendedType = ExamAttemptType & {
  title: string;
  year: number;
  stage?: number;
  institution: InstitutionKey;
  total_questions: number;
  subjects: string[];
  correct_answers: number;
  answered_questions: number;
  accuracy: number;
};

export const ExamAttemptTypeStatus = {
  NOT_STARTED: 0,
  IN_PROGRESS: 1,
  PAUSED: 2,
  FINISHED: 3,
} as const;
export type ExamAttemptTypeStatus = (typeof ExamAttemptTypeStatus)[keyof typeof ExamAttemptTypeStatus];

export const ExamAttemptStatusLabel: Record<ExamAttemptTypeStatus, string> = {
  [ExamAttemptTypeStatus.NOT_STARTED]: "Não iniciado",
  [ExamAttemptTypeStatus.IN_PROGRESS]: "Em andamento",
  [ExamAttemptTypeStatus.PAUSED]: "Pausado",
  [ExamAttemptTypeStatus.FINISHED]: "Finalizado",
};
