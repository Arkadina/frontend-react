import type { ExamQuestionAnswer } from "@/pages/simulados/ExamResultPage";

/** Result of a single question, normalized for statistics. */
export type QuestionOutcome = "correct" | "wrong" | "blank" | "pending";

export type Dimension = "subject" | "category" | "sub_category";

export type GroupStats = {
  key: string;
  label: string;
  /** Parent label (subject for categories, category for subcategories). */
  parent: string | null;
  total: number;
  correct: number;
  wrong: number;
  blank: number;
  pending: number;
  /** Questions that already have a verdict (total - pending). */
  graded: number;
  /** correct / graded, 0–100. null when nothing is graded yet. */
  accuracy: number | null;
  /** Accuracy minus the overall exam accuracy, in percentage points. */
  delta: number | null;
  /** Wilson 95% interval for the accuracy, 0–100. */
  ci: [number, number] | null;
  /** Misses = wrong + blank. */
  misses: number;
  /** Seconds spent on all questions of the group, when timing data exists. */
  totalTime: number | null;
  /** totalTime / total questions (questions with no recorded time count as 0s). */
  avgTime: number | null;
  /** Question indexes (in the answers array) that belong to this group. */
  indexes: number[];
};

export type OverallStats = {
  total: number;
  correct: number;
  wrong: number;
  blank: number;
  pending: number;
  graded: number;
  accuracy: number;
  ci: [number, number] | null;
  totalTime: number | null;
  avgTime: number | null;
  avgTimeCorrect: number | null;
  avgTimeWrong: number | null;
  longestStreak: number;
};

export function getOutcome(q: ExamQuestionAnswer): QuestionOutcome {
  if (!q.is_answered) return "blank";
  if (q.type === "dissertative" && q.model_score == null) return "pending";
  return q.is_correct ? "correct" : "wrong";
}

/** Wilson score interval: honest bounds for small samples (n of 2–10 is common here). */
export function wilson(successes: number, n: number, z = 1.96): [number, number] | null {
  if (n <= 0) return null;
  const p = successes / n;
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
  return [Math.max(0, center - half) * 100, Math.min(1, center + half) * 100];
}

/** Seconds spent on a question; 0 when nothing was recorded. */
function timeOf(q: ExamQuestionAnswer): number {
  const t = Number(q.duration_time);
  return Number.isFinite(t) && t > 0 ? t : 0;
}

function sum(values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}

/** Total and mean over every question, or nulls if no question has any recorded time. */
function timeStats(times: number[]): { total: number | null; avg: number | null } {
  const total = sum(times);
  if (!times.length || total === 0) return { total: null, avg: null };
  return { total, avg: total / times.length };
}

export function computeOverall(answers: ExamQuestionAnswer[]): OverallStats {
  let correct = 0;
  let wrong = 0;
  let blank = 0;
  let pending = 0;
  let streak = 0;
  let longestStreak = 0;
  const times: number[] = [];
  const timesCorrect: number[] = [];
  const timesWrong: number[] = [];

  for (const q of answers) {
    const outcome = getOutcome(q);
    const t = timeOf(q);
    times.push(t);

    if (outcome === "correct") {
      correct++;
      streak++;
      longestStreak = Math.max(longestStreak, streak);
      timesCorrect.push(t);
    } else {
      if (outcome !== "pending") streak = 0;
      if (outcome === "wrong") {
        wrong++;
        timesWrong.push(t);
      }
      if (outcome === "blank") blank++;
      if (outcome === "pending") pending++;
    }
  }

  const graded = answers.length - pending;

  return {
    total: answers.length,
    correct,
    wrong,
    blank,
    pending,
    graded,
    accuracy: graded ? (correct / graded) * 100 : 0,
    ci: wilson(correct, graded),
    totalTime: timeStats(times).total,
    avgTime: timeStats(times).avg,
    avgTimeCorrect: timeStats(timesCorrect).avg,
    avgTimeWrong: timeStats(timesWrong).avg,
    longestStreak,
  };
}

