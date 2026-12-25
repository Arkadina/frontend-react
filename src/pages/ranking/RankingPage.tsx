import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";
import { cn } from "@/lib/utils";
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
    <div className="w-full pb-16">
      {/* Palco: o azul do Highus com uma luz atrás do 1º lugar. */}
      <section className="relative isolate overflow-hidden bg-[#1550e0] text-white dark:bg-[#0d1c4a]">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(38rem 26rem at 50% 62%, rgb(125 165 255 / 0.55), transparent 70%), radial-gradient(50rem 30rem at 100% 0%, rgb(8 22 80 / 0.45), transparent 70%), radial-gradient(50rem 30rem at 0% 0%, rgb(8 22 80 / 0.45), transparent 70%)",
          }}
        />
        <div className="page-container relative pt-7">
          <div className="flex flex-col items-center gap-5 text-center lg:flex-row lg:justify-between lg:text-left">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Ranking</h1>
              <p className="mt-1 text-sm text-white/85">{DESCRIPTIONS[period]}</p>
            </div>
            <div role="radiogroup" aria-label="Período" className="flex rounded-full bg-black/20 p-1">
              {PERIODS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={period === option.value}
                  onClick={() => setPeriod(option.value)}
                  className={cn(
                    "h-9 rounded-full px-4 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white sm:px-5",
                    period === option.value ? "bg-white text-blue-700" : "text-white/85 hover:text-white",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex min-h-88 items-end justify-center sm:min-h-116 lg:mt-0">
            {isPending ? (
              <Loader2 className="mb-44 size-7 animate-spin text-white/80" aria-label="Carregando ranking" />
            ) : (
              !isError && (
                <div className="w-full">
                  <TopThree key={period} rows={data.rows.slice(0, 3)} />
                </div>
              )
            )}
          </div>
        </div>
      </section>

      {/* A lista sobe um pouco sobre o palco, na frente dos degraus. */}
      <div className="relative mx-auto -mt-8 max-w-5xl px-3 sm:px-6">
        <section className="overflow-hidden rounded-3xl bg-card shadow-[0_-12px_40px_-16px_rgb(8_22_80/0.45)] ring-1 ring-border">
          {isPending ? (
            <div className="h-64" />
          ) : isError ? (
            <div className="flex flex-col items-center gap-3 py-16 text-sm">
              <p className="text-muted-foreground">Não foi possível carregar o ranking.</p>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Tentar de novo
              </Button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-4 px-5 pt-5 pb-4 md:px-8">
                <h2 className="text-lg font-semibold">Sua posição</h2>
                <UpdateCountdown key={data.nextUpdate} target={data.nextUpdate} onDone={handleCountdownEnd} />
              </div>
              <RankingTable rows={data.rows} limit={LIMIT} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
