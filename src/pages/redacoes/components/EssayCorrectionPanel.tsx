import { usePlansDialog } from "@/stores/plansDialog";
import { useEffect, useMemo, useState } from "react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { AlertTriangle, ChevronDown, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useRefreshXp } from "@/hooks/user/useXp";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";
import type { EssayGrading } from "@/types/essay";

/** Formato gravado em essays_users.model_feedback pela edge function essay-ai-correct. */
export type EssayFeedback = {
  version: 1;
  grading: EssayGrading;
  model: string;
  total: number;
  max_total: number;
  annulled: boolean;
  annulment_reason: string | null;
  criteria: {
    key: string;
    label: string;
    score: number;
    max: number;
    justification: string;
    details?: Record<string, unknown>;
  }[];
  general_comment: string;
  strengths: string[];
  improvements: string[];
  rewrite_suggestions: { original: string; suggestion: string }[];
  /** SHA-256 do texto corrigido (normalizado como na edge function). */
  content_hash?: string;
};

type Usage = { used: number; monthly_limit: number; resets_at: string | null };

const MIN_WORDS = 60;

const PLACEHOLDER_CRITERIA: Record<EssayGrading, { label: string; max: number }[]> = {
  enem: [
    { label: "Domínio da norma culta", max: 200 },
    { label: "Compreensão do tema e repertório", max: 200 },
    { label: "Argumentação e projeto de texto", max: 200 },
    { label: "Coesão", max: 200 },
    { label: "Proposta de intervenção", max: 200 },
  ],
  geral: [
    { label: "Adequação ao tema e à proposta", max: 20 },
    { label: "Adequação ao gênero e ao tipo textual", max: 20 },
    { label: "Argumentação e desenvolvimento", max: 20 },
    { label: "Coesão e coerência", max: 20 },
    { label: "Domínio da norma-padrão", max: 20 },
  ],
};

const ELEMENT_LABELS: Record<string, string> = {
  agente: "Agente",
  acao: "Ação",
  meio: "Meio/modo",
  finalidade: "Finalidade",
  detalhamento: "Detalhamento",
};

async function functionError(error: unknown): Promise<{ message: string; usage?: Usage }> {
  if (error instanceof FunctionsHttpError) {
    try {
      const body = await error.context.json();
      if (body.detail) console.error("[essay-ai-correct]", body.code, body.detail);
      return { message: body.error ?? "Não foi possível corrigir a redação.", usage: body.usage };
    } catch {
      /* corpo sem JSON */
    }
  }
  return { message: "Não foi possível corrigir a redação. Tente de novo." };
}

