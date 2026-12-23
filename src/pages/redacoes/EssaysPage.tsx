import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowRight, BookOpen, Check, PenLine } from "lucide-react";

import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";

import { EssaysSkeleton } from "@/pages/redacoes/components/EssaysSkeleton";
import type { Essay } from "@/types/essay";
import EssayReader from "@/pages/redacoes/components/EssayReader";
import EssayCard, { type EssayStatus } from "@/pages/redacoes/components/EssayCard";
import PageHeader from "@/components/shared/PageHeader";
import SearchField from "@/components/shared/SearchField";
import SectionTabs from "@/components/shared/SectionTabs";
import SegmentedControl from "@/components/shared/SegmentedControl";
import SummaryStats from "@/components/shared/SummaryStats";
import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";
import { formatNumber, plural } from "@/utils/format";
import CreateEssayDialog from "@/pages/redacoes/components/dialog/CreateEssayDialog";
import { normalizeEssayTexts } from "@/pages/redacoes/utils/normalizeEssayTexts";

type Tab = "explore" | "mine";
type StatusFilterValue = "all" | "in_progress" | "completed";

export default function RedacoesPage() {
  usePageTitle("Redações");
  const supabase = useMemo(() => createClient(), []);
  const navigate = useNavigate();
  const user = useUserStore((state) => state.user);

  const [essays, setEssays] = useState<Essay[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [selectedEssayId, setSelectedEssayId] = useState<string | null>(null);
  const [isReaderOpen, setIsReaderOpen] = useState(false);
  const [isStartingEssay, setIsStartingEssay] = useState(false);

  const [tab, setTab] = useState<Tab>("explore");
  const [query, setQuery] = useState("");

  const [institutionFilter, setInstitutionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("all");

  const OPTIONS: { value: StatusFilterValue; label: string }[] = [
    { value: "all", label: "Todos os temas" },
    { value: "in_progress", label: "Em andamento" },
    { value: "completed", label: "Concluídas" },
  ];

  const [progress, setProgress] = useState<Record<string, Exclude<EssayStatus, "not_started">>>({});
  const [userEssayIds, setUserEssayIds] = useState<Record<string, string>>({});
  const [userEssayEntries, setUserEssayEntries] = useState<{ id: string; essayId: string; status: EssayStatus }[]>([]);
  const [userEssayCounts, setUserEssayCounts] = useState({
    total: 0,
    inProgress: 0,
    completed: 0,
  });

  useEffect(() => {
    let isMounted = true;

    // Load user essays

    async function loadUserEssays() {
      if (!user) {
        setProgress({});
        setUserEssayIds({});
        setUserEssayEntries([]);
        setUserEssayCounts({ total: 0, inProgress: 0, completed: 0 });
        return;
      }

      const { data, error } = await supabase
        .from("essays_users")
        .select("id, essay_id, status")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!isMounted) return;

      if (error) {
        console.error("Erro ao buscar redações do usuário:", error);
        toast.error("Não foi possível carregar suas redações.");
        return;
      }

      const linkedEssays = (data ?? []).filter((userEssay) => userEssay.essay_id !== null);
      setUserEssayCounts({
        total: linkedEssays.length,
        inProgress: linkedEssays.filter((userEssay) => userEssay.status === "in_progress").length,
        completed: linkedEssays.filter((userEssay) => userEssay.status === "completed").length,
      });

      setUserEssayEntries(
        linkedEssays.map((userEssay) => ({
          id: String(userEssay.id),
          essayId: String(userEssay.essay_id),
          status:
            userEssay.status === "completed"
              ? "completed"
              : userEssay.status === "in_progress"
                ? "in_progress"
                : "not_started",
        })),
      );

      const nextProgress: Record<string, Exclude<EssayStatus, "not_started">> = {};
      const nextUserEssayIds: Record<string, string> = {};

      for (const userEssay of linkedEssays) {
        if (userEssay.essay_id === null) continue;

        const essayId = String(userEssay.essay_id);
        if (nextUserEssayIds[essayId]) continue;

        nextUserEssayIds[essayId] = String(userEssay.id);
        if (userEssay.status === "in_progress" || userEssay.status === "completed") {
          nextProgress[essayId] = userEssay.status;
        }
      }

      setProgress(nextProgress);
      setUserEssayIds(nextUserEssayIds);
    }

    loadUserEssays();

    return () => {
      isMounted = false;
    };
  }, [supabase, user]);

  // Buscar redações
  useEffect(() => {
    let isMounted = true;

    async function loadEssays() {
      setIsLoading(true);
      setLoadError("");

      const { data, error } = await supabase.from("essays").select("*").order("year", { ascending: false });

      if (!isMounted) return;

      if (error) {
        console.error("Erro ao buscar redações:", error);
        setLoadError(error.message);
        setEssays([]);
        setIsLoading(false);
        return;
      }

      const normalized = (data ?? []).map((essay) => ({
        ...essay,
        id: String(essay.id),
        year: Number(essay.year),
        texts: normalizeEssayTexts(essay.texts),
      })) as Essay[];

      setEssays(normalized);
      setSelectedEssayId(null);
      setIsLoading(false);
    }

    loadEssays();

    return () => {
      isMounted = false;
    };
  }, [supabase]);

  // Resetar filtros
  function resetFilters() {
    setTab("explore");
    setQuery("");
    setInstitutionFilter("all");
    setStatusFilter("all");
  }

  // Atualizar redação
  function handleUpdated(essay: Essay) {
    const normalized = {
      ...essay,
      id: String(essay.id),
      year: Number(essay.year),
      texts: normalizeEssayTexts(essay.texts),
    };

    setEssays((current) => current.map((item) => (item.id === normalized.id ? normalized : item)));
  }

  // Criar redação
  function handleCreated(essay: Essay) {
    const normalized = {
      ...essay,
      id: String(essay.id),
      texts: normalizeEssayTexts(essay.texts),
    };

    setEssays((current) => [normalized, ...current]);
    setSelectedEssayId(normalized.id);
    setQuery("");
    setIsReaderOpen(true);
  }

  // Excluir redação
  function handleDeleted(id: string) {
    setEssays((current) => current.filter((item) => item.id !== id));

    if (selectedEssayId === id) {
      setSelectedEssayId(null);
      setIsReaderOpen(false);
    }
  }

  // Estatísticas
  const myEssaysCount = userEssayCounts.total;
  const completedCount = userEssayCounts.completed;
  const inProgressCount = userEssayCounts.inProgress;

  // Instituições disponíveis (máximo de 5)
  const institutions = useMemo(
    () => Array.from(new Set(essays.map((essay) => essay.institution))).slice(0, 5),
    [essays],
  );

  // Filtrar redações conforme a aba selecionada
  const visibleEssays = useMemo(() => {
    const term = query.trim().toLowerCase();

    return essays.filter((essay) => {
      // Filtros de Minhas redações
      if (tab === "mine") {
        if (!progress[essay.id]) return false;

        if (statusFilter !== "all" && progress[essay.id] !== statusFilter) {
          return false;
        }
      }

      // Filtro de instituição em Explorar temas
      if (tab === "explore" && institutionFilter !== "all" && essay.institution !== institutionFilter) {
        return false;
      }

      // Pesquisa
      if (!term) return true;

      return (
        essay.institution.toLowerCase().includes(term) ||
        essay.title.toLowerCase().includes(term) ||
        String(essay.year).includes(term)
      );
    });
  }, [essays, tab, statusFilter, institutionFilter, query, progress]);

  const visibleUserEssays = useMemo(() => {
    const term = query.trim().toLowerCase();

    return userEssayEntries.flatMap((entry) => {
      const essay = essays.find((item) => item.id === entry.essayId);
      if (!essay) return [];
      if (statusFilter !== "all" && entry.status !== statusFilter) return [];
      if (
        term &&
        !essay.institution.toLowerCase().includes(term) &&
        !essay.title.toLowerCase().includes(term) &&
        !String(essay.year).includes(term)
      ) {
        return [];
      }

      return [{ essay, userEssayId: entry.id, status: entry.status }];
    });
  }, [essays, query, statusFilter, userEssayEntries]);

  // Redação selecionada
  const selectedEssay = visibleEssays.find((essay) => essay.id === selectedEssayId);

  const selectedIndex = visibleEssays.findIndex((essay) => essay.id === selectedEssay?.id);

  const prevEssay = selectedIndex > 0 ? visibleEssays[selectedIndex - 1] : undefined;

  const nextEssay = selectedIndex >= 0 ? visibleEssays[selectedIndex + 1] : undefined;

  function selectEssay(id: string | null, userEssayId?: string) {
    if (userEssayId) {
      navigate(`/redacoes/${userEssayId}`);
      return;
    }

    setSelectedEssayId(id);
    setIsReaderOpen(true);
  }

  async function handleStartEssay(essay: Essay) {
    if (!user) {
      toast.error("Entre na sua conta para começar uma redação.");
      return;
    }

    const essayId = Number(essay.id);
    if (!Number.isSafeInteger(essayId)) {
      toast.error("Não foi possível identificar esta proposta.");
      return;
    }

    setIsStartingEssay(true);

    const { data, error } = await supabase
      .from("essays_users")
      .insert({
        essay_id: essayId,
        user_id: user.id,
        content: "",
        status: "in_progress",
        is_private: "true",
      })
      .select("id")
      .single();

    if (error) {
      console.error("Erro ao iniciar redação:", error);
      toast.error("Não foi possível iniciar sua redação. Tente novamente.");
      setIsStartingEssay(false);
      return;
    }

    navigate(`/redacoes/${data.id}`);
  }

  const isAdmin = Boolean(user && user.role === "admin");
  const isMine = tab === "mine";

  // Loading
  if (isLoading) return <EssaysSkeleton isAdmin={isAdmin} />;

  const header = (
    <PageHeader
      breadcrumb={[{ label: "Redações" }]}
      title="Redações"
      description="Escolha um tema, escreva seu texto e receba a correção por competência."
      actions={isAdmin && <CreateEssayDialog onCreated={handleCreated} />}
    />
  );

  // Nenhuma redação disponível
  if (!essays.length) {
    return (
      <main className="w-full pb-12">
        {header}
        <div className="page-container">
          <div className="rounded-xl border border-dashed border-border px-6 py-14 text-center">
            <h2 className="font-semibold">
              {loadError ? "Não foi possível carregar os temas" : "Nenhum tema disponível"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {loadError ? "Atualize a página para tentar de novo." : "Novos temas serão adicionados em breve."}
            </p>
          </div>
        </div>
      </main>
    );
  }

  const featuredEssay = essays[0];

  return (
    <main className="w-full pb-12">
      {header}

      <div className="page-container flex flex-col gap-6">
        <SummaryStats
          label="Resumo das redações"
          stats={[
            { label: "Temas para explorar", value: formatNumber(essays.length), icon: BookOpen },
            { label: "Em andamento", value: formatNumber(inProgressCount), icon: PenLine },
            { label: "Concluídas", value: formatNumber(completedCount), icon: Check },
          ]}
        />

        {/* Tema em destaque */}
        <section
          aria-label="Tema em destaque"
          className="flex flex-col gap-5 rounded-xl bg-primary-soft p-5 sm:p-6 md:flex-row md:items-center md:justify-between"
        >
          <div className="min-w-0">
            <p className="text-sm font-medium text-primary-soft-foreground">
              Tema em destaque · {featuredEssay.institution} {featuredEssay.year}
            </p>
            <h2 className="mt-1.5 max-w-2xl text-xl font-semibold leading-snug tracking-tight">
              {featuredEssay.title}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{featuredEssay.type || "Dissertativo-argumentativo"}</p>
          </div>
          <Button
            className="h-10 shrink-0 self-start px-4 md:self-center"
            onClick={() => selectEssay(featuredEssay.id)}
          >
            Explorar este tema
            <ArrowRight className="size-4" />
          </Button>
        </section>

        <div className="flex flex-col gap-5">
          <SectionTabs
            ariaLabel="Seção de redações"
            value={tab}
            onValueChange={setTab}
            tabs={[
              { value: "explore", label: "Explorar temas" },
              { value: "mine", label: "Minhas redações", badge: myEssaysCount },
            ]}
          />

          {loadError && <p className="rounded-lg bg-warning/10 px-4 py-3 text-sm text-warning-strong">{loadError}</p>}

          {/* Pesquisa e filtros */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Buscar tema, banca ou ano"
              label="Buscar tema, banca ou ano"
            />

            {isMine ? (
              <SegmentedControl
                ariaLabel="Filtrar por andamento"
                options={OPTIONS}
                value={statusFilter}
                onChange={setStatusFilter}
              />
            ) : (
              <SegmentedControl
                ariaLabel="Filtrar por banca"
                options={[
                  { value: "all", label: "Todas" },
                  ...institutions.map((institution) => ({ value: institution, label: institution })),
                ]}
                value={institutionFilter}
                onChange={setInstitutionFilter}
              />
            )}
          </div>

          {/* Listagem */}
          <section aria-label="Propostas de redação">
            <p className="mb-4 text-sm text-muted-foreground" aria-live="polite">
              {isMine
                ? plural(visibleUserEssays.length, "redação", "redações")
                : plural(visibleEssays.length, "tema disponível", "temas disponíveis")}
            </p>

            {(isMine ? visibleUserEssays.length : visibleEssays.length) === 0 ? (
              <div className="flex flex-col items-center rounded-xl border border-dashed border-border px-6 py-14 text-center">
                <h3 className="text-base font-semibold text-foreground">
                  {isMine ? "Nenhuma redação por aqui ainda" : "Nenhum tema encontrado"}
                </h3>

                <p className="mt-2 max-w-md text-sm text-muted-foreground">
                  {isMine
                    ? "Escolha um tema e salve seu primeiro rascunho para vê-lo aqui."
                    : "Tente buscar por outro tema, instituição ou ano."}
                </p>

                <Button variant="outline" onClick={resetFilters} className="mt-5 h-10 px-4">
                  Explorar todos os temas
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {isMine
                  ? visibleUserEssays.map(({ essay, userEssayId, status }) => (
                      <li key={userEssayId} className="min-w-0">
                        <EssayCard
                          essay={essay}
                          status={status}
                          showStatusInsteadOfYear
                          userEssayId={userEssayId}
                          isSelected={false}
                          onSelect={selectEssay}
                          isAdmin={false}
                          onUpdated={handleUpdated}
                          onDeleted={(deletedEssay) => handleDeleted(deletedEssay.id)}
                        />
                      </li>
                    ))
                  : visibleEssays.map((essay) => (
                      <li key={essay.id} className="min-w-0">
                        <EssayCard
                          essay={essay}
                          status={progress[essay.id] ?? "not_started"}
                          isSelected={essay.id === selectedEssay?.id}
                          onSelect={selectEssay}
                          isAdmin={isAdmin}
                          onUpdated={handleUpdated}
                          onDeleted={(deletedEssay) => handleDeleted(deletedEssay.id)}
                        />
                      </li>
                    ))}
              </ul>
            )}
          </section>
        </div>

        {/* Leitor de redação */}
        {selectedEssay && (
          <EssayReader
            essay={selectedEssay}
            previousEssay={prevEssay}
            nextEssay={nextEssay}
            onClose={() => setIsReaderOpen(false)}
            open={isReaderOpen}
            onSelect={selectEssay}
            onStartEssay={() => handleStartEssay(selectedEssay)}
            isStartingEssay={isStartingEssay}
            hasPreviousEssay={Boolean(userEssayIds[selectedEssay.id])}
          />
        )}
      </div>
    </main>
  );
}
