import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CalendarCheck,
  Folder,
  Loader2,
  MessageCircle,
  PencilLine,
  Puzzle,
  RotateCcw,
  Target,
  Zap,
  type LucideIcon,
} from "lucide-react";

import LevelProgress from "@/components/shared/LevelProgress";
import LevelTiers from "@/components/shared/LevelTiers";
import { Button } from "@/components/ui/button";
import { useXp, XP_KEY } from "@/hooks/user/useXp";
import EmptyBlock from "@/pages/perfil/components/EmptyBlock";
import { useUserStore } from "@/providers/UserStoreProvider";
import { formatNumber } from "@/utils/format";
import { createClient } from "@/utils/supabase/client";
import { levelFor, xpGainLabel, type XpGain, type XpKind } from "@/utils/xp";

const PAGE_SIZE = 20;

const KIND_ICONS: Record<XpKind, LucideIcon> = {
  question: Puzzle,
  question_fixed: RotateCcw,
  exam: BookOpen,
  list: Folder,
  daily: CalendarCheck,
  daily_goal: Target,
  essay: PencilLine,
  comment: MessageCircle,
};

type XpEvent = XpGain & { id: number; ref: string; created_at: string };

/** Página do que cada ganho se refere. `ref` é o id da questão, da lista, do simulado ou da proposta. */
function eventHref({ kind, ref }: XpEvent) {
  if (kind === "question" || kind === "question_fixed") return `/questoes/${ref}`;
  if (kind === "exam") return `/simulados/${ref}`;
  return null;
}

const formatDate = (date: string) =>
  new Date(date).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

function XpHistory() {
  const userId = useUserStore((state) => state.user?.id);

  const { data, isPending, isError, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = useInfiniteQuery({
    queryKey: [XP_KEY, "history", userId],
    enabled: !!userId,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await createClient()
        .from("xp_events")
        .select("id, kind, ref, amount, meta, created_at")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(pageParam, pageParam + PAGE_SIZE - 1);
      if (error) throw error;
      return data as XpEvent[];
    },
    getNextPageParam: (lastPage, pages) => (lastPage.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined),
  });

  if (isPending) {
    return (
      <div className="flex justify-center rounded-xl border border-border bg-card py-14">
        <Loader2 className="size-5 animate-spin text-muted-foreground" aria-label="Carregando histórico" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card py-14 text-sm">
        <p className="text-muted-foreground">Não foi possível carregar seu histórico de XP.</p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Tentar de novo
        </Button>
      </div>
    );
  }

  const events = data.pages.flat();
  if (events.length === 0) {
    return (
      <EmptyBlock icon={Zap} title="Nenhum XP ainda" description="Responda sua primeira questão para começar a pontuar." />
    );
  }

  return (
    <section className="rounded-xl border border-border bg-card">
      <h2 className="border-b border-border px-5 py-4 text-base font-semibold">Histórico</h2>
      <ul className="divide-y divide-border">
        {events.map((event) => {
          const Icon = KIND_ICONS[event.kind];
          const href = eventHref(event);
          const label = xpGainLabel(event);
          return (
            <li key={event.id} className="flex items-center gap-3 px-5 py-3">
              <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0 flex-1 text-sm">
                {href ? (
                  <Link to={href} className="font-medium hover:underline">
                    {label}
                  </Link>
                ) : (
                  <span className="font-medium">{label}</span>
                )}
                <p className="text-xs tabular-nums text-muted-foreground">{formatDate(event.created_at)}</p>
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-violet-600 dark:text-violet-400">
                +{formatNumber(event.amount)} XP
              </span>
            </li>
          );
        })}
      </ul>
      {hasNextPage && (
        <div className="border-t border-border p-3 text-center">
          <Button variant="ghost" size="sm" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
            {isFetchingNextPage && <Loader2 className="size-4 animate-spin" />}
            Carregar mais
          </Button>
        </div>
      )}
    </section>
  );
}

/** Quanto vale cada ação, direto da tabela `xp_rules`: mudar o valor no banco muda aqui também. */
function XpRules() {
  const { data: rules } = useQuery({
    queryKey: ["xp-rules"],
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await createClient().from("xp_rules").select("key, value");
      if (error) throw error;
      return Object.fromEntries(data.map((rule) => [rule.key, rule.value])) as Record<string, number>;
    },
  });
  if (!rules) return null;

  const items: { label: string; detail: string; value: string }[] = [
    {
      label: "Responder questão",
      detail: "Vale uma vez por questão",
      value: `${rules.question + rules.question_correct} certa / ${rules.question + rules.question_wrong} errada`,
    },
    {
      label: "Finalizar simulado",
      detail: `Com pelo menos ${rules.exam_min_accuracy}% de acerto, uma vez por simulado`,
      value: formatNumber(rules.exam),
    },
    {
      label: "Concluir lista",
      detail: `Com ${rules.list_min_questions} questões ou mais, até ${rules.list_daily_max} listas por dia`,
      value: formatNumber(rules.list),
    },
    {
      label: "Entrar todo dia",
      detail: `Mais ${rules.daily_step} a cada dia seguido`,
      value: `${rules.daily} a ${rules.daily_max}`,
    },
    {
      label: "Bater a meta diária",
      detail: `Com pelo menos ${rules.daily_goal_min_questions} questões no dia`,
      value: formatNumber(rules.daily_goal),
    },
    { label: "Corrigir redação", detail: "Uma vez por proposta", value: formatNumber(rules.essay) },
    { label: "Comentar", detail: `Até ${rules.comment_daily_max} por dia`, value: formatNumber(rules.comment) },
  ];

  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="text-base font-semibold">Como ganhar XP</h2>
      <dl className="mt-4 space-y-3.5">
        {items.map((item) => (
          <div key={item.label} className="flex items-start justify-between gap-4 text-sm">
            <dt>
              <span className="font-medium">{item.label}</span>
              <span className="block text-xs text-muted-foreground">{item.detail}</span>
            </dt>
            <dd className="shrink-0 font-semibold tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function XpTab() {
  const xp = useXp();

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-6 lg:order-last">
        {xp && (
          <section className="rounded-xl border border-border bg-card p-5">
            <LevelProgress total={xp.total} />
            <div className="mt-5 border-t border-border pt-5">
              <LevelTiers level={levelFor(xp.total)} />
            </div>
          </section>
        )}
        <XpRules />
      </div>
      <XpHistory />
    </div>
  );
}