export function computeGroups(
  answers: ExamQuestionAnswer[],
  dimension: Dimension,
  overallAccuracy: number,
): GroupStats[] {
  const map = new Map<string, GroupStats & { times: number[] }>();

  answers.forEach((q, index) => {
    const raw = q[dimension];
    const label = raw && String(raw).trim() ? String(raw) : "Sem classificação";
    const parent = dimension === "subject" ? null : dimension === "category" ? q.subject : (q.category ?? q.subject);
    const key = dimension === "subject" ? label : `${parent ?? ""}::${label}`;

    let g = map.get(key);
    if (!g) {
      g = {
        key,
        label,
        parent,
        total: 0,
        correct: 0,
        wrong: 0,
        blank: 0,
        pending: 0,
        graded: 0,
        accuracy: null,
        delta: null,
        ci: null,
        misses: 0,
        totalTime: null,
        avgTime: null,
        indexes: [],
        times: [],
      };
      map.set(key, g);
    }

    const outcome = getOutcome(q);
    g.total++;
    g[outcome]++;
    g.indexes.push(index);
    g.times.push(timeOf(q));
  });

  return Array.from(map.values()).map(({ times, ...g }) => {
    const graded = g.total - g.pending;
    const accuracy = graded ? (g.correct / graded) * 100 : null;
    return {
      ...g,
      graded,
      accuracy,
      delta: accuracy == null ? null : accuracy - overallAccuracy,
      ci: wilson(g.correct, graded),
      misses: g.wrong + g.blank,
      totalTime: timeStats(times).total,
      avgTime: timeStats(times).avg,
    };
  });
}

export type SortKey = "misses" | "accuracy" | "total";

export function sortGroups(groups: GroupStats[], sort: SortKey): GroupStats[] {
  const acc = (g: GroupStats) => g.accuracy ?? 101;
  return [...groups].sort((a, b) => {
    if (sort === "misses") return b.misses - a.misses || acc(a) - acc(b) || b.total - a.total;
    if (sort === "accuracy") return acc(a) - acc(b) || b.total - a.total;
    return b.total - a.total || acc(a) - acc(b);
  });
}

/** Groups to review first: most misses, then lowest accuracy. Only groups with at least one miss. */
export function weakest(groups: GroupStats[], limit = 5): GroupStats[] {
  return sortGroups(
    groups.filter((g) => g.misses > 0),
    "misses",
  ).slice(0, limit);
}

/** Strongest groups: highest accuracy, more questions breaking ties. Only groups with at least one hit. */
export function strongest(groups: GroupStats[], limit = 5): GroupStats[] {
  return [...groups]
    .filter((g) => g.correct > 0 && g.accuracy != null)
    .sort((a, b) => b.accuracy! - a.accuracy! || b.correct - a.correct || b.total - a.total)
    .slice(0, limit);
}

export function formatPct(value: number | null, digits = 0): string {
  if (value == null) return "—";
  return `${value.toFixed(digits).replace(".", ",")}%`;
}

export function formatPp(value: number | null): string {
  if (value == null) return "—";
  const rounded = Math.round(value);
  if (rounded === 0) return "±0 p.p.";
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)} p.p.`;
}

export function formatSeconds(seconds: number | null): string {
  if (seconds == null) return "—";
  const s = Math.round(seconds);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rest = s % 60;
  if (m < 60) return rest ? `${m}min ${rest}s` : `${m}min`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}min`;
}

/** Status colors (fixed, reserved for result state). Always paired with a label/icon. */
export const OUTCOME_META: Record<QuestionOutcome, { label: string; bar: string; dot: string }> = {
  correct: { label: "Acertos", bar: "bg-success", dot: "bg-success" },
  wrong: { label: "Erros", bar: "bg-[#dc3c3d]", dot: "bg-[#dc3c3d]" },
  blank: { label: "Em branco", bar: "bg-muted-foreground/40", dot: "bg-muted-foreground/40" },
  pending: { label: "Pendentes", bar: "bg-warning", dot: "bg-warning" },
};
