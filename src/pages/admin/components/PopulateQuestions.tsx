/**
 * "Popular questões" de uma prova: dirige o servidor local (server.mjs), que baixa a prova e o gabarito
 * do bucket, recorta as questões, mostra o resultado para revisão e, ao confirmar, grava no banco.
 *
 * Configuração: NEXT_PUBLIC_EXAM_API (padrão http://127.0.0.1:8787) e NEXT_PUBLIC_EXAM_API_TOKEN
 * (= LOCAL_API_TOKEN do .env do servidor), ou as props apiUrl/token.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  CircleX,
  FileCheck2,
  FileText,
  Hand,
  ListChecks,
  Loader2,
  PenLine,
  Play,
  Plus,
  RotateCcw,
  SearchCheck,
  ServerCrash,
  Sparkles,
  Square,
  Terminal,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { QUESTION_FIELD_OPTIONS } from "@/constants/questionFieldOptions";
import { cn } from "@/lib/utils";
import { QUESTION_FIELD_FILTERS } from "@/utils/questionFilterFields";

import { adminKeys, fetchExamFiles } from "@/pages/admin/lib/api";
import type { ExamRow } from "@/pages/admin/lib/types";
import {
  ConfirmDialog,
  Field,
  FormSection,
  Segmented,
  StatusPill,
  ToggleRow,
} from "@/pages/admin/components/form";
import { InstitutionSelect } from "@/pages/admin/components/InstitutionSelect";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type JobStatus =
  "queued" | "downloading" | "extracting" | "awaiting_confirmation" | "processing" | "done" | "failed" | "cancelled";

type ReportQuestion = {
  key: string;
  question_number: number;
  type?: string;
  page: number;
  answer: string | null;
  figures: number;
  image: string | null;
};

type Report = {
  total: number;
  missing_questions: number[];
  unexpected_questions: number[];
  repeated_questions: number[];
  missing_answers: string[];
  no_region: string[];
  questions: ReportQuestion[];
};

type Job = {
  id: string;
  exam_id: string;
  status: JobStatus;
  step: "extract" | "process";
  error: string | null;
  warnings: string[];
  log: string[];
  report: Report | null;
};

type QuestionSnapshot = { content?: string; alternatives?: unknown };

type ReviewIssue = { code: string; field: string; message: string; fixable: boolean };

type ReviewedQuestion = {
  key: string;
  issues: ReviewIssue[];
  original: QuestionSnapshot;
  /** Automatic fix proposed by the server; null when the issues need manual work. */
  fixed: QuestionSnapshot | null;
};

type ExamReview = {
  total: number;
  with_issues: number;
  fixable: number;
  questions: ReviewedQuestion[];
};

type ApplyResult = { results: { key: string; status: "applied" | "failed" | string; error?: string }[] };

type AnswerFormat = "A-E" | "A-D" | "CE";
type QuestionKind = "objective" | "dissertative";
type Origin = "vestibular" | "concurso";
type FieldColumn = (typeof QUESTION_FIELD_FILTERS)[number]["column"];

type Config = {
  expected: string;
  firstQuestion: string;
  skipPages: string;
  hint: string;
  repeated: boolean;
  answerFormat: AnswerFormat;
  type: QuestionKind;
  dissertatives: string;
  /** Written on every question; default to the exam's. */
  institution: string | null;
  year: string;
  origin: Origin;
  /** Concurso columns (exam_board, position, level, education_field). */
  fields: Record<FieldColumn, string>;
  /** Any other column, sent as is in extra_fields. */
  custom: { id: number; key: string; value: string }[];
};

type Props = {
  exam: Pick<ExamRow, "id" | "total_questions" | "institution" | "year" | "linked_questions">;
  /** Called once the questions were written to the database. */
  onDone?: () => Promise<unknown> | void;
  apiUrl?: string;
  token?: string;
};

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

const RUNNING: JobStatus[] = ["queued", "downloading", "extracting", "processing"];
const POLL_MS = 3000;

const STATUS: Record<JobStatus, { label: string; tone: "good" | "muted" | "warning" | "info" }> = {
  queued: { label: "Na fila", tone: "info" },
  downloading: { label: "Baixando arquivos", tone: "info" },
  extracting: { label: "Extraindo questões", tone: "info" },
  awaiting_confirmation: { label: "Aguardando revisão", tone: "warning" },
  processing: { label: "Gravando", tone: "info" },
  done: { label: "Concluído", tone: "good" },
  failed: { label: "Falhou", tone: "warning" },
  cancelled: { label: "Cancelado", tone: "muted" },
};

const STEPS = ["Baixar", "Extrair", "Revisar", "Gravar"] as const;

