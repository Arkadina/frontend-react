import { type FormEvent, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useHotkeys } from "react-hotkeys-hook";
import { useNavigate } from "react-router-dom";

import { SearchIcon, XIcon, FileTextIcon, ClipboardListIcon, ArrowRightIcon, Loader2Icon } from "lucide-react";

import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/client";
import { useDebounce } from "@uidotdev/usehooks";
import InstitutionLogo from "@/components/shared/InstitutionLogo";

// A busca por conteúdo não traz instituição e ano, por isso são opcionais.
type QuestionResult = {
  id: number;
  statement: string | null;
  content: string | null;
  subject: string | null;
  institution?: string | null;
  year?: string | null;
};
type ExamResult = Awaited<ReturnType<typeof searchExams>>[number];

/** Remove caracteres que quebram o filtro `or`/`ilike` do PostgREST. */
function normalizeSearchTerm(search: string) {
  return search.trim().replace(/[%(),]/g, " ");
}

async function searchExams(search: string) {
  const term = normalizeSearchTerm(search);
  if (!term) return [];

  const { data, error } = await createClient()
    .from("exams_series")
    .select("id, title, institution, year, type")
    .or(`title.ilike.%${term}%,institution.ilike.%${term}%,type.ilike.%${term}%`)
    .order("year", { ascending: false })
    .limit(5);

  if (error) {
    console.error("Erro ao buscar exames:", error);
    return [];
  }

  return data ?? [];
}

/** Procura primeiro pelo enunciado (statement) e, se nada for encontrado, pelo conteúdo. */
async function searchQuestions(search: string): Promise<QuestionResult[]> {
  const term = normalizeSearchTerm(search);
  if (!term) return [];

  const supabase = createClient();
  const { data: statementResults, error: statementError } = await supabase
    .from("questions")
    .select("id, statement, content, subject, institution, year")
    .ilike("statement", `%${term}%`)
    .limit(5);

  if (statementError) {
    console.error("Erro ao buscar questões:", statementError);
    return [];
  }

  if (statementResults && statementResults.length > 0) {
    return statementResults;
  }

  const { data: contentResults, error: contentError } = await supabase
    .from("questions")
    .select("id, statement, content, subject")
    .ilike("content", `%${term}%`)
    .limit(5);

  if (contentError) {
    console.error("Erro ao buscar questões:", contentError);
    return [];
  }

  return contentResults ?? [];
}

