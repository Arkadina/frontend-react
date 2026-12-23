import { useEffect, useMemo, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/client";
import { Loader2, MessageSquareQuote, Pin, MessageCircle } from "lucide-react";
import type {
  QuestionCommentType,
  QuestionCommentWithReplyType,
} from "@/pages/questoes/components/footer/comments/types";

type QuestionExplanationProps = {
  questionId: number;
};

function getInitials(comment: QuestionCommentType) {
  return (comment.username?.trim() || comment.user_id || "").slice(0, 2).toUpperCase();
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function CommentAuthor({ comment, compact = false }: { comment: QuestionCommentType; compact?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Avatar className={cn("h-9 w-9 shrink-0", compact && "h-7 w-7")}>
        <AvatarImage src={comment.avatar_url ?? ""} alt={comment.username ?? "Usuário"} />
        <AvatarFallback className="bg-primary-soft text-xs font-semibold text-primary-soft-foreground">
          {getInitials(comment)}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0">
        <p className="truncate text-[13px] font-semibold text-foreground">{comment.username || "Usuário"}</p>
        <p className="text-xs text-muted-foreground">{formatDate(comment.created_at)}</p>
      </div>
    </div>
  );
}

function CommentContent({ comment }: { comment: QuestionCommentType }) {
  return (
    <p className="whitespace-pre-wrap text-[13px] leading-[1.85] text-foreground/85">
      {comment.is_deleted ? "Este comentário foi removido." : comment.content}
    </p>
  );
}

function CommentReply({ comment }: { comment: QuestionCommentType }) {
  return (
    <div className="relative ml-4 border-l border-border py-1 pl-4 sm:ml-5 sm:pl-5">
      <div className="space-y-2.5">
        <CommentAuthor comment={comment} compact />
        <CommentContent comment={comment} />
      </div>
    </div>
  );
}

function QuestionExplanation({ questionId }: QuestionExplanationProps) {
  const [comments, setComments] = useState<QuestionCommentWithReplyType[] | null>(null);
  const [error, setError] = useState(false);

  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    let cancelled = false;

    async function fetchHighlightedComments() {
      setError(false);

      const { data: highlightedComments, error: highlightedError } = await supabase
        .from("questions_comments")
        .select("*, ...users(avatar_url, username)")
        .eq("question_id", questionId)
        .is("parent_id", null)
        .eq("is_highlighted", true)
        .order("created_at", { ascending: false });

      if (highlightedError) {
        console.error(highlightedError);
        if (!cancelled) setError(true);
        return;
      }

      const rootComments = highlightedComments ?? [];
      const rootIds = rootComments.map((comment) => comment.id);

      const { data: replies, error: repliesError } = rootIds.length
        ? await supabase
            .from("questions_comments")
            .select("*, ...users(avatar_url, username)")
            .in("parent_id", rootIds)
            .order("created_at", { ascending: true })
        : { data: [], error: null };

      if (repliesError) {
        console.error(repliesError);
        if (!cancelled) setError(true);
        return;
      }

      const repliesByParent = new Map<string, QuestionCommentType[]>();

      for (const reply of replies ?? []) {
        if (!reply.parent_id) continue;

        repliesByParent.set(reply.parent_id, [...(repliesByParent.get(reply.parent_id) ?? []), reply]);
      }

      if (!cancelled) {
        setComments(
          rootComments.map((comment) => ({
            ...comment,
            replies: repliesByParent.get(comment.id) ?? [],
          })),
        );
      }
    }

    fetchHighlightedComments();

    return () => {
      cancelled = true;
    };
  }, [questionId, supabase]);

  if (comments === null && !error) {
    return (
      <div className="flex min-h-36 items-center justify-center rounded-xl border border-border/60 bg-muted/10">
        <Loader2 className="h-5 w-5 animate-spin text-primary" aria-label="Carregando explicações" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/[0.03] px-5 py-8 text-center">
        <p className="text-sm font-medium text-foreground">Não foi possível carregar o gabarito comentado.</p>
        <p className="mt-1 text-xs text-muted-foreground">Tente fechar e abrir esta seção novamente.</p>
      </div>
    );
  }

  if (!comments?.length) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/10 px-8 py-10 text-center">
        <MessageSquareQuote className="mx-auto h-7 w-7 text-muted-foreground/40" />
        <p className="mt-3 text-sm font-semibold text-foreground">Nenhuma explicação destacada</p>
        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
          Os comentários selecionados pela equipe aparecerão aqui para ajudar na compreensão da questão.
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-3 p-4" aria-label="Gabarito comentado">
      {comments.map((comment) => (
        <article
          key={comment.id}
          className="overflow-hidden rounded-xl border border-border/70 bg-card transition-colors hover:border-border"
        >
          <div className="flex items-center justify-between border-b border-border/50 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10">
                <Pin className="h-3.5 w-3.5 text-primary" />
              </div>

              <span className="text-xs font-semibold text-foreground">Comentário destacado</span>
            </div>

            {comment.replies?.length ? (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MessageCircle className="h-3.5 w-3.5" />
                {comment.replies.length}
              </span>
            ) : null}
          </div>

          <div className="space-y-5 p-4 sm:p-5">
            <div className="space-y-3">
              <CommentAuthor comment={comment} />
              <CommentContent comment={comment} />
            </div>

            {!!comment.replies?.length && (
              <div className="space-y-4 border-t border-border/50 pt-4">
                {comment.replies.map((reply) => (
                  <CommentReply key={reply.id} comment={reply} />
                ))}
              </div>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}

export default QuestionExplanation;
