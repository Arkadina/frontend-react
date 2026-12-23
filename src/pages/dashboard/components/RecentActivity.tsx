import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNowStrict } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CheckCircle2, History, Layers, MessageCircle, XCircle, type LucideIcon } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";

import { disciplineConfig } from "@/constants/disciplines";

const ago = (date: string | null) =>
  date ? formatDistanceToNowStrict(new Date(date), { addSuffix: true, locale: ptBR }) : "";

/** Enunciado sem HTML/markdown, para caber numa linha. */
function plainText(text: string | null | undefined) {
  return (text ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_`>$\\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function SectionCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <Card className="flex min-w-0 flex-col">
      <CardContent className="flex flex-1 flex-col p-5">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="mb-4 mt-1 text-sm text-muted-foreground">{subtitle}</p>
        {children}
      </CardContent>
    </Card>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-2">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-14 animate-pulse rounded-xl bg-muted/60" />
      ))}
    </div>
  );
}

function Empty({ icon: Icon, text, href, cta }: { icon: LucideIcon; text: string; href: string; cta: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border/80 px-4 py-8 text-center">
      <Icon className="size-6 text-muted-foreground" />
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
      <Link to={href} className="mt-3 text-sm font-medium text-primary-soft-foreground hover:underline">
        {cta}
      </Link>
    </div>
  );
}

export function RecentQuestions() {
  const userId = useUserStore((state) => state.user?.id);
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard-recent-questions", userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("questions_answer")
        .select(
          "id, is_correct, updated_at, questions!questions_answer_question_id_fkey(id, statement, subject, institution, year)",
        )
        .eq("user_id", userId!)
        .eq("is_answered", true)
        .order("updated_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <SectionCard title="Últimas questões" subtitle="O que você respondeu por último">
      {isLoading ? (
        <ListSkeleton />
      ) : !data?.length ? (
        <Empty icon={History} text="Você ainda não respondeu nenhuma questão." href="/questoes" cta="Começar agora" />
      ) : (
        <ul className="-mx-2 space-y-0.5">
          {data.map((answer) => {
            const q = answer.questions;
            if (!q) return null;
            const config = disciplineConfig[q.subject ?? ""] ?? {
              color: "bg-muted text-muted-foreground",
              icon: Layers,
            };
            const SubjectIcon = config.icon;
            return (
              <li key={answer.id}>
                <Link
                  to={`/questoes/${q.id}`}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted/60"
                >
                  <span
                    className={cn("relative flex size-9 shrink-0 items-center justify-center rounded-lg", config.color)}
                  >
                    <SubjectIcon className="size-4" />
                    <span className="absolute -bottom-1 -right-1 rounded-full bg-card">
                      {answer.is_correct ? (
                        <CheckCircle2 className="size-3.5 text-success" />
                      ) : (
                        <XCircle className="size-3.5 text-destructive" />
                      )}
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{plainText(q.statement) || `Questão #${q.id}`}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {[q.subject, q.institution, q.year].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">{ago(answer.updated_at)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}

export function RecentComments() {
  const userId = useUserStore((state) => state.user?.id);
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard-recent-comments", userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("questions_comments")
        .select("id, content, created_at, question_id, parent_id, user_id, ...users(avatar_url, username)")
        .eq("user_id", userId!)
        .eq("is_deleted", false)
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <SectionCard title="Últimos comentários" subtitle="O que você comentou por último">
      {isLoading ? (
        <ListSkeleton />
      ) : !data?.length ? (
        <Empty
          icon={MessageCircle}
          text="Você ainda não comentou em nenhuma questão."
          href="/questoes"
          cta="Ver questões"
        />
      ) : (
        <ul className="-mx-2 space-y-0.5">
          {data.map((comment) => {
            const username = comment.username ?? "Você";
            return (
              <li key={comment.id}>
                <Link
                  to={`/questoes/${comment.question_id}`}
                  className="flex gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted/60"
                >
                  <Avatar className="size-8 shrink-0">
                    <AvatarImage src={comment.avatar_url ?? undefined} alt={username} />
                    <AvatarFallback className="text-xs font-semibold">
                      {username.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs">
                      <span className="text-muted-foreground">{comment.parent_id ? "Resposta" : "Comentário"} na</span>{" "}
                      <span className="font-semibold">questão #{comment.question_id}</span>
                      <span className="text-muted-foreground"> · {ago(comment.created_at)}</span>
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-sm text-foreground/85">{comment.content}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}
