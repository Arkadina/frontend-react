export type EssayOrigin = "vestibular" | "concurso";

/** Como a redação é corrigida pela IA: ENEM (5 competências, 0 a 1000) ou critérios gerais. */
export type EssayGrading = "enem" | "geral";

export type Essay = {
  id: string;
  title: string;
  institution: string;
  year: number;
  description: string;
  texts: string[];
  origin?: EssayOrigin | null;
  category?: string;
  type?: string;
  grading?: EssayGrading | null;
};
