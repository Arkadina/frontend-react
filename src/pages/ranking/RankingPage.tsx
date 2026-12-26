import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

import PageHeader from "@/components/shared/PageHeader";
import SegmentedControl from "@/components/shared/SegmentedControl";
import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";
import PodiumBackground from "@/pages/ranking/components/PodiumBackground";
import RankingTable from "@/pages/ranking/components/RankingTable";
import TopThree from "@/pages/ranking/components/TopThree";
import UpdateCountdown from "@/pages/ranking/components/UpdateCountdown";
import { useUserStore } from "@/providers/UserStoreProvider";
import type { Database } from "@/types/database.types";
import { createClient } from "@/utils/supabase/client";

export type RankingRow = Database["public"]["Functions"]["ranking"]["Returns"][number];

const LIMIT = 100;
/** Intervalo entre atualizações (o mesmo de backend/supabase/sql/ranking.sql). */
const UPDATE_EVERY = 30 * 60_000;

const PERIODS = [
  { value: "day", label: "Hoje" },
  { value: "week", label: "Semana" },
  { value: "month", label: "Mês" },
  { value: "all", label: "Geral" },
] as const;
type Period = (typeof PERIODS)[number]["value"];

const DESCRIPTIONS: Record<Period, string> = {
  day: "Quem mais ganhou XP hoje. Zera à meia-noite.",
  week: "Quem mais ganhou XP nesta semana. Zera toda segunda-feira.",
  month: "Quem mais ganhou XP neste mês. Zera no dia 1º.",
  all: "Quem mais ganhou XP desde o começo.",
};

export default function RankingPage() {
  usePageTitle("Ranking");
  const userId = useUserStore((state) => state.user?.id);
  const [period, setPeriod] = useState<Period>("week");

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["ranking", period, userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data: rows, error } = await createClient().rpc("ranking", { p_period: period, p_limit: LIMIT });
      if (error) throw error;
      const now = Date.now();
      // O tempo vem do servidor, para não depender do relógio da pessoa. Sem linhas, usa o relógio local.
      const wait = rows.length > 0 ? rows[0].next_update_in * 1000 : UPDATE_EVERY - (now % UPDATE_EVERY);
      return { rows, nextUpdate: now + wait + 1000 };
    },
  });

  const handleCountdownEnd = useCallback(() => void refetch(), [refetch]);

  return (
    <div className="w-full pb-12">
      <PageHeader
        breadcrumb={[{ label: "Ranking" }]}
        title="Ranking"
        description={DESCRIPTIONS[period]}
        actions={<SegmentedControl ariaLabel="Período" options={PERIODS} value={period} onChange={setPeriod} />}
      />

      <div className="page-container">
        {isPending ? (
          <div className="flex h-96 items-center justify-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Carregando ranking" />
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 py-16 text-sm">
            <p className="text-muted-foreground">Não foi possível carregar o ranking.</p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Tentar de novo
            </Button>
          </div>
        ) : (
          <section className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-border bg-card">
            <div className="relative isolate border-b border-border bg-primary-soft px-2 pt-8 sm:px-6 sm:pt-10">
              <PodiumBackground />
              <TopThree key={period} rows={data.rows.slice(0, 3)} />
            </div>
            <div className="flex items-center justify-between gap-4 px-5 pt-5 pb-4 md:px-8">
              <h2 className="text-lg font-semibold">Sua posição</h2>
              <UpdateCountdown key={data.nextUpdate} target={data.nextUpdate} onDone={handleCountdownEnd} />
            </div>
            <RankingTable rows={data.rows} limit={LIMIT} />
          </section>
        )}
      </div>
    </div>
  );
}
