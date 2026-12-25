import { plural } from "@/utils/format";

/** Tipos de ganho gravados em `xp_events.kind` (backend/supabase/sql/xp.sql). */
export type XpKind =
  | "question"
  | "question_fixed"
  | "exam"
  | "list"
  | "daily"
  | "daily_goal"
  | "essay"
  | "comment";

export type XpGain = { kind: XpKind; amount: number; meta: { correct?: boolean | null; streak?: number } };

/** Todo nível custa o mesmo. */
const XP_PER_LEVEL = 500;

/** XP total necessário para chegar a um nível. */
export const xpForLevel = (level: number) => (level - 1) * XP_PER_LEVEL;

export const levelFor = (total: number) => Math.floor(total / XP_PER_LEVEL) + 1;

export function levelProgress(total: number) {
  const current = total % XP_PER_LEVEL;
  return {
    level: levelFor(total),
    current,
    needed: XP_PER_LEVEL,
    remaining: XP_PER_LEVEL - current,
    percent: (current / XP_PER_LEVEL) * 100,
  };
}

export function xpGainLabel({ kind, meta }: Pick<XpGain, "kind" | "meta">): string {
  switch (kind) {
    case "question":
      if (meta.correct == null) return "Questão respondida";
      return meta.correct ? "Questão certa" : "Questão respondida (errada)";
    case "question_fixed":
      return "Erro corrigido";
    case "exam":
      return "Simulado concluído";
    case "list":
      return "Lista concluída";
    case "daily":
      return meta.streak && meta.streak > 1
        ? `Bônus diário (${plural(meta.streak, "dia seguido", "dias seguidos")})`
        : "Bônus diário";
    case "daily_goal":
      return "Meta diária batida";
    case "essay":
      return "Redação corrigida";
    case "comment":
      return "Comentário";
  }
}