function HeaderSearchBox() {
  const navigate = useNavigate();

  const [value, setValue] = useState("");
  const [focusedInput, setFocusedInput] = useState(false);

  const [questions, setQuestions] = useState<QuestionResult[]>([]);
  const [exams, setExams] = useState<ExamResult[]>([]);
  const [loading, setLoading] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const debouncedSearch = useDebounce(value, 600);

  useHotkeys(["slash", "meta+k", "ctrl+k"], (e) => {
    e.preventDefault();
    e.stopPropagation();

    inputRef.current?.focus();
  });

  // Busca automaticamente após o debounce.
  useEffect(() => {
    const search = debouncedSearch.trim();

    if (!search) {
      setQuestions([]);
      setExams([]);
      return;
    }

    let cancelled = false;

    async function performSearch() {
      setLoading(true);

      try {
        const [questionsResult, examsResult] = await Promise.all([searchQuestions(search), searchExams(search)]);

        if (cancelled) return;

        setQuestions(questionsResult);
        setExams(examsResult);
      } catch (error) {
        console.error("Erro na busca:", error);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    performSearch();

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch]);

  function handleOnChangeValue(e: React.ChangeEvent<HTMLInputElement>) {
    setValue(e.target.value);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    goToResults();
  }

  function goToResults() {
    inputRef.current?.blur();
    const search = value.trim();

    navigate(search ? `/questoes?search=${encodeURIComponent(search)}` : "/questoes");
  }

  function handleQuestionClick(id: number) {
    navigate(`/questoes/${id}`);
  }

  function handleExamClick(id: string) {
    navigate(`/simulados/${id}`);
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="relative flex min-w-0 flex-1 justify-center px-2 sm:px-4"
    >
      <form
        onSubmit={handleSubmit}
        className={cn(
          "group relative z-50 flex h-10 w-full max-w-[640px] items-center rounded-xl border bg-muted/80 px-3 text-foreground transition-all",
          "border-transparent hover:border-border hover:bg-background",
          focusedInput && "border-border bg-background",
        )}
      >
        <button
          type="submit"
          aria-label="Buscar"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <SearchIcon className="h-4 w-4" />
        </button>

        <input
          ref={inputRef}
          value={value}
          onChange={handleOnChangeValue}
          onFocus={() => setFocusedInput(true)}
          onBlur={() => {
            setTimeout(() => setFocusedInput(false), 120);
          }}
          aria-label="Buscar"
          placeholder="Buscar questões por conteúdo, prova ou assunto"
          className="min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-muted-foreground"
        />

        {value ? (
          <button
            type="button"
            aria-label="Limpar busca"
            onClick={() => {
              setValue("");
              inputRef.current?.focus();
            }}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <XIcon className="h-4 w-4" />
          </button>
        ) : (
          <kbd
            onClick={() => inputRef.current?.focus()}
            className="hidden cursor-text rounded-md border border-border bg-background px-1.5 py-0.5 text-xs font-medium text-muted-foreground sm:inline-flex"
          >
            /
          </kbd>
        )}
      </form>

      <AnimatePresence>
        {focusedInput && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-x-2 top-[46px] z-40 mx-auto max-w-[640px] overflow-hidden rounded-xl border border-border bg-popover shadow-md sm:inset-x-4"
          >
            {loading ? (
              <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-muted-foreground">
                <Loader2Icon className="h-4 w-4 animate-spin" />
                Buscando…
              </div>
            ) : !value.trim() ? (
              <div className="p-2">
                <div className="px-3 py-2 text-xs font-semibold text-muted-foreground">
                  Comece a digitar para pesquisar
                </div>

                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    navigate("/questoes");
                  }}
                  className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-muted/50"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/50 text-foreground/75 transition-colors group-hover:border-border group-hover:bg-card dark:border-transparent">
                    <FileTextIcon className="h-4 w-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">Explorar questões</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">Navegue por todas as questões</p>
                  </div>

                  <ArrowRightIcon className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                </button>

                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    navigate("/simulados");
                  }}
                  className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-muted/50"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/50 text-foreground/75 transition-colors group-hover:border-border group-hover:bg-card dark:border-transparent">
                    <ClipboardListIcon className="h-4 w-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">Explorar simulados</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">Encontre provas e simulados</p>
                  </div>

                  <ArrowRightIcon className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                </button>
              </div>
            ) : questions.length === 0 && exams.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-muted/50 text-muted-foreground">
                  <SearchIcon className="h-4 w-4" />
                </div>

                <p className="text-sm font-medium text-foreground">Nenhum resultado encontrado</p>
                <p className="mt-1 text-xs text-muted-foreground">Tente buscar por outro termo.</p>
              </div>
            ) : (
              <div className="max-h-[420px] overflow-y-auto overscroll-contain">
                {/* QUESTÕES */}
                {questions.length > 0 && (
                  <div className="p-2">
                    <div className="px-3 py-2 text-xs font-semibold text-muted-foreground">Questões</div>

                    {questions.map((question) => (
                      <button
                        key={question.id}
                        type="button"
                        onMouseDown={() => handleQuestionClick(question.id)}
                        className="group flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-primary-soft/70"
                      >
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/50 text-muted-foreground transition-colors group-hover:border-primary/20 group-hover:bg-card dark:border-transparent">
                          <FileTextIcon className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm font-medium leading-5 text-foreground">
                            {question.statement}
                          </p>

                          <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
                            {question.institution && <span className="font-medium">{question.institution}</span>}

                            {question.institution && question.year && (
                              <span className="text-muted-foreground/50">·</span>
                            )}

                            {question.year && <span>{question.year}</span>}

                            {question.subject && (
                              <>
                                {(question.institution || question.year) && (
                                  <span className="text-muted-foreground/50">·</span>
                                )}
                                <span className="font-medium text-foreground/75">{question.subject}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <ArrowRightIcon className="mt-2 h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                      </button>
                    ))}
                  </div>
                )}

                {/* EXAMES */}
                {exams.length > 0 && (
                  <div className="border-t border-border p-2">
                    <div className="px-3 py-2 text-xs font-semibold text-muted-foreground">Simulados</div>

                    {exams.map((exam) => (
                      <button
                        key={exam.id}
                        type="button"
                        onMouseDown={() => handleExamClick(exam.id)}
                        className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-primary-soft/70"
                      >
                        <InstitutionLogo institution={exam.institution} className="size-9" />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">{exam.title}</p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {[exam.institution, exam.year, exam.type].filter(Boolean).join(" · ")}
                          </p>
                        </div>

                        <ArrowRightIcon className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                      </button>
                    ))}
                  </div>
                )}

                {/* VER TODOS */}
                <div className="border-t border-border bg-muted/50 p-2">
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      goToResults();
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-foreground/85 transition-colors hover:bg-muted"
                  >
                    <span className="min-w-0 truncate">Ver todos os resultados para "{value}"</span>

                    <ArrowRightIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default HeaderSearchBox;
