import { useCallback, useMemo, useRef, useState, type CSSProperties } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CloudAlert, ListPlus, Loader2 } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import Pagination from "@/components/shared/Pagination";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EmptyQuestions } from "@/pages/questoes/components/EmptyQuestions";
import { defaultFilter } from "@/pages/questoes/components/filters/filterOptions";
import {
  DEFAULT_ORDER,
  DEFAULT_PAGE_SIZE,
  parseListState,
  serializeListState,
  type ListState,
} from "@/pages/questoes/components/filters/filterParams";
import QuestionFilters from "@/pages/questoes/components/filters/QuestionFilters";
import GenerateListDialog from "@/pages/questoes/components/GenerateListDialog";
import { QuestionContainer } from "@/pages/questoes/components/QuestionContainer";
import QuestionListToolbar, {
  DEFAULT_FONT_SCALE_INDEX,
  FONT_SCALES,
} from "@/pages/questoes/components/QuestionListToolbar";
import { QuestionSkeleton } from "@/pages/questoes/components/QuestionSkeleton";
import type { Question } from "@/types";
import { fetchQuestions, type Filter } from "@/utils/fetchQuestions";
import { createClient } from "@/utils/supabase/client";

const hrefFor = (state: ListState) => {
  const query = serializeListState(state);
  return query ? `/questoes?${query}` : "/questoes";
};

const QuestionList = () => {
  const [supabase] = useState(createClient);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const listState = useMemo(() => parseListState(searchParams), [searchParams]);
  const { filter, page, pageSize, order } = listState;
  const listTopRef = useRef<HTMLDivElement>(null);

  // Preferências de exibição da lista (barra de ferramentas).
  const [fontScaleIndex, setFontScaleIndex] = useState(DEFAULT_FONT_SCALE_INDEX);
  const [filtersHidden, setFiltersHidden] = useState(false);

  // A URL guarda o estado da lista. Trocar de página entra no histórico; filtrar, não.
  const updateList = useCallback(
    (change: (current: ListState) => Partial<ListState>, replace = true) => {
      // Lê a URL na hora (e não a do último render) para não perder mudanças feitas em sequência.
      const current = parseListState(new URLSearchParams(window.location.search));
      navigate(hrefFor({ ...current, ...change(current) }), { replace, preventScrollReset: true });
    },
    [navigate],
  );

  // Mudar filtro, quantidade por página ou ordem volta para a primeira página.
  const setFilter = useCallback(
    (next: Filter | ((current: Filter) => Filter)) =>
      updateList(({ filter }) => ({ filter: typeof next === "function" ? next(filter) : next, page: 0 })),
    [updateList],
  );

  function goToPage(next: number) {
    updateList(() => ({ page: next }), false);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetPreferences() {
    updateList(() => ({ pageSize: DEFAULT_PAGE_SIZE, order: DEFAULT_ORDER, page: 0 }));
    setFontScaleIndex(DEFAULT_FONT_SCALE_INDEX);
    setFiltersHidden(false);
  }

  const { isPending, isError, isFetching, isPlaceholderData, data, refetch } = useQuery({
    queryKey: ["questions", listState],
    queryFn: () => fetchQuestions({ supabase, page, pageSize, order, ...filter }),
    // Mantém a página anterior na tela enquanto a próxima carrega.
    placeholderData: keepPreviousData,
    retry: 1,
  });

  const questions = (data?.data ?? []) as Question[];
  const totalQuestions = data?.count ?? 0;
  const totalPages = Math.ceil(totalQuestions / pageSize);
  const updating = isFetching && isPlaceholderData;

  return (
    <>
      {/* Faixa cinza com os filtros */}
      {!filtersHidden && (
        <section aria-label="Filtros" className="bg-surface print:hidden">
          <div className="page-container py-5 sm:py-6">
            <QuestionFilters filter={filter} onApply={setFilter} />
          </div>
        </section>
      )}

      <div
        className="page-container pt-6"
        style={{ "--question-font-scale": FONT_SCALES[fontScaleIndex] } as CSSProperties}
      >
        <div ref={listTopRef} className="scroll-mt-20">
          <QuestionListToolbar
            fontScaleIndex={fontScaleIndex}
            onFontScaleIndexChange={setFontScaleIndex}
            pageSize={pageSize}
            onPageSizeChange={(size) => updateList(() => ({ pageSize: size, page: 0 }))}
            order={order}
            onOrderChange={(next) => updateList(() => ({ order: next, page: 0 }))}
            filtersHidden={filtersHidden}
            onFiltersHiddenChange={setFiltersHidden}
            onReset={resetPreferences}
          >
            <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
              {isPending || updating ? (
                <>
                  <Loader2 className="size-4 animate-spin text-primary" />
                  Buscando questões...
                </>
              ) : isError ? (
                "Busca não concluída"
              ) : (
                <span>
                  <strong className="font-semibold tabular-nums text-foreground">
                    {totalQuestions.toLocaleString("pt-BR")}
                  </strong>{" "}
                  {totalQuestions === 1 ? "questão" : "questões"}
                </span>
              )}
            </p>
            {filtersHidden && (
              <button
                type="button"
                onClick={() => setFiltersHidden(false)}
                className="text-sm font-medium text-primary-soft-foreground hover:underline"
              >
                Mostrar filtros
              </button>
            )}
            <GenerateListDialog initialFilter={filter}>
              <Button variant="soft" size="sm" disabled={isPending || totalQuestions === 0}>
                <ListPlus />
                Gerar lista
              </Button>
            </GenerateListDialog>
          </QuestionListToolbar>
        </div>

        {isPending && (
          <div className="flex flex-col">
            {[...Array(3)].map((_, index) => (
              <QuestionSkeleton key={index} />
            ))}
          </div>
        )}

        {isError && (
          <EmptyQuestions
            icon={CloudAlert}
            title="Não foi possível carregar as questões"
            description="Verifique sua conexão e tente de novo."
          >
            <Button onClick={() => refetch()} disabled={isFetching}>
              Tentar novamente
            </Button>
            {page > 0 && (
              <Button variant="outline" onClick={() => goToPage(0)}>
                Ir para a primeira página
              </Button>
            )}
          </EmptyQuestions>
        )}

        {!isError && data && totalQuestions > 0 && (
          <>
            <ul
              aria-busy={updating}
              className={cn(
                "mt-4 flex flex-col gap-4 transition-opacity",
                updating && "pointer-events-none opacity-50",
              )}
            >
              {questions.map((question, index) => (
                <li key={question.id}>
                  <QuestionContainer question={question} index={page * pageSize + index} />
                </li>
              ))}
            </ul>

            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={goToPage}
              hrefFor={(next) => hrefFor({ ...listState, page: next })}
              disabled={updating}
            />
          </>
        )}

        {!isError && data && totalQuestions === 0 && (
          <EmptyQuestions>
            <Button variant="outline" onClick={() => setFilter({ ...defaultFilter, search: "" })}>
              Limpar filtros
            </Button>
          </EmptyQuestions>
        )}
      </div>
    </>
  );
};

export default QuestionList;
