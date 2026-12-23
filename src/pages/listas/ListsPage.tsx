import { useMemo, useState } from "react";
import { Loader2, Plus, Sparkles } from "lucide-react";

import { useListsStore } from "@/providers/ListStoreProvider";
import type { UserListWithQuestionsAnswered } from "@/types";

import { Button } from "@/components/ui/button";
import CreateListButton from "@/components/shared/CreateListButton";
import SearchField from "@/components/shared/SearchField";
import SectionTabs from "@/components/shared/SectionTabs";
import SegmentedControl from "@/components/shared/SegmentedControl";
import GenerateListDialog from "@/pages/questoes/components/GenerateListDialog";
import ResumeListCard from "@/pages/listas/components/ResumeListCard";
import FilterSelect from "@/components/shared/FilterSelect";
import FilterEmptyState from "@/components/shared/FilterEmptyState";
import EmptyListState from "@/pages/listas/components/EmptyListState";
import ListCard from "@/pages/listas/components/ListCard";
import ListsOverviewPanel from "@/pages/listas/components/ListsOverviewPanel";
import PublicListsComingSoon from "@/pages/listas/components/PublicListsComingSoon";
import PageHeader from "@/components/shared/PageHeader";
import { usePageTitle } from "@/hooks/usePageTitle";
import SubjectChips from "@/pages/listas/components/SubjectChips";
import { getListProgress, type ListStatus } from "@/pages/listas/components/listProgress";

type ListSort = "newest" | "oldest" | "progress" | "name_asc";
type ListTab = "mine" | "public";
type StatusFilter = "all" | ListStatus;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "in_progress", label: "Em andamento" },
  { value: "not_started", label: "Não iniciadas" },
  { value: "completed", label: "Concluídas" },
];

export default function ListsPage() {
  usePageTitle("Listas");
  const lists = useListsStore((state) => state.lists);
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortOrder, setSortOrder] = useState<ListSort>("newest");
  const [activeTab, setActiveTab] = useState<ListTab>("mine");

  const subjectCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const list of lists ?? []) {
      counts.set(list.tag, (counts.get(list.tag) ?? 0) + 1);
    }
    return counts;
  }, [lists]);

  // Lista em andamento mais recente, sugerida em "Retome de onde parou".
  const resumeList = useMemo(
    () =>
      (lists ?? [])
        .filter((list) => getListProgress(list).status === "in_progress")
        .sort((a, b) => compareLists(a, b, "newest"))[0],
    [lists],
  );

  const filteredLists = useMemo(() => {
    const term = search.toLowerCase().trim();

    return (lists ?? [])
      .filter(
        (list) =>
          (!term || list.name.toLowerCase().includes(term)) &&
          (subjectFilter === "all" || list.tag === subjectFilter) &&
          (statusFilter === "all" || getListProgress(list).status === statusFilter),
      )
      .sort((a, b) => compareLists(a, b, sortOrder));
  }, [lists, search, subjectFilter, statusFilter, sortOrder]);

  return (
    <main className="w-full pb-12">
      <PageHeader
        breadcrumb={[{ label: "Minhas listas" }]}
        title="Minhas listas"
        description="Separe questões por assunto e acompanhe quanto falta em cada lista."
        actions={
          <>
            <GenerateListDialog>
              <Button variant="outline" className="h-10 px-4">
                <Sparkles className="size-4" />
                Gerar lista
              </Button>
            </GenerateListDialog>
            <CreateListButton>
              <Button className="h-10 px-4">
                <Plus className="size-4" />
                Nova lista
              </Button>
            </CreateListButton>
          </>
        }
      />

      <div className="page-container flex flex-col gap-6">
        {resumeList && <ResumeListCard list={resumeList} />}
        {lists && lists.length > 0 && <ListsOverviewPanel lists={lists} />}

        <SectionTabs
          ariaLabel="Seção de listas"
          value={activeTab}
          onValueChange={setActiveTab}
          tabs={[
            { value: "mine", label: "Minhas listas", badge: lists?.length ?? 0 },
            { value: "public", label: "Listas públicas", badge: "Em breve" },
          ]}
        />

        {lists === null ? (
          <div className="flex w-full items-center justify-center py-16">
            <Loader2 className="size-5 animate-spin text-muted-foreground" aria-label="Carregando listas" />
          </div>
        ) : (
          <section aria-label="Listas" className="flex flex-col gap-5">
            {activeTab === "public" ? (
              <PublicListsComingSoon />
            ) : lists.length === 0 ? (
              <EmptyListState />
            ) : (
              <>
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <SearchField
                      value={search}
                      onChange={setSearch}
                      placeholder="Buscar listas"
                      label="Buscar listas"
                      className="sm:w-72"
                    />
                    <FilterSelect
                      ariaLabel="Ordenar listas"
                      value={sortOrder}
                      onChange={(value) => setSortOrder(value as ListSort)}
                      defaultValue="newest"
                      defaultLabel="Mais recentes"
                    >
                      <option value="oldest">Mais antigas</option>
                      <option value="progress">Maior progresso</option>
                      <option value="name_asc">A–Z</option>
                    </FilterSelect>
                  </div>
                  <SegmentedControl
                    ariaLabel="Filtrar por status"
                    options={STATUS_FILTERS}
                    value={statusFilter}
                    onChange={setStatusFilter}
                  />
                </div>
                <SubjectChips
                  counts={subjectCounts}
                  total={lists.length}
                  value={subjectFilter}
                  onChange={setSubjectFilter}
                />

                {filteredLists.length > 0 ? (
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {filteredLists.map((list) => (
                      <ListCard key={list.id} list={list} />
                    ))}
                  </div>
                ) : (
                  <FilterEmptyState message="Tente mudar os filtros ou a busca para encontrar outras listas." />
                )}
              </>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

function compareLists(a: UserListWithQuestionsAnswered, b: UserListWithQuestionsAnswered, sortOrder: ListSort) {
  if (sortOrder === "name_asc") return a.name.localeCompare(b.name, "pt-BR");
  if (sortOrder === "progress") return getListProgress(b).percent - getListProgress(a).percent;

  const dateDifference = Date.parse(b.created_at) - Date.parse(a.created_at);
  return sortOrder === "newest" ? dateDifference : -dateDifference;
}