/** Mesmo hash da edge function: texto sem \r e sem espaços nas pontas. */
async function contentHash(text: string) {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

const formatDateTime = (date: string | null) =>
  date
    ? new Date(date).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
    : "";

const formatDay = (date: string | null) =>
  date ? new Date(`${date}T00:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "";

type Props = {
  userEssayId: number;
  content: string;
  wordCount: number;
  grading: EssayGrading;
  initialFeedback: EssayFeedback | null;
  initialCorrectedAt: string | null;
};

export default function EssayCorrectionPanel({
  userEssayId,
  content,
  wordCount,
  grading,
  initialFeedback,
  initialCorrectedAt,
}: Props) {
  const supabase = useMemo(() => createClient(), []);
  const user = useUserStore((state) => state.user);
  const refreshXp = useRefreshXp();
  const [feedback, setFeedback] = useState<EssayFeedback | null>(initialFeedback);
  const [correctedAt, setCorrectedAt] = useState<string | null>(initialCorrectedAt);
  const [currentHash, setCurrentHash] = useState<string | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [isCorrecting, setIsCorrecting] = useState(false);

  const canUse = user?.plan_type === "premium" || user?.plan_type === "complete";

  useEffect(() => {
    if (!canUse) return;
    supabase
      .rpc("ai_chat_usage_status")
      .single()
      .then(({ data }) => data && setUsage(data as Usage));
  }, [canUse, supabase]);

  // Hash do texto atual (com um pequeno atraso enquanto o aluno digita).
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      contentHash(content).then((hash) => !cancelled && setCurrentHash(hash));
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [content]);

  const missingWords = Math.max(0, MIN_WORDS - wordCount);
  const limitReached = !!usage && usage.used >= usage.monthly_limit;
  const changedSinceCorrection =
    !!feedback?.content_hash && currentHash !== null && currentHash !== feedback.content_hash;
  const usagePercent = usage?.monthly_limit ? Math.min(100, Math.round((usage.used / usage.monthly_limit) * 100)) : 0;

  async function correct() {
    if (isCorrecting || missingWords > 0 || limitReached) return;
    setIsCorrecting(true);
    try {
      const { data, error } = await supabase.functions.invoke<{
        feedback: EssayFeedback;
        corrected_at: string;
        usage: Usage;
      }>("essay-ai-correct", { body: { user_essay_id: userEssayId, content } });

      if (error) {
        const { message, usage: errorUsage } = await functionError(error);
        if (errorUsage) setUsage(errorUsage);
        toast.error(message);
        return;
      }

      setFeedback(data!.feedback);
      setCorrectedAt(data!.corrected_at);
      setUsage(data!.usage);
      toast.success("Redação corrigida.");
      refreshXp();
    } finally {
      setIsCorrecting(false);
    }
  }

  const criteria = feedback?.criteria ?? PLACEHOLDER_CRITERIA[grading].map((c) => ({ ...c, key: c.label }));
  const maxTotal = feedback?.max_total ?? PLACEHOLDER_CRITERIA[grading].reduce((sum, c) => sum + c.max, 0);

  return (
    <aside className="h-fit rounded-xl border border-primary/20 bg-card p-5 sm:p-6">
      <div className="flex items-center gap-2 text-primary-soft-foreground">
        <Sparkles className="size-4" />
        <h2 className="text-base font-semibold">Análise por IA</h2>
      </div>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        {grading === "enem"
          ? "Correção pelas 5 competências da Matriz do ENEM."
          : "Correção pelos critérios de banca: tema, gênero, argumentação, coesão e norma."}
      </p>

      {/* Nota */}
      <div className="mt-5 rounded-xl bg-primary-soft/70 p-4">
        <p className="text-xs font-medium text-muted-foreground">{feedback ? "Nota" : "Nota estimada"}</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
          {feedback ? feedback.total : "—"}{" "}
          <span className="text-sm font-normal text-muted-foreground">/ {maxTotal}</span>
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {feedback ? `Corrigida em ${formatDateTime(correctedAt)}` : "Aguardando análise do texto"}
        </p>
      </div>

      {feedback?.annulled && (
        <div className="mt-4 flex gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-xs text-destructive">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          <span>
            <span className="font-semibold">Redação anulada.</span> {feedback.annulment_reason}
          </span>
        </div>
      )}

      {/* Critérios */}
      <div className="mt-5">
        <h3 className="text-xs font-semibold text-muted-foreground">
          {grading === "enem" ? "Competências" : "Critérios de avaliação"}
        </h3>
        <ul className="mt-3 space-y-1">
          {criteria.map((criterion, index) =>
            feedback ? (
              <CriterionResult key={criterion.key} index={index} criterion={feedback.criteria[index]} />
            ) : (
              <li key={criterion.key} className="flex items-center justify-between gap-3 py-1 text-xs">
                <span className="text-foreground/80">
                  <span className="mr-2 text-muted-foreground">{index + 1}.</span>
                  {criterion.label}
                </span>
                <span className="shrink-0 text-muted-foreground">— / {criterion.max}</span>
              </li>
            ),
          )}
        </ul>
      </div>

      {/* Devolutiva */}
      {feedback && (
        <div className="mt-5 space-y-4 border-t border-border/60 pt-4 text-xs leading-5">
          {feedback.general_comment && (
            <div>
              <h3 className="font-semibold text-foreground">Comentário geral</h3>
              <p className="mt-1 text-foreground/80">{feedback.general_comment}</p>
            </div>
          )}
          <FeedbackList title="Pontos fortes" items={feedback.strengths} />
          <FeedbackList title="O que melhorar" items={feedback.improvements} />
          {feedback.rewrite_suggestions.length > 0 && (
            <div>
              <h3 className="font-semibold text-foreground">Sugestões de reescrita</h3>
              <ul className="mt-2 space-y-2">
                {feedback.rewrite_suggestions.map((s, i) => (
                  <li key={i} className="rounded-lg border border-border/70 p-2.5">
                    <p className="text-muted-foreground line-through decoration-muted-foreground/40">{s.original}</p>
                    <p className="mt-1 text-foreground/90">{s.suggestion}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Ação */}
      <div className="mt-5 space-y-2">
        {!canUse ? (
          <div className="rounded-xl border border-dashed border-primary/20 px-4 py-3 text-xs leading-5 text-muted-foreground">
            A correção por IA está disponível nos planos Premium e Complete.{" "}
            <button
              type="button"
              onClick={() => usePlansDialog.getState().openPlans("plans")}
              className="font-medium text-primary hover:underline"
            >
              Ver planos
            </button>
          </div>
        ) : limitReached ? (
          <div className="rounded-xl border border-dashed border-border px-4 py-3 text-xs leading-5 text-muted-foreground">
            Você usou todo o limite de IA deste mês. Ele renova em {formatDay(usage?.resets_at ?? null)}.
          </div>
        ) : (
          <>
            {changedSinceCorrection && (
              <p className="text-xs text-warning-strong">Você alterou o texto depois da correção.</p>
            )}
            <Button
              type="button"
              onClick={correct}
              disabled={isCorrecting || missingWords > 0}
              variant={feedback ? "outline" : "default"}
              className={cn(
                "w-full gap-2 rounded-xl text-sm font-semibold",
                !feedback && "bg-primary text-primary-foreground hover:bg-primary/90",
              )}
            >
              {isCorrecting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : feedback ? (
                <RotateCcw className="size-4" />
              ) : (
                <Sparkles className="size-4" />
              )}
              {isCorrecting ? "Corrigindo…" : feedback ? "Corrigir novamente" : "Corrigir redação"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              {isCorrecting
                ? "A correção pode levar até um minuto."
                : missingWords > 0
                  ? `Escreva pelo menos ${MIN_WORDS} palavras (faltam ${missingWords}).`
                  : usage
                    ? `${usagePercent}% do limite mensal de IA usado`
                    : ""}
            </p>
          </>
        )}
      </div>
    </aside>
  );
}

function CriterionResult({ index, criterion }: { index: number; criterion: EssayFeedback["criteria"][number] }) {
  const [open, setOpen] = useState(false);
  const percent = criterion.max ? (criterion.score / criterion.max) * 100 : 0;
  const details = criterion.details ?? {};

  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="w-full rounded-lg py-1.5 text-left text-xs transition-colors hover:bg-muted/50"
      >
        <span className="flex items-center justify-between gap-3">
          <span className="text-foreground/80">
            <span className="mr-2 text-muted-foreground">{index + 1}.</span>
            {criterion.label}
          </span>
          <span className="flex shrink-0 items-center gap-1 font-medium tabular-nums text-foreground">
            {criterion.score} <span className="font-normal text-muted-foreground">/ {criterion.max}</span>
            <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform", open && "rotate-180")} />
          </span>
        </span>
        <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-muted">
          <span className="block h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
        </span>
      </button>

      {open && (
        <div className="space-y-2 pb-2 pt-1 text-xs leading-5 text-foreground/80">
          {criterion.justification && <p>{criterion.justification}</p>}
          <DetailList title="Desvios encontrados" value={details.desvios_encontrados} />
          <DetailList title="Repertórios citados" value={details.repertorios_citados} />
          <DetailList title="Conectivos observados" value={details.conectivos_observados} />
          {details.repertorio_de_bolso_detectado === true && (
            <p className="text-warning-strong">Repertório de bolso detectado.</p>
          )}
          {Array.isArray(details.elementos_presentes) && (
            <div className="flex flex-wrap gap-1">
              {Object.entries(ELEMENT_LABELS).map(([key, label]) => {
                const present = (details.elementos_presentes as string[]).includes(key);
                return (
                  <span
                    key={key}
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs",
                      present
                        ? "bg-primary/10 text-primary-soft-foreground"
                        : "bg-muted text-muted-foreground line-through",
                    )}
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function DetailList({ title, value }: { title: string; value: unknown }) {
  if (!Array.isArray(value) || value.length === 0) return null;
  return (
    <div>
      <p className="font-medium text-foreground">{title}</p>
      <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-muted-foreground">
        {value.map((item, i) => (
          <li key={i}>{String(item)}</li>
        ))}
      </ul>
    </div>
  );
}

function FeedbackList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className="font-semibold text-foreground">{title}</h3>
      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-foreground/80">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