const ANSWER_FORMATS: { value: AnswerFormat; label: string }[] = [
  { value: "A-E", label: "A – E" },
  { value: "A-D", label: "A – D" },
  { value: "CE", label: "Certo / Errado" },
];

const QUESTION_KINDS: { value: QuestionKind; label: string; icon: typeof ListChecks }[] = [
  { value: "objective", label: "Objetiva", icon: ListChecks },
  { value: "dissertative", label: "Dissertativa", icon: PenLine },
];

/* ------------------------------------------------------------------ */
/* API                                                                 */
/* ------------------------------------------------------------------ */

class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function createApi(apiUrl: string, token: string) {
  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${apiUrl}${path}`, {
        ...init,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init.headers },
      });
    } catch {
      throw new ApiError(`Servidor local indisponível em ${apiUrl}. Ele está rodando?`, 0);
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new ApiError(data.error || `Erro ${response.status}`, response.status);
    return data as T;
  }

  return {
    latestJob: (examId: string) =>
      request<Job>(`/exams/${examId}/jobs/latest`).catch((error) => {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }),
    start: (examId: string, body: object) =>
      request<Job>(`/exams/${examId}/jobs`, { method: "POST", body: JSON.stringify(body) }),
    confirm: (jobId: string, only: string[]) =>
      request<Job>(`/jobs/${jobId}/confirm`, { method: "POST", body: JSON.stringify(only.length ? { only } : {}) }),
    cancel: (jobId: string) => request<Job>(`/jobs/${jobId}/cancel`, { method: "POST" }),
    review: (examId: string) => request<ExamReview>(`/exams/${examId}/review`),
    applyReview: (examId: string, keys: string[]) =>
      request<ApplyResult>(`/exams/${examId}/review/apply`, { method: "POST", body: JSON.stringify({ keys }) }),
    imageUrl: (path: string) => `${apiUrl}${path}?token=${encodeURIComponent(token)}`,
  };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const parseNumbers = (value: string) =>
  value
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(Number)
    .filter((number) => Number.isInteger(number) && number > 0);

/** Columns written on every question besides institution and year. Empty values are left out. */
function buildExtraFields(config: Config) {
  const extra: Record<string, string> = { origin: config.origin };
  // Banca, cargo, nível e área só fazem sentido (e só são filtrados) em concurso.
  if (config.origin === "concurso") {
    for (const [column, value] of Object.entries(config.fields)) if (value.trim()) extra[column] = value.trim();
  }
  for (const { key, value } of config.custom) if (key.trim() && value.trim()) extra[key.trim()] = value.trim();
  return extra;
}

const isObjective = (question: ReportQuestion) => (question.type ?? "objective") === "objective";

function questionProblems(question: ReportQuestion) {
  const problems: string[] = [];
  if (!question.image) problems.push("sem recorte");
  if (isObjective(question) && !question.answer) problems.push("sem resposta");
  return problems;
}

/** Index of the step the job is on; STEPS.length when everything finished. */
function stepIndex(job: Job) {
  switch (job.status) {
    case "queued":
    case "downloading":
      return 0;
    case "extracting":
      return 1;
    case "awaiting_confirmation":
      return 2;
    case "processing":
      return 3;
    case "done":
      return STEPS.length;
    default:
      return job.step === "process" ? 3 : 1;
  }
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function PopulateQuestions({
  exam,
  onDone,
  apiUrl = import.meta.env.VITE_EXAM_API || "http://127.0.0.1:8787",
  token = import.meta.env.VITE_EXAM_API_TOKEN || "",
}: Props) {
  const queryClient = useQueryClient();
  const api = useMemo(() => createApi(apiUrl, token), [apiUrl, token]);
  const jobKey = ["admin", "populate-job", exam.id] as const;

  const [config, setConfig] = useState<Config>({
    expected: String(exam.total_questions ?? ""),
    firstQuestion: "1",
    skipPages: "1",
    hint: "",
    repeated: false,
    answerFormat: "A-E",
    type: "objective",
    dissertatives: "",
    institution: exam.institution,
    year: exam.year ? String(exam.year) : "",
    origin: "vestibular",
    fields: { exam_board: "", position: "", level: "", education_field: "" },
    custom: [],
  });
  const [confirmRestart, setConfirmRestart] = useState(false);

  const set = <K extends keyof Config>(key: K, value: Config[K]) =>
    setConfig((current) => ({ ...current, [key]: value }));

  /* ---------- data ---------- */

  // Same key as ExamFilesSection, so uploads there update this checklist.
  const { data: files } = useQuery({
    queryKey: adminKeys.examFiles(exam.id),
    queryFn: () => fetchExamFiles(exam.id),
  });

  const jobQuery = useQuery({
    queryKey: jobKey,
    queryFn: () => api.latestJob(exam.id),
    retry: false,
    refetchOnWindowFocus: false,
    refetchInterval: (query) => (query.state.data && RUNNING.includes(query.state.data.status) ? POLL_MS : false),
  });
  const job = jobQuery.data ?? null;
  const isRunning = !!job && RUNNING.includes(job.status);

  const setJob = (next: Job) => queryClient.setQueryData(jobKey, next);
  const onError = (error: Error) => toast.error(error.message);

  const startMutation = useMutation({
    mutationFn: () =>
      api.start(exam.id, {
        expected_questions: Number(config.expected),
        first_question: Number(config.firstQuestion) || 1,
        skip_pages: parseNumbers(config.skipPages),
        allow_repeated_numbers: config.repeated,
        answer_format: config.answerFormat,
        type: config.type,
        ...(config.type === "objective" && config.dissertatives.trim()
          ? { dissertative_questions: parseNumbers(config.dissertatives) }
          : {}),
        ...(config.hint.trim() ? { gabarito_hint: config.hint.trim() } : {}),
        ...(config.institution ? { institution: config.institution } : {}),
        ...(Number(config.year) ? { year: Number(config.year) } : {}),
        extra_fields: buildExtraFields(config),
      }),
    onSuccess: setJob,
    onError,
  });
  const confirmMutation = useMutation({
    mutationFn: (only: string[]) => api.confirm(job!.id, only),
    onSuccess: setJob,
    onError,
  });
  const cancelMutation = useMutation({
    mutationFn: () => api.cancel(job!.id),
    onSuccess: setJob,
    onError,
  });
  const isBusy = startMutation.isPending || confirmMutation.isPending || cancelMutation.isPending;

  // When a job we watched finishes writing, refresh whatever lists the questions.
  const previousStatus = useRef<JobStatus | null>(null);
  useEffect(() => {
    const status = job?.status ?? null;
    if (previousStatus.current && previousStatus.current !== "done" && status === "done") {
      toast.success("Questões gravadas no banco.");
      queryClient.invalidateQueries({ queryKey: adminKeys.examQuestions(exam.id) });
      onDone?.();
    }
    previousStatus.current = status;
  }, [job?.status, exam.id, onDone, queryClient]);

  /* ---------- derived ---------- */

  const hasProva = !!files?.prova;
  const hasGabarito = !!files?.gabarito;
  const canStart = !isRunning && !isBusy && Number(config.expected) > 0 && hasProva;
  const canConfirm =
    !!job &&
    !!job.report &&
    (job.status === "awaiting_confirmation" || (job.status === "failed" && job.step === "process"));

  function handleStart() {
    if (job?.status === "done") setConfirmRestart(true);
    else startMutation.mutate();
  }

  /* ---------- render ---------- */

  return (
    <FormSection
      title="Popular questões"
      description="Recorta as questões do PDF da prova, lê o gabarito e grava tudo no banco depois da sua revisão."
      action={job ? <StatusPill tone={STATUS[job.status].tone}>{STATUS[job.status].label}</StatusPill> : undefined}
    >
      <div className="space-y-5">
        {jobQuery.isError ? (
          <Notice tone="error" icon={ServerCrash}>
            <p>{jobQuery.error.message}</p>
            <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => jobQuery.refetch()}>
              <RotateCcw className="size-4" />
              Tentar de novo
            </Button>
          </Notice>
        ) : null}

        {/* Files the server needs */}
        <div className="flex flex-wrap gap-2">
          <FileCheck label="Prova" icon={FileText} ok={hasProva} required />
          <FileCheck label="Gabarito" icon={FileCheck2} ok={hasGabarito} />
        </div>

        {/* Config: a fieldset disables every control at once while a job runs. */}
        <fieldset disabled={isRunning || isBusy} className="space-y-6 disabled:opacity-60">
          <ConfigGroup title="Tipo das questões">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Tipo">
                <Select value={config.type} onValueChange={(value) => set("type", value as QuestionKind)}>
                  <SelectTrigger className="w-full" aria-label="Tipo das questões">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {QUESTION_KINDS.map(({ value, label, icon: Icon }) => (
                      <SelectItem key={value} value={value}>
                        <span className="flex items-center gap-2">
                          <Icon className="size-4 text-muted-foreground" />
                          {label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              {config.type === "objective" && (
                <>
                  <Field label="Alternativas">
                    <Select
                      value={config.answerFormat}
                      onValueChange={(value) => set("answerFormat", value as AnswerFormat)}
                    >
                      <SelectTrigger className="w-full" aria-label="Formato das alternativas">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ANSWER_FORMATS.map((format) => (
                          <SelectItem key={format.value} value={format.value}>
                            {format.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field
                    label="Exceto estas (dissertativas)"
                    htmlFor="populate-dissertatives"
                    hint="Para provas mistas."
                  >
                    <Input
                      id="populate-dissertatives"
                      placeholder="Ex.: 31, 32"
                      value={config.dissertatives}
                      onChange={(event) => set("dissertatives", event.target.value)}
                    />
                  </Field>
                </>
              )}
            </div>
          </ConfigGroup>

          <ConfigGroup title="Extração">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Nº de questões *" htmlFor="populate-expected">
                <Input
                  id="populate-expected"
                  type="number"
                  min={1}
                  value={config.expected}
                  onChange={(event) => set("expected", event.target.value)}
                />
              </Field>
              <Field label="Primeira questão" htmlFor="populate-first">
                <Input
                  id="populate-first"
                  type="number"
                  min={1}
                  value={config.firstQuestion}
                  onChange={(event) => set("firstQuestion", event.target.value)}
                />
              </Field>
              <Field label="Pular páginas" htmlFor="populate-skip" hint="Capa, instruções…">
                <Input
                  id="populate-skip"
                  placeholder="1, 2"
                  value={config.skipPages}
                  onChange={(event) => set("skipPages", event.target.value)}
                />
              </Field>
            </div>
            <Field label="Dica para o gabarito" htmlFor="populate-hint" hint="Instrução extra para quem lê o gabarito.">
              <Input
                id="populate-hint"
                placeholder='Ex.: "Use o caderno AZUL."'
                value={config.hint}
                onChange={(event) => set("hint", event.target.value)}
              />
            </Field>
            <ToggleRow
              label="Números repetidos"
              description="Ex.: ENEM, com as questões 1 a 5 em Inglês e em Espanhol."
              checked={config.repeated}
              onCheckedChange={(checked) => set("repeated", checked)}
            />
          </ConfigGroup>

          <ConfigGroup
            title="Dados das questões"
            description="Gravados em cada questão criada. Vêm da prova; ajuste se precisar."
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Instituição">
                <InstitutionSelect value={config.institution} onChange={(value) => set("institution", value)} />
              </Field>
              <Field label="Ano" htmlFor="populate-year">
                <Input
                  id="populate-year"
                  inputMode="numeric"
                  value={config.year}
                  onChange={(event) => set("year", event.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="Ex.: 2017"
                />
              </Field>
              <Field label="Origem">
                <Segmented
                  label="Origem"
                  value={config.origin}
                  onChange={(value) => set("origin", value)}
                  options={[
                    { value: "vestibular", label: "Vestibular" },
                    { value: "concurso", label: "Concurso" },
                  ]}
                />
              </Field>
            </div>

            {config.origin === "concurso" && (
              <div className="grid gap-4 rounded-xl border border-border bg-muted/30 p-4 sm:grid-cols-2">
                {QUESTION_FIELD_FILTERS.map((field) => (
                  <Field key={field.column} label={field.label} htmlFor={`populate-${field.column}`}>
                    <Input
                      id={`populate-${field.column}`}
                      list={`populate-${field.column}-options`}
                      value={config.fields[field.column]}
                      onChange={(event) => set("fields", { ...config.fields, [field.column]: event.target.value })}
                      placeholder={
                        QUESTION_FIELD_OPTIONS[field.key][0] ? `Ex.: ${QUESTION_FIELD_OPTIONS[field.key][0]}` : ""
                      }
                    />
                    {/* Suggestions only: values not in the list (e.g. "COPERSE - UFRGS") are fine. */}
                    <datalist id={`populate-${field.column}-options`}>
                      {QUESTION_FIELD_OPTIONS[field.key].map((option) => (
                        <option key={option} value={option} />
                      ))}
                    </datalist>
                  </Field>
                ))}
              </div>
            )}

            <CustomFields value={config.custom} onChange={(value) => set("custom", value)} />
          </ConfigGroup>
        </fieldset>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={handleStart} disabled={!canStart}>
            {startMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : job ? (
              <RotateCcw className="size-4" />
            ) : (
              <Sparkles className="size-4" />
            )}
            {job ? "Extrair de novo" : "Popular questões"}
          </Button>
          {isRunning && (
            <Button type="button" variant="outline" onClick={() => cancelMutation.mutate()} disabled={isBusy}>
              {cancelMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Square className="size-4" />}
              Cancelar
            </Button>
          )}
          {!hasProva && files && (
            <span className="text-xs text-muted-foreground">Envie o PDF da prova na seção Arquivos para começar.</span>
          )}
        </div>

        {job && <JobProgress job={job} isRunning={isRunning} />}

        {job?.report && (job.status === "awaiting_confirmation" || job.step === "process") && (
          <ReviewPanel
            report={job.report}
            expected={Number(config.expected) || null}
            imageUrl={api.imageUrl}
            canConfirm={canConfirm}
            isRetry={job.status === "failed"}
            isConfirming={confirmMutation.isPending}
            onConfirm={(only) => confirmMutation.mutate(only)}
          />
        )}

        {/* Any exam with stored questions can be checked: also after a failed job or questions added by hand. */}
        {!isRunning && (job?.status === "done" || exam.linked_questions > 0) && (
          <ExamReviewPanel examId={exam.id} api={api} />
        )}

        {job && job.log.length > 0 && <LogPanel log={job.log} />}
      </div>

      <ConfirmDialog
        open={confirmRestart}
        onOpenChange={setConfirmRestart}
        title="Extrair de novo?"
        confirmLabel="Extrair de novo"
        description="As questões desta prova já foram gravadas. Uma nova extração pode gravá-las em duplicidade ao confirmar."
        onConfirm={async () => {
          // Errors already toast through the mutation's onError.
          await startMutation.mutateAsync().catch(() => undefined);
        }}
      />
    </FormSection>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function ConfigGroup({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground">{title}</h4>
        {description && <p className="mt-0.5 text-xs text-muted-foreground/80">{description}</p>}
      </div>
      {children}
    </div>
  );
}

type CustomField = Config["custom"][number];

/** Free key/value pairs for any other question column. */
function CustomFields({ value, onChange }: { value: CustomField[]; onChange: (value: CustomField[]) => void }) {
  const update = (id: number, patch: Partial<CustomField>) =>
    onChange(value.map((field) => (field.id === id ? { ...field, ...patch } : field)));

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <p className="text-xs font-medium text-muted-foreground">Outros campos (coluna da questão → valor)</p>
      )}
      {value.map((field) => (
        <div key={field.id} className="flex items-center gap-2">
          <Input
            aria-label="Coluna"
            value={field.key}
            onChange={(event) => update(field.id, { key: event.target.value.replace(/\s/g, "_").toLowerCase() })}
            placeholder="coluna (ex.: position)"
            className="font-mono text-xs"
          />
          <Input
            aria-label="Valor"
            value={field.value}
            onChange={(event) => update(field.id, { value: event.target.value })}
            placeholder="valor"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 shrink-0 text-muted-foreground hover:text-destructive"
            onClick={() => onChange(value.filter((item) => item.id !== field.id))}
            aria-label="Remover campo"
          >
            <X className="size-4" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-muted-foreground"
        onClick={() => onChange([...value, { id: Date.now(), key: "", value: "" }])}
      >
        <Plus className="size-4" />
        Adicionar campo
      </Button>
    </div>
  );
}

function Notice({
  tone,
  icon: Icon,
  children,
}: {
  tone: "error" | "warning";
  icon: typeof AlertTriangle;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs",
        tone === "error"
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "border-warning/40 bg-warning/10 text-foreground",
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", tone === "warning" && "text-warning-strong")} />
      <div className="min-w-0 flex-1 space-y-1">{children}</div>
    </div>
  );
}

function FileCheck({
  label,
  icon: Icon,
  ok,
  required,
}: {
  label: string;
  icon: typeof FileText;
  ok: boolean;
  required?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium",
        ok
          ? "border-success/30 bg-success/5 text-success"
          : required
            ? "border-destructive/30 bg-destructive/5 text-destructive"
            : "border-warning/40 bg-warning/10 text-warning-strong",
      )}
    >
      <Icon className="size-3.5" />
      {label}
      {ok ? (
        <Check className="size-3.5" />
      ) : (
        <span className="font-normal">· {required ? "obrigatória" : "ausente"}</span>
      )}
    </span>
  );
}

function JobProgress({ job, isRunning }: { job: Job; isRunning: boolean }) {
  const current = stepIndex(job);
  const failed = job.status === "failed";
  const cancelled = job.status === "cancelled";

  return (
    <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
      <ol className="flex items-center gap-2">
        {STEPS.map((label, index) => {
          const isDone = index < current;
          const isCurrent = index === current;
          const isFailed = isCurrent && failed;
          return (
            <li key={label} className="flex flex-1 items-center gap-2">
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                  isDone && "border-success bg-success text-success-foreground",
                  isCurrent && !isFailed && !cancelled && "border-primary bg-primary/10 text-primary-soft-foreground",
                  isFailed && "border-destructive bg-destructive text-destructive-foreground",
                  !isDone && !isCurrent && "border-border text-muted-foreground",
                  isCurrent && cancelled && "border-border text-muted-foreground",
                )}
              >
                {isDone ? (
                  <Check className="size-3.5" />
                ) : isFailed ? (
                  <CircleX className="size-3.5" />
                ) : isCurrent && isRunning ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn(
                  "hidden text-xs sm:inline",
                  isCurrent || isDone ? "font-medium text-foreground" : "text-muted-foreground",
                )}
              >
                {label}
              </span>
              {index < STEPS.length - 1 && (
                <span className={cn("h-px flex-1", isDone ? "bg-success" : "bg-border")} aria-hidden />
              )}
            </li>
          );
        })}
      </ol>

      {job.error && (
        <Notice tone="error" icon={CircleX}>
          <p>{job.error}</p>
        </Notice>
      )}
      {job.warnings?.length > 0 && (
        <Notice tone="warning" icon={AlertTriangle}>
          {job.warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </Notice>
      )}
      {isRunning && job.log.length > 0 && (
        <p className="truncate font-mono text-xs text-muted-foreground">{job.log[job.log.length - 1]}</p>
      )}
    </div>
  );
}

type ReviewFilter = "all" | "problems";

function ReviewPanel({
  report,
  expected,
  imageUrl,
  canConfirm,
  isRetry,
  isConfirming,
  onConfirm,
}: {
  report: Report;
  expected: number | null;
  imageUrl: (path: string) => string;
  canConfirm: boolean;
  isRetry: boolean;
  isConfirming: boolean;
  onConfirm: (only: string[]) => void;
}) {
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const withProblems = report.questions.filter((question) => questionProblems(question).length > 0);
  const visible = filter === "problems" ? withProblems : report.questions;

  function toggle(key: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const issues = [
    { label: "Não localizadas", values: report.missing_questions, tone: "error" as const },
    { label: "Fora do intervalo", values: report.unexpected_questions, tone: "warning" as const },
    { label: "Repetidas", values: report.repeated_questions, tone: "warning" as const },
    { label: "Sem resposta no gabarito", values: report.missing_answers, tone: "warning" as const },
    { label: "Sem recorte", values: report.no_region, tone: "warning" as const },
  ].filter((issue) => issue.values.length > 0);

  const foundAll = expected == null || report.total === expected;

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)]">
        <div
          className={cn(
            "flex flex-col justify-center rounded-xl border px-4 py-3",
            foundAll ? "border-success/30 bg-success/5" : "border-warning/40 bg-warning/10",
          )}
        >
          <span className="text-2xl font-semibold tabular-nums text-foreground">
            {report.total}
            {expected != null && <span className="text-base font-normal text-muted-foreground"> / {expected}</span>}
          </span>
          <span className="text-xs text-muted-foreground">questões encontradas</span>
        </div>
        {issues.length > 0 ? (
          <ul className="space-y-1 rounded-xl border border-border px-4 py-3 text-xs">
            {issues.map((issue) => (
              <li key={issue.label} className="flex gap-2">
                <span
                  className={cn(
                    "shrink-0 font-semibold",
                    issue.tone === "error" ? "text-destructive" : "text-warning-strong",
                  )}
                >
                  {issue.label}:
                </span>
                <span className="text-muted-foreground">{issue.values.join(", ")}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-xs text-muted-foreground">
            <Check className="size-4 text-success" />
            Nenhum problema detectado.
          </div>
        )}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-64">
          <Segmented
            label="Filtrar questões"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "Todas", count: report.questions.length },
              { value: "problems", label: "Com problema", count: withProblems.length },
            ]}
          />
        </div>
        {canConfirm && (
          <span className="text-xs text-muted-foreground">
            {selected.size ? `${selected.size} selecionada(s) para gravar.` : "Marque questões para gravar só elas."}
          </span>
        )}
        {selected.size > 0 && (
          <Button type="button" size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Limpar seleção
          </Button>
        )}
      </div>

      {/* Cards */}
      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
          Nenhuma questão com problema.
        </p>
      ) : (
        <div className="grid max-h-[640px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((question) => (
            <QuestionCard
              key={question.key}
              question={question}
              imageUrl={question.image ? imageUrl(question.image) : null}
              selectable={canConfirm}
              isSelected={selected.has(question.key)}
              onToggle={() => toggle(question.key)}
            />
          ))}
        </div>
      )}

      {canConfirm && (
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border/60 pt-4">
          <span className="text-xs text-muted-foreground">
            {selected.size
              ? `Grava só as ${selected.size} selecionadas.`
              : `Grava as ${report.questions.length} questões.`}
          </span>
          <Button type="button" onClick={() => onConfirm(Array.from(selected))} disabled={isConfirming}>
            {isConfirming ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
            {isRetry ? "Tentar de novo" : selected.size ? `Gravar ${selected.size}` : "Confirmar e gravar"}
          </Button>
        </div>
      )}
    </div>
  );
}

function QuestionCard({
  question,
  imageUrl,
  selectable,
  isSelected,
  onToggle,
}: {
  question: ReportQuestion;
  imageUrl: string | null;
  selectable: boolean;
  isSelected: boolean;
  onToggle: () => void;
}) {
  const problems = questionProblems(question);

  return (
    <figure
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border bg-card transition-colors",
        isSelected ? "border-primary ring-2 ring-primary/20" : problems.length ? "border-warning" : "border-border",
      )}
    >
      <figcaption className="flex items-center gap-2 border-b border-border/60 px-3 py-2 text-xs">
        {selectable && (
          <Checkbox checked={isSelected} onCheckedChange={onToggle} aria-label={`Selecionar questão ${question.key}`} />
        )}
        <span className="font-semibold text-foreground">{question.key}</span>
        <span className="text-muted-foreground">pág. {question.page}</span>
        {question.figures > 0 && <span className="text-muted-foreground">· {question.figures} fig.</span>}
        <span className="ml-auto">
          {isObjective(question) ? (
            <span
              className={cn(
                "inline-flex size-6 items-center justify-center rounded-md text-xs font-semibold",
                question.answer ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive",
              )}
              title={question.answer ? `Gabarito: ${question.answer}` : "Sem resposta no gabarito"}
            >
              {question.answer ?? "?"}
            </span>
          ) : (
            <StatusPill tone="info">Dissertativa</StatusPill>
          )}
        </span>
      </figcaption>

      {imageUrl ? (
        <a href={imageUrl} target="_blank" rel="noreferrer" className="block bg-card">
          <img src={imageUrl} alt={`Questão ${question.key}`} loading="lazy" className="block w-full" />
        </a>
      ) : (
        <div className="flex h-32 items-center justify-center bg-muted/40 text-xs text-muted-foreground">
          Sem recorte
        </div>
      )}

      {problems.length > 0 && (
        <p className="flex items-center gap-1.5 border-t border-border/60 px-3 py-1.5 text-xs text-warning-strong">
          <AlertTriangle className="size-3.5" />
          {problems.join(" · ")}
        </p>
      )}
    </figure>
  );
}

/** "Verificar erros": asks the server to check the saved questions and applies the fixes it proposes. */
function ExamReviewPanel({ examId, api }: { examId: string; api: ReturnType<typeof createApi> }) {
  const queryClient = useQueryClient();
  const [review, setReview] = useState<ExamReview | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [failures, setFailures] = useState<string[]>([]);
  const [confirmApply, setConfirmApply] = useState(false);

  const checkMutation = useMutation({
    mutationFn: () => api.review(examId),
    onSuccess: (result) => {
      setReview(result);
      // Everything with an automatic fix starts selected.
      setSelected(new Set(result.questions.filter((question) => question.fixed).map((question) => question.key)));
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const applyMutation = useMutation({
    mutationFn: (keys: string[]) => api.applyReview(examId, keys),
    onSuccess: async ({ results }) => {
      const failed = results.filter((result) => result.status === "failed");
      const applied = results.length - failed.length;
      setFailures(failed.map((result) => `${result.key}: ${result.error ?? "erro desconhecido"}`));
      if (applied) toast.success(`${applied} questão(ões) corrigida(s).`);
      if (failed.length) toast.error(`${failed.length} correção(ões) falharam.`);
      queryClient.invalidateQueries({ queryKey: adminKeys.examQuestions(examId) });
      // Check again: whatever is left needs manual work.
      await checkMutation.mutateAsync().catch(() => undefined);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const isBusy = checkMutation.isPending || applyMutation.isPending;

  function toggle(key: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <div className="space-y-4 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-semibold text-foreground">Verificar questões gravadas</h4>
          <p className="text-xs text-muted-foreground">
            Procura erros nas questões já no banco e propõe correções automáticas.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={() => checkMutation.mutate()} disabled={isBusy}>
          {checkMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <SearchCheck className="size-4" />}
          {checkMutation.isPending ? "Verificando…" : review ? "Verificar de novo" : "Verificar erros"}
        </Button>
      </div>

      {failures.length > 0 && (
        <Notice tone="error" icon={CircleX}>
          {failures.map((failure) => (
            <p key={failure}>{failure}</p>
          ))}
        </Notice>
      )}

      {review &&
        (review.with_issues === 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/5 px-4 py-3 text-xs text-success">
            <Check className="size-4" />
            Nenhum problema nas {review.total} questões.
          </div>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{review.with_issues}</span> de {review.total} questões com
              problema · <span className="font-semibold text-foreground">{review.fixable}</span> corrigíveis
              automaticamente.
            </p>

            <ul className="max-h-[640px] space-y-2 overflow-y-auto pr-1">
              {review.questions.map((question) => (
                <ReviewedQuestionItem
                  key={question.key}
                  question={question}
                  isSelected={selected.has(question.key)}
                  onToggle={() => toggle(question.key)}
                />
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border/60 pt-4">
              <span className="text-xs text-muted-foreground">
                Questões sem correção automática precisam ser editadas à mão.
              </span>
              <Button type="button" onClick={() => setConfirmApply(true)} disabled={isBusy || selected.size === 0}>
                {applyMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Wrench className="size-4" />}
                Aplicar correções ({selected.size})
              </Button>
            </div>
          </>
        ))}

      <ConfirmDialog
        open={confirmApply}
        onOpenChange={setConfirmApply}
        title="Aplicar correções?"
        confirmLabel="Gravar correções"
        destructive={false}
        description={`As correções de ${selected.size} questão(ões) serão gravadas no banco.`}
        onConfirm={async () => {
          await applyMutation.mutateAsync(Array.from(selected)).catch(() => undefined);
        }}
      />
    </div>
  );
}

function ReviewedQuestionItem({
  question,
  isSelected,
  onToggle,
}: {
  question: ReviewedQuestion;
  isSelected: boolean;
  onToggle: () => void;
}) {
  const [open, setOpen] = useState(false);
  const fixable = !!question.fixed;

  return (
    <li
      className={cn(
        "rounded-xl border bg-card",
        isSelected ? "border-primary ring-2 ring-primary/20" : fixable ? "border-border" : "border-warning",
      )}
    >
      <div className="flex items-center gap-2 px-3 py-2 text-xs">
        <Checkbox
          checked={isSelected}
          disabled={!fixable}
          onCheckedChange={onToggle}
          aria-label={`Corrigir questão ${question.key}`}
        />
        <span className="font-semibold text-foreground">Questão {question.key}</span>
        <span className="truncate text-muted-foreground">{question.issues.map((issue) => issue.code).join(", ")}</span>
        <span className="ml-auto shrink-0">
          {fixable ? <StatusPill tone="info">Automática</StatusPill> : <StatusPill tone="warning">Manual</StatusPill>}
        </span>
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-label={open ? "Recolher" : "Ver detalhes"}
          className="shrink-0 text-muted-foreground hover:text-foreground"
        >
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>

      {open && (
        <div className="space-y-3 border-t border-border/60 px-3 py-3 text-xs">
          <ul className="space-y-1">
            {question.issues.map((issue) => (
              <li key={`${issue.code}-${issue.field}`} className="flex gap-2">
                {issue.fixable ? (
                  <Wrench className="mt-0.5 size-3.5 shrink-0 text-primary" />
                ) : (
                  <Hand className="mt-0.5 size-3.5 shrink-0 text-warning-strong" />
                )}
                <span>
                  <span className="font-mono text-muted-foreground">[{issue.field}]</span> {issue.message}
                </span>
              </li>
            ))}
          </ul>

          {question.fixed?.content != null && (
            <BeforeAfter
              before={
                <div
                  className="prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: question.original.content ?? "" }}
                />
              }
              after={
                <div
                  className="prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: question.fixed.content }}
                />
              }
            />
          )}
          {question.fixed?.alternatives != null && (
            <BeforeAfter
              before={<JsonBlock value={question.original.alternatives} />}
              after={<JsonBlock value={question.fixed.alternatives} />}
            />
          )}
        </div>
      )}
    </li>
  );
}

function BeforeAfter({ before, after }: { before: React.ReactNode; after: React.ReactNode }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="min-w-0 rounded-lg border border-destructive/20 bg-destructive/5 p-3">
        <p className="mb-2 text-xs font-semibold text-muted-foreground">Antes</p>
        {before}
      </div>
      <div className="min-w-0 rounded-lg border border-success/30 bg-success/5 p-3">
        <p className="mb-2 text-xs font-semibold text-muted-foreground">Depois</p>
        {after}
      </div>
    </div>
  );
}

function JsonBlock({ value }: { value: unknown }) {
  return (
    <pre className="overflow-auto whitespace-pre-wrap font-mono text-xs text-foreground">
      {value === undefined ? "—" : JSON.stringify(value, null, 2)}
    </pre>
  );
}

function LogPanel({ log }: { log: string[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-border">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <Terminal className="size-3.5" />
        Log ({log.length} linhas)
        <ChevronDown className={cn("ml-auto size-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-b-xl bg-primary p-3 font-mono text-xs leading-relaxed text-muted-foreground/50">
          {log.join("\n")}
        </pre>
      )}
    </div>
  );
}
