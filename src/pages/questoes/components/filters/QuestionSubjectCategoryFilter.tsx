import { useState } from "react";
import { ChevronDown, ChevronRight, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { Option } from "@/components/ui/multiselect";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { Filter as FilterType } from "@/utils/fetchQuestions";
import type { SubjectData } from "@/hooks/useQuestionFilterOptions";

type QuestionSubjectCategoryFilterProps = {
  /** Árvore disciplina > assunto > subassunto (vem das questões cadastradas). */
  subjects: SubjectData[];
  /** A árvore ainda está carregando. */
  loading?: boolean;
  filter: FilterType;
  onChangeFilter: (newFilter: FilterType) => void;
  classNames?: string;
  modal?: boolean;
  popoverContentClassName?: string;
  /** Substitui o visual padrão do botão que abre a lista. */
  triggerClassName?: string;
  /** Texto do botão quando nada está marcado. */
  placeholder?: string;
};

const CHECKBOX_CLASS = "border-border data-checked:border-primary data-checked:bg-primary";
const subjectKey = (name: string) => `subject-${name}`;

function toggleOption(current: Option[] | null, value: string) {
  const list = current ?? [];
  const next = list.some((item) => item.value === value)
    ? list.filter((item) => item.value !== value)
    : [...list, { value, label: value }];
  return next.length > 0 ? next : null;
}

export default function QuestionSubjectCategoryFilter({
  subjects: allSubjects,
  loading = false,
  filter,
  onChangeFilter,
  classNames = "max-h-[400px]",
  modal = false,
  popoverContentClassName,
  triggerClassName,
  placeholder = "Filtrar assunto",
}: QuestionSubjectCategoryFilterProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const selectedSubjectNames = filter.subject?.map((s) => s.value) ?? [];
  const query = searchQuery.toLowerCase();
  const activeCount =
    (filter.subject?.length ?? 0) + (filter.category?.length ?? 0) + (filter.subcategory?.length ?? 0);

  const matches = (text: string) => text.toLowerCase().includes(query);

  /** Ao buscar, expande as matérias e assuntos que contêm o termo. */
  function handleSearchChange(value: string) {
    setSearchQuery(value);
    const normalized = value.toLowerCase();
    if (!normalized) return;

    const next = new Set<string>();
    for (const subject of allSubjects) {
      for (const category of subject.categories) {
        if (
          category.category.toLowerCase().includes(normalized) ||
          category.subcategories.some((sub) => sub.toLowerCase().includes(normalized))
        ) {
          next.add(subjectKey(subject.name));
          next.add(category.category);
        }
      }
    }
    setExpanded(next);
  }

  const filteredSubjects = allSubjects.filter(
    (subject) =>
      matches(subject.name) ||
      subject.categories.some((category) => matches(category.category) || category.subcategories.some(matches)),
  );

  function toggleExpanded(key: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function handleSubjectToggle(subjectName: string) {
    const wasSelected = selectedSubjectNames.includes(subjectName);

    setExpanded((prev) => {
      const next = new Set(prev);
      if (wasSelected) {
        next.delete(subjectKey(subjectName));
        allSubjects.find((s) => s.name === subjectName)?.categories.forEach((cat) => next.delete(cat.category));
      } else {
        next.add(subjectKey(subjectName));
      }
      return next;
    });

    onChangeFilter({
      ...filter,
      subject: toggleOption(filter.subject, subjectName),
      category: null,
      subcategory: null,
    });
  }

  function handleCategoryToggle(categoryName: string) {
    const wasSelected = filter.category?.some((c) => c.value === categoryName) ?? false;

    setExpanded((prev) => {
      const next = new Set(prev);
      if (wasSelected) next.delete(categoryName);
      else next.add(categoryName);
      return next;
    });

    onChangeFilter({ ...filter, category: toggleOption(filter.category, categoryName), subcategory: null });
  }

  function handleSubcategoryToggle(subcategoryName: string) {
    onChangeFilter({ ...filter, subcategory: toggleOption(filter.subcategory, subcategoryName) });
  }

  return (
    <div className="w-full min-w-0">
      <Popover modal={modal}>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              className={
                triggerClassName ??
                "flex h-10 w-full items-center justify-between gap-2 rounded-lg border-border bg-background px-3 font-normal text-muted-foreground transition-colors hover:border-foreground/20 hover:bg-background"
              }
            />
          }
        >
          <span className={cn("truncate", activeCount > 0 && "font-medium text-primary-soft-foreground")}>
            {activeCount > 0 ? `${placeholder} (${activeCount})` : placeholder}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </PopoverTrigger>

        <PopoverContent
          className={cn(
            "w-[calc(100vw-2rem)] max-w-[400px] gap-0 overflow-hidden rounded-lg border border-border bg-popover p-0 text-popover-foreground shadow-lg",
            popoverContentClassName,
          )}
          align="start"
          side="bottom"
        >
          <div className="border-b border-border/60 p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Pesquisar assunto, categoria ou subcategoria"
                value={searchQuery}
                onChange={(event) => handleSearchChange(event.target.value)}
                className="w-full rounded-lg border border-border bg-background py-2 pl-10 pr-3 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div className={cn("overflow-y-auto", classNames)}>
            {filteredSubjects.map((subject) => {
              const categories = subject.categories;
              const isSubjectSelected = selectedSubjectNames.includes(subject.name);
              const filteredCategories = query
                ? categories.filter((category) => matches(category.category) || category.subcategories.some(matches))
                : categories;

              return (
                <div key={subject.name} className="border-b border-border/60 last:border-b-0">
                  <div
                    className={cn(
                      "flex cursor-pointer items-center gap-3 px-4 py-2 transition-colors",
                      isSubjectSelected ? "bg-primary-soft" : "hover:bg-muted/50",
                    )}
                    onClick={() => handleSubjectToggle(subject.name)}
                  >
                    <Checkbox
                      checked={isSubjectSelected}
                      onClick={(event) => event.stopPropagation()}
                      onCheckedChange={() => handleSubjectToggle(subject.name)}
                      aria-label={subject.name}
                      className={cn(CHECKBOX_CLASS, "h-4 w-4")}
                    />

                    <span
                      className={cn(
                        "flex-1 text-sm font-medium",
                        isSubjectSelected ? "text-primary-soft-foreground" : "text-foreground/85",
                      )}
                    >
                      {subject.name}
                    </span>

                    {filteredCategories.length > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={expanded.has(subjectKey(subject.name)) ? "Recolher" : "Expandir"}
                        className="h-8 w-8 shrink-0 p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleExpanded(subjectKey(subject.name));
                        }}
                      >
                        {expanded.has(subjectKey(subject.name)) ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </Button>
                    )}
                  </div>

                  {expanded.has(subjectKey(subject.name)) && (
                    <div className="bg-muted/30">
                      {filteredCategories.map((category) => {
                        const isCategorySelected = filter.category?.some((c) => c.value === category.category) ?? false;
                        const allSubcategories = category.subcategories;
                        const filteredSubcategories = query ? allSubcategories.filter(matches) : allSubcategories;

                        return (
                          <div key={category.category} className="border-b border-border/50 last:border-b-0">
                            <div
                              className={cn(
                                "ml-4 flex cursor-pointer items-center gap-3 px-4 py-2 transition-colors",
                                isCategorySelected ? "bg-primary/10" : "hover:bg-muted",
                              )}
                              onClick={() => handleCategoryToggle(category.category)}
                            >
                              <Checkbox
                                checked={isCategorySelected}
                                onClick={(event) => event.stopPropagation()}
                                onCheckedChange={() => handleCategoryToggle(category.category)}
                                aria-label={category.category}
                                className={cn(CHECKBOX_CLASS, "h-3.5 w-3.5")}
                              />

                              <span
                                className={cn(
                                  "flex-1 text-sm",
                                  isCategorySelected ? "font-medium text-primary-soft-foreground" : "text-foreground",
                                )}
                              >
                                {category.category}
                              </span>

                              {filteredSubcategories.length > 0 && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-label={expanded.has(category.category) ? "Recolher" : "Expandir"}
                                  className="h-6 w-6 shrink-0 p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    toggleExpanded(category.category);
                                  }}
                                >
                                  {expanded.has(category.category) ? (
                                    <ChevronDown className="h-3 w-3" />
                                  ) : (
                                    <ChevronRight className="h-3 w-3" />
                                  )}
                                </Button>
                              )}
                            </div>

                            {expanded.has(category.category) && (
                              <div className="ml-10">
                                {filteredSubcategories.map((subcategory) => {
                                  const isSubcategorySelected =
                                    filter.subcategory?.some((sc) => sc.value === subcategory) ?? false;

                                  return (
                                    <div
                                      key={subcategory}
                                      className={cn(
                                        "flex cursor-pointer items-center gap-3 px-4 py-2 transition-colors",
                                        isSubcategorySelected ? "bg-primary-soft" : "hover:bg-muted",
                                      )}
                                      onClick={() => handleSubcategoryToggle(subcategory)}
                                    >
                                      <Checkbox
                                        checked={isSubcategorySelected}
                                        onClick={(event) => event.stopPropagation()}
                                        onCheckedChange={() => handleSubcategoryToggle(subcategory)}
                                        aria-label={subcategory}
                                        className={cn(CHECKBOX_CLASS, "h-3.5 w-3.5")}
                                      />

                                      <span
                                        className={cn(
                                          "flex-1 text-xs",
                                          isSubcategorySelected
                                            ? "text-primary-soft-foreground"
                                            : "text-muted-foreground",
                                        )}
                                      >
                                        {subcategory}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {filteredSubjects.length === 0 && (
              <div className="p-8 text-center text-muted-foreground">
                <div className="flex flex-col items-center gap-2">
                  <Search className="h-8 w-8 opacity-50" />
                  <span className="text-sm">
                    {loading
                      ? "Carregando disciplinas..."
                      : searchQuery
                        ? `Nenhum resultado para "${searchQuery}"`
                        : "Nenhuma disciplina disponível."}
                  </span>
                </div>
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
