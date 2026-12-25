import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatDistanceToNowStrict } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Heart, Loader2, MessageCircle, MessagesSquare, Pin, Reply, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import Pagination from "@/components/shared/Pagination";
import PopoverDeleteList from "@/components/shared/PopoverDeleteList";
import RankMedal from "@/components/shared/RankMedal";
import UserProfilePopover from "@/components/shared/UserProfilePopover";
import { useRefreshXp } from "@/hooks/user/useXp";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";

import type {
  QuestionCommentType,
  QuestionCommentWithReplyType,
} from "@/pages/questoes/components/footer/comments/types";

const COMMENTS_PAGE_SIZE = 6;
const MAX_LENGTH = 5000;
const COMMENT_SELECT = "*, ...users(avatar_url, username)";

const initials = (name: string | null | undefined) => (name?.trim() || "US").slice(0, 2).toUpperCase();

const fullDate = (date: string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(date));

const relativeDate = (date: string) => formatDistanceToNowStrict(new Date(date), { addSuffix: true, locale: ptBR });

type LikeState = { counts: Record<string, number>; liked: Set<string> };

// ---------------------------------------------------------------- componentes

function UserAvatar({
  url,
  name,
  className,
  tone = "muted",
}: {
  url?: string | null;
  name?: string | null;
  className?: string;
  tone?: "muted" | "primary";
}) {
  return (
    <Avatar className={cn("size-9 shrink-0", className)}>
      <AvatarImage src={url ?? undefined} alt={name ?? "Usuário"} />
      <AvatarFallback
        className={cn(
          "text-xs font-semibold",
          tone === "primary" ? "bg-primary text-primary-foreground" : "bg-primary-soft text-primary-soft-foreground",
        )}
      >
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

function Composer({
  value,
  onChange,
  onSubmit,
  onCancel,
  isSubmitting,
  placeholder,
  submitLabel,
  avatarUrl,
  name,
  autoFocus,
  replyingTo,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  isSubmitting: boolean;
  placeholder: string;
  submitLabel: string;
  avatarUrl?: string | null;
  name?: string | null;
  autoFocus?: boolean;
  replyingTo?: string | null;
}) {
  const canSubmit = value.trim().length > 0 && !isSubmitting;

  return (
    <div className="flex gap-3">
      <UserAvatar url={avatarUrl} name={name} tone="primary" className="mt-0.5" />
      <div className="min-w-0 flex-1 overflow-hidden rounded-xl border border-border bg-background transition focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10">
        {replyingTo && (
          <div className="flex items-center justify-between border-b border-border/60 bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Reply className="size-3" />
              Respondendo a <strong className="font-semibold text-foreground">{replyingTo}</strong>
            </span>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="rounded p-0.5 hover:text-foreground"
                aria-label="Cancelar resposta"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        )}
        <Textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && canSubmit) {
              event.preventDefault();
              onSubmit();
            }
            if (event.key === "Escape" && onCancel) onCancel();
          }}
          placeholder={placeholder}
          maxLength={MAX_LENGTH}
          autoFocus={autoFocus}
          className="min-h-20 resize-none rounded-none border-0 bg-transparent px-3 py-2.5 text-sm focus-visible:ring-0"
        />
        <div className="flex items-center justify-between gap-2 px-3 pb-2.5">
          <span className="text-xs text-muted-foreground">
            {value.length > MAX_LENGTH * 0.8 ? (
              <span className="tabular-nums">
                {value.length}/{MAX_LENGTH}
              </span>
            ) : (
              <span className="hidden sm:inline">Ctrl + Enter para enviar</span>
            )}
          </span>
          <div className="flex items-center gap-1.5">
            {onCancel && (
              <Button type="button" size="sm" variant="ghost" onClick={onCancel} className="h-8 rounded-lg text-xs">
                Cancelar
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={onSubmit}
              disabled={!canSubmit}
              className="h-8 gap-1.5 rounded-lg bg-primary text-xs text-primary-foreground hover:bg-primary/90"
            >
              {isSubmitting ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
              {submitLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CommentItem({
  comment,
  isReply = false,
  isLiked,
  likeCount,
  canDelete,
  isOwn,
  onLike,
  onReply,
  onDelete,
}: {
  comment: QuestionCommentType;
  isReply?: boolean;
  isLiked: boolean;
  likeCount: number;
  canDelete: boolean;
  isOwn: boolean;
  onLike: () => void;
  onReply?: () => void;
  onDelete: () => void;
}) {
  const name = comment.username || "Usuário";

  return (
    <div className="group flex gap-3">
      {/* Sem o self-start, o botão estica até a altura do comentário e o card abre longe do avatar. */}
      <div className="flex shrink-0 self-start">
        <UserProfilePopover userId={comment.user_id}>
          <span className="block transition-opacity hover:opacity-80">
            <UserAvatar url={comment.avatar_url} name={comment.username} className={isReply ? "size-7" : undefined} />
          </span>
        </UserProfilePopover>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <UserProfilePopover userId={comment.user_id}>
            <span className="cursor-pointer truncate text-sm font-semibold text-foreground hover:underline">
              {name}
            </span>
          </UserProfilePopover>
          <RankMedal userId={comment.user_id} className="size-4.5" />
          {isOwn && (
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">Você</span>
          )}
          <span className="text-muted-foreground/40">·</span>
          <time
            dateTime={comment.created_at}
            title={fullDate(comment.created_at)}
            className="shrink-0 text-xs text-muted-foreground"
          >
            {relativeDate(comment.created_at)}
          </time>
        </div>

        <p
          className={cn(
            "mt-1 whitespace-pre-wrap break-words text-sm leading-6",
            comment.is_deleted ? "italic text-muted-foreground" : "text-foreground/85",
          )}
        >
          {comment.is_deleted ? "Este comentário foi removido." : comment.content}
        </p>

        <div className="-ml-2 mt-1 flex items-center gap-1">
          <button
            type="button"
            onClick={onLike}
            aria-pressed={isLiked}
            aria-label={isLiked ? "Descurtir" : "Curtir"}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-full px-2 text-xs font-medium transition-colors",
              isLiked
                ? "text-destructive hover:bg-destructive/10"
                : "text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
            )}
          >
            <Heart className={cn("size-3.5", isLiked && "fill-current")} />
            {likeCount > 0 && <span className="tabular-nums">{likeCount}</span>}
          </button>

          {onReply && (
            <button
              type="button"
              onClick={onReply}
              className="inline-flex h-7 items-center gap-1.5 rounded-full px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Reply className="size-3.5" />
              Responder
            </button>
          )}

          {canDelete && (
            <PopoverDeleteList
              title={isReply ? "Apagar resposta" : "Apagar comentário"}
              description={isReply ? "A resposta será apagada." : "O comentário e as respostas dele serão apagados."}
              onConfirm={onDelete}
            >
              <button
                type="button"
                aria-label="Apagar comentário"
                className="ml-auto inline-flex size-7 items-center justify-center rounded-full text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
              >
                <Trash2 className="size-3.5" />
              </button>
            </PopoverDeleteList>
          )}
        </div>
      </div>
    </div>
  );
}

function CommentsSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Carregando comentários">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-3">
          <div className="size-9 shrink-0 animate-pulse rounded-full bg-muted" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="h-3 w-32 animate-pulse rounded bg-muted" />
            <div className="h-3 w-full animate-pulse rounded bg-muted" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- principal

function QuestionComments({ questionId }: { questionId: number }) {
  const user = useUserStore((state) => state.user);
  const supabase = useMemo(() => createClient(), []);
  const refreshXp = useRefreshXp();

  const [commentText, setCommentText] = useState("");
  const [replyText, setReplyText] = useState("");
  const [replyingTo, setReplyingTo] = useState<QuestionCommentType | null>(null);
  const [comments, setComments] = useState<QuestionCommentWithReplyType[] | null>(null);
  const [highlightedComments, setHighlightedComments] = useState<QuestionCommentWithReplyType[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalRootComments, setTotalRootComments] = useState(0);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [likes, setLikes] = useState<LikeState>({ counts: {}, liked: new Set() });
  const pendingLikes = useRef(new Set<string>());

  /** Busca as respostas e as curtidas (via RPC) de um conjunto de comentários principais. */
  const loadThread = useCallback(
    async (roots: QuestionCommentType[]) => {
      const rootIds = roots.map((c) => c.id);
      const { data: replies, error: repliesError } = rootIds.length
        ? await supabase.from("questions_comments").select(COMMENT_SELECT).in("parent_id", rootIds).order("created_at")
        : { data: [] as QuestionCommentType[], error: null };
      if (repliesError) throw repliesError;

      const repliesByParent = new Map<string, QuestionCommentType[]>();
      for (const reply of replies ?? []) {
        if (!reply.parent_id) continue;
        repliesByParent.set(reply.parent_id, [...(repliesByParent.get(reply.parent_id) ?? []), reply]);
      }

      const allIds = [...rootIds, ...(replies ?? []).map((r) => r.id)];
      const { data: likeRows, error: likesError } = allIds.length
        ? await supabase.rpc("get_questions_comment_likes", { p_comment_ids: allIds })
        : { data: [], error: null };
      if (likesError) throw likesError;

      return {
        threads: roots.map((c) => ({ ...c, replies: repliesByParent.get(c.id) ?? [] })),
        allIds,
        likeRows: likeRows ?? [],
      };
    },
    [supabase],
  );

  const mergeLikes = useCallback(
    (ids: string[], rows: { comment_id: string; like_count: number; liked_by_me: boolean }[], reset = false) => {
      setLikes((current) => {
        const counts = reset ? {} : { ...current.counts };
        const liked = reset ? new Set<string>() : new Set(current.liked);
        for (const id of ids) {
          delete counts[id];
          liked.delete(id);
        }
        for (const row of rows) {
          counts[row.comment_id] = Number(row.like_count);
          if (row.liked_by_me) liked.add(row.comment_id);
        }
        return { counts, liked };
      });
    },
    [],
  );

  const rootsQuery = useCallback(
    (page: number) =>
      supabase
        .from("questions_comments")
        .select(COMMENT_SELECT, { count: "exact" })
        .eq("question_id", questionId)
        .is("parent_id", null)
        .or("is_highlighted.is.null,is_highlighted.eq.false")
        .order("created_at", { ascending: false })
        .range(page * COMMENTS_PAGE_SIZE, page * COMMENTS_PAGE_SIZE + COMMENTS_PAGE_SIZE - 1),
    [supabase, questionId],
  );

  // Primeira carga: destacados + página 1.
  useEffect(() => {
    let cancelled = false;
    setComments(null);
    setLoadError(false);

    (async () => {
      try {
        const [highlighted, normal] = await Promise.all([
          supabase
            .from("questions_comments")
            .select(COMMENT_SELECT)
            .eq("question_id", questionId)
            .is("parent_id", null)
            .eq("is_highlighted", true)
            .order("created_at", { ascending: false }),
          rootsQuery(0),
        ]);
        if (highlighted.error) throw highlighted.error;
        if (normal.error) throw normal.error;

        const highlightedRoots = highlighted.data ?? [];
        const roots = normal.data ?? [];
        const { threads, allIds, likeRows } = await loadThread([...highlightedRoots, ...roots]);
        if (cancelled) return;

        const highlightedIds = new Set(highlightedRoots.map((c) => c.id));
        setHighlightedComments(threads.filter((t) => highlightedIds.has(t.id)));
        setComments(threads.filter((t) => !highlightedIds.has(t.id)));
        setTotalRootComments(normal.count ?? 0);
        setCurrentPage(0);
        mergeLikes(allIds, likeRows, true);
      } catch (error) {
        console.error("Erro ao carregar comentários:", error);
        if (!cancelled) setLoadError(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [questionId, supabase, user?.id, rootsQuery, loadThread, mergeLikes]);

  async function loadCommentsPage(page: number) {
    if (isLoadingPage) return;
    setIsLoadingPage(true);
    try {
      const { data, error, count } = await rootsQuery(page);
      if (error) throw error;
      const { threads, allIds, likeRows } = await loadThread(data ?? []);
      mergeLikes(allIds, likeRows);
      setComments(threads);
      setTotalRootComments(count ?? 0);
      setReplyingTo(null);
      setReplyText("");
      setCurrentPage(page);
      document.getElementById(`comments-${questionId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      console.error("Erro ao carregar a página de comentários:", error);
      toast.error("Não foi possível carregar os comentários.");
    } finally {
      setIsLoadingPage(false);
    }
  }

  async function toggleLike(id: string) {
    if (!user?.id) {
      toast.error("Entre na sua conta para curtir.");
      return;
    }
    // Evita duplo clique enquanto a curtida anterior não voltou do banco.
    if (pendingLikes.current.has(id)) return;
    pendingLikes.current.add(id);

    const wasLiked = likes.liked.has(id);
    const apply = (like: boolean) =>
      setLikes((current) => {
        const liked = new Set(current.liked);
        if (like) liked.add(id);
        else liked.delete(id);
        return {
          liked,
          counts: { ...current.counts, [id]: Math.max(0, (current.counts[id] ?? 0) + (like ? 1 : -1)) },
        };
      });

    apply(!wasLiked);
    const { error } = wasLiked
      ? await supabase.from("questions_comment_likes").delete().eq("comment_id", id).eq("user_id", user.id)
      : await supabase.from("questions_comment_likes").insert({ comment_id: id, user_id: user.id });
    pendingLikes.current.delete(id);

    if (error) {
      console.error("Erro ao curtir comentário:", error);
      apply(wasLiked);
      toast.error("Não foi possível registrar a curtida.");
    }
  }

  async function submitComment(content: string, parentId: string | null) {
    const trimmed = content.trim();
    if (!trimmed || !user?.id || isSubmitting) return;

    setIsSubmitting(true);
    const { data: comment, error } = await supabase
      .from("questions_comments")
      .insert({ question_id: questionId, user_id: user.id, parent_id: parentId, content: trimmed })
      .select("*")
      .single();
    setIsSubmitting(false);

    if (error || !comment) {
      console.error("Erro ao criar comentário:", error);
      toast.error("Não foi possível enviar seu comentário.");
      return;
    }

    refreshXp();

    const newComment: QuestionCommentType = {
      ...comment,
      username: user.username,
      avatar_url: user.avatar_url,
    };

    if (parentId) {
      const addReply = (list: QuestionCommentWithReplyType[]) =>
        list.map((root) => (root.id === parentId ? { ...root, replies: [...(root.replies ?? []), newComment] } : root));
      setComments((current) => (current ? addReply(current) : current));
      setHighlightedComments(addReply);
      setReplyText("");
      setReplyingTo(null);
    } else {
      setComments((current) => [{ ...newComment, replies: [] }, ...(current ?? [])]);
      setTotalRootComments((total) => total + 1);
      setCommentText("");
    }
  }

  async function deleteComment(commentId: string) {
    if (!user?.id) return;

    const { error } = await supabase.functions.invoke("comments-delete", { body: { comment_id: commentId } });
    if (error) {
      console.error("Erro ao apagar comentário:", error);
      toast.error("Não foi possível apagar o comentário.");
      return;
    }

    const root = [...(comments ?? []), ...highlightedComments].find((c) => c.id === commentId);
    const removedIds = new Set([commentId, ...(root?.replies ?? []).map((r) => r.id)]);

    const removeFrom = (list: QuestionCommentWithReplyType[]) =>
      list
        .filter((c) => c.id !== commentId)
        .map((c) => ({ ...c, replies: c.replies?.filter((r) => r.id !== commentId) }));

    setComments((current) => (current ? removeFrom(current) : current));
    setHighlightedComments(removeFrom);
    if (root && comments?.some((c) => c.id === commentId)) {
      setTotalRootComments((total) => Math.max(0, total - 1));
    }
    setLikes((current) => {
      const counts = { ...current.counts };
      const liked = new Set(current.liked);
      removedIds.forEach((id) => {
        delete counts[id];
        liked.delete(id);
      });
      return { counts, liked };
    });
    if (replyingTo && removedIds.has(replyingTo.id)) {
      setReplyingTo(null);
      setReplyText("");
    }
    toast.success(root ? "Comentário apagado." : "Resposta apagada.");
  }

  function startReply(comment: QuestionCommentType) {
    if (!user?.id) {
      toast.error("Entre na sua conta para responder.");
      return;
    }
    setReplyingTo(comment);
    setReplyText("");
  }

  const renderThread = (comment: QuestionCommentWithReplyType) => {
    const itemProps = (c: QuestionCommentType) => ({
      isLiked: likes.liked.has(c.id),
      likeCount: likes.counts[c.id] ?? 0,
      isOwn: !!user?.id && user.id === c.user_id,
      canDelete: !!user?.id && (user.id === c.user_id || user.role === "admin"),
      onLike: () => toggleLike(c.id),
      onDelete: () => deleteComment(c.id),
    });
    const hasThread = (comment.replies?.length ?? 0) > 0 || replyingTo?.id === comment.id;

    return (
      <div className="space-y-3">
        <CommentItem comment={comment} onReply={() => startReply(comment)} {...itemProps(comment)} />
        {hasThread && (
          <div className="ml-[18px] space-y-3 border-l-2 border-border/60 pl-5">
            {comment.replies?.map((reply) => (
              <CommentItem key={reply.id} comment={reply} isReply {...itemProps(reply)} />
            ))}
            {replyingTo?.id === comment.id && (
              <Composer
                value={replyText}
                onChange={setReplyText}
                onSubmit={() => submitComment(replyText, comment.id)}
                onCancel={() => setReplyingTo(null)}
                isSubmitting={isSubmitting}
                placeholder="Escreva sua resposta..."
                submitLabel="Responder"
                avatarUrl={user?.avatar_url}
                name={user?.username}
                replyingTo={comment.username || "Usuário"}
                autoFocus
              />
            )}
          </div>
        )}
      </div>
    );
  };

  const totalPages = Math.ceil(totalRootComments / COMMENTS_PAGE_SIZE);
  const totalShown = totalRootComments + highlightedComments.length;
  const isEmpty = comments !== null && comments.length === 0 && highlightedComments.length === 0;

  return (
    <section
      id={`comments-${questionId}`}
      className="basis-full scroll-mt-24 px-4 pt-4"
      aria-label="Comentários da questão"
    >
      <div className="mb-4 flex items-center gap-2">
        <MessagesSquare className="size-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold">Comentários</h3>
        {comments !== null && (
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
            {totalShown}
          </span>
        )}
      </div>

      {user?.id && (
        <div className="mb-6">
          <Composer
            value={commentText}
            onChange={setCommentText}
            onSubmit={() => submitComment(commentText, null)}
            isSubmitting={isSubmitting && !replyingTo}
            placeholder="Escreva um comentário ou tire uma dúvida..."
            submitLabel="Comentar"
            avatarUrl={user.avatar_url}
            name={user.username}
          />
        </div>
      )}

      {loadError ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          Não foi possível carregar os comentários.
        </p>
      ) : comments === null ? (
        <CommentsSkeleton />
      ) : isEmpty ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border/80 px-6 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
            <MessageCircle className="size-6" />
          </span>
          <p className="mt-3 text-sm font-semibold">Nenhum comentário ainda</p>
          <p className="mt-1 max-w-xs text-xs text-muted-foreground">
            Tem uma dúvida ou um jeito diferente de resolver? Seja o primeiro a comentar.
          </p>
        </div>
      ) : (
        <>
          {highlightedComments.length > 0 && (
            <div className="mb-6 space-y-3" aria-label="Comentários destacados">
              {highlightedComments.map((comment) => (
                <article key={comment.id} className="rounded-xl border border-primary/20 bg-primary-soft/40 p-4">
                  <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary-soft-foreground">
                    <Pin className="size-3" />
                    Destacado pela equipe
                  </span>
                  {renderThread(comment)}
                </article>
              ))}
            </div>
          )}

          <div className={cn("space-y-6 transition-opacity", isLoadingPage && "pointer-events-none opacity-50")}>
            {comments.map((comment) => (
              <div key={comment.id}>{renderThread(comment)}</div>
            ))}
          </div>
        </>
      )}

      <Pagination page={currentPage} totalPages={totalPages} onPageChange={loadCommentsPage} disabled={isLoadingPage} />
    </section>
  );
}

export default QuestionComments;
