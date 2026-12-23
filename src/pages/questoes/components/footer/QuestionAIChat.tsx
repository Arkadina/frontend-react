import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { MathJax } from "better-react-mathjax";
import DOMPurify from "dompurify";
import { marked } from "marked";
import {
  ArrowUp,
  BookOpen,
  Bot,
  CircleCheck,
  Compass,
  Lightbulb,
  Loader2,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";

type ChatMessage = {
  id: number;
  role: "user" | "model";
  content: string;
  created_at: string;
};

type Usage = { used: number; monthly_limit: number; resets_at: string | null };

type ChatResponse = { user_message: ChatMessage; reply: ChatMessage; usage: Usage };

type ChatUser = { username?: string | null; avatar_url?: string | null } | null | undefined;

type ChatError = { message: string; code?: string; usage?: Usage };

const MAX_MESSAGE_CHARS = 2000;
const MAX_TEXTAREA_HEIGHT = 160;

const SUGGESTIONS: { icon: LucideIcon; title: string; prompt: string }[] = [
  { icon: Compass, title: "Por onde começar", prompt: "Por onde começo a resolver essa questão?" },
  { icon: Lightbulb, title: "Uma dica", prompt: "Me dê uma dica sem entregar a resposta." },
  { icon: BookOpen, title: "O que é cobrado", prompt: "Quais conteúdos essa questão cobra?" },
  { icon: CircleCheck, title: "Gabarito explicado", prompt: "Qual é o gabarito e por quê?" },
];

const chatKeys = {
  messages: (questionId: number) => ["ai-chat", "messages", questionId] as const,
  usage: ["ai-chat", "usage"] as const,
};

/** Markdown da IA -> HTML seguro, sem deixar o marked mexer no LaTeX ($...$ e $$...$$). */
function renderMarkdown(markdown: string) {
  const formulas: string[] = [];
  const protectedText = markdown.replace(/\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g, (formula) => {
    formulas.push(formula);
    return `@@MATH${formulas.length - 1}@@`;
  });
  const html = (marked.parse(protectedText, { async: false, breaks: true }) as string).replace(
    /@@MATH(\d+)@@/g,
    (_, index) => formulas[Number(index)].replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
  );
  return DOMPurify.sanitize(html);
}

/** Mensagem de erro da edge function (o corpo traz { error, code }). */
async function functionError(error: unknown): Promise<ChatError> {
  if (error instanceof FunctionsHttpError) {
    try {
      const body = await error.context.json();
      return { message: body.error ?? "Erro ao falar com a IA.", code: body.code, usage: body.usage };
    } catch {
      /* corpo sem JSON */
    }
  }
  return { message: "Não foi possível falar com a IA. Tente de novo." };
}

const formatDay = (date: string | null) =>
  date ? new Date(`${date}T00:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "";

const formatTime = (date: string) =>
  date ? new Date(date).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";

export default function QuestionAIChat({ questionId }: { questionId: number }) {
  const supabase = useMemo(() => createClient(), []);
  const queryClient = useQueryClient();
  const user = useUserStore((state) => state.user);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const messagesQuery = useQuery({
    queryKey: chatKeys.messages(questionId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_chat_messages")
        .select("id, role, content, created_at")
        .eq("question_id", questionId)
        .order("id", { ascending: true });
      if (error) throw error;
      return (data ?? []) as ChatMessage[];
    },
  });

  const usageQuery = useQuery({
    queryKey: chatKeys.usage,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("ai_chat_usage_status").single();
      if (error) throw error;
      return data as Usage;
    },
  });

  const sendMutation = useMutation<ChatResponse, ChatError, string>({
    mutationFn: async (message) => {
      const { data, error } = await supabase.functions.invoke<ChatResponse>("question-ai-chat", {
        body: { question_id: questionId, message },
      });
      if (error) throw await functionError(error);
      return data!;
    },
    onMutate: (message) => {
      setPending(message);
      setDraft("");
    },
    onSuccess: (data) => {
      queryClient.setQueryData<ChatMessage[]>(chatKeys.messages(questionId), (current = []) => [
        ...current,
        data.user_message,
        data.reply,
      ]);
      queryClient.setQueryData(chatKeys.usage, data.usage);
    },
    onError: (error, message) => {
      if (error.usage) queryClient.setQueryData(chatKeys.usage, error.usage);
      // Devolve o texto para o aluno não perder o que escreveu.
      setDraft((current) => current || message);
      toast.error(error.message);
    },
    onSettled: () => {
      setPending(null);
      textareaRef.current?.focus();
    },
  });

  const resetMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("ai_chat_messages").delete().eq("question_id", questionId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.setQueryData<ChatMessage[]>(chatKeys.messages(questionId), []);
      setConfirmReset(false);
    },
    onError: () => toast.error("Não foi possível apagar a conversa."),
  });

  const messages = messagesQuery.data ?? [];
  const usage = usageQuery.data;
  const percent = usage?.monthly_limit ? Math.min(100, Math.round((usage.used / usage.monthly_limit) * 100)) : 0;
  const limitReached = !!usage && usage.used >= usage.monthly_limit;
  const isSending = sendMutation.isPending;
  const canSend = !isSending && !limitReached && draft.trim().length > 0;
  const hasConversation = messages.length > 0 || !!pending;

  // Rola para a última mensagem.
  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
  }, [messages.length, pending]);

  // Caixa de texto cresce com o conteúdo (até MAX_TEXTAREA_HEIGHT).
  useLayoutEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  }, [draft]);

  function send(text: string) {
    const message = text.trim();
    if (!message || isSending || limitReached) return;
    sendMutation.mutate(message);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send(draft);
    }
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
      <div ref={scrollRef} className="max-h-[560px] min-h-[300px] overflow-y-auto px-4 py-6 sm:px-6" aria-live="polite">
        {messagesQuery.isLoading ? (
          <div className="space-y-6">
            <div className="flex justify-end gap-3">
              <Skeleton className="h-10 w-1/2 rounded-xl" />
              <Skeleton className="size-8 shrink-0 rounded-full" />
            </div>
            <div className="flex gap-3">
              <Skeleton className="size-8 shrink-0 rounded-full" />
              <Skeleton className="h-24 w-4/5 rounded-xl" />
            </div>
          </div>
        ) : messagesQuery.isError ? (
          <div className="rounded-xl border border-destructive/20 bg-destructive/[0.03] px-5 py-8 text-center text-sm text-muted-foreground">
            Não foi possível carregar a conversa.{" "}
            <button
              type="button"
              onClick={() => messagesQuery.refetch()}
              className="font-medium text-foreground underline"
            >
              Tentar de novo
            </button>
          </div>
        ) : !hasConversation ? (
          <EmptyState disabled={isSending || limitReached} onPick={send} />
        ) : (
          <div className="space-y-6">
            {messages.map((message) => (
              <Message key={message.id} message={message} user={user} />
            ))}
            {pending && (
              <>
                <Message message={{ id: -1, role: "user", content: pending, created_at: "" }} user={user} />
                <div className="flex gap-3">
                  <AIAvatar />
                  <p className="flex items-center gap-2 pt-1.5 text-sm text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Respondendo…
                  </p>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-border/60 bg-card px-3 pb-3 pt-3 sm:px-4">
        {limitReached ? (
          <p className="rounded-xl border border-dashed border-border bg-muted/10 px-4 py-3 text-xs text-muted-foreground">
            Você usou todo o limite de IA deste mês. Ele renova em {formatDay(usage?.resets_at ?? null)}. A conversa
            continua salva.
          </p>
        ) : (
          <div className="flex items-end gap-2 rounded-xl border border-border bg-card py-1.5 pl-4 pr-1.5 transition-colors focus-within:border-primary/50">
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value.slice(0, MAX_MESSAGE_CHARS))}
              onKeyDown={handleKeyDown}
              disabled={isSending}
              rows={1}
              placeholder={hasConversation ? "Continue a conversa..." : "Pergunte qualquer coisa sobre a questão..."}
              aria-label="Mensagem para a IA"
              className="max-h-40 min-h-9 flex-1 resize-none bg-transparent py-2 text-sm leading-5 outline-none placeholder:text-muted-foreground disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => send(draft)}
              disabled={!canSend}
              aria-label="Enviar"
              className={cn(
                "mb-0.5 flex size-8 shrink-0 items-center justify-center rounded-full transition-colors",
                canSend ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-muted text-muted-foreground",
              )}
            >
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
            </button>
          </div>
        )}

        <div className="mt-2 flex items-center justify-between gap-3 px-1 text-xs text-muted-foreground">
          <span
            className={cn(percent >= 80 && "text-warning-strong")}
            title={
              usage
                ? `${usage.used.toLocaleString("pt-BR")} de ${usage.monthly_limit.toLocaleString("pt-BR")} tokens`
                : undefined
            }
          >
            {usage ? `${percent}% do limite mensal usado · renova em ${formatDay(usage.resets_at)}` : ""}
          </span>

          {messages.length > 0 &&
            (confirmReset ? (
              <span className="flex shrink-0 items-center gap-3">
                Apagar esta conversa?
                <button
                  type="button"
                  onClick={() => resetMutation.mutate()}
                  disabled={resetMutation.isPending}
                  className="font-medium text-destructive hover:underline"
                >
                  Apagar
                </button>
                <button type="button" onClick={() => setConfirmReset(false)} className="hover:text-foreground">
                  Cancelar
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                disabled={isSending}
                className="flex shrink-0 items-center gap-1 hover:text-foreground disabled:opacity-50"
              >
                <RotateCcw className="h-3 w-3" />
                Nova conversa
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ disabled, onPick }: { disabled: boolean; onPick: (prompt: string) => void }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-2 text-center">
      <p className="text-base font-semibold text-foreground">Como posso te ajudar nesta questão?</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Eu te guio no raciocínio passo a passo e explico o gabarito quando você quiser.
      </p>

      <div className="mt-5 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
        {SUGGESTIONS.map(({ icon: Icon, title, prompt }) => (
          <button
            key={title}
            type="button"
            onClick={() => onPick(prompt)}
            disabled={disabled}
            className="group flex items-start gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-primary/40 disabled:pointer-events-none disabled:opacity-50"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
              <Icon className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold text-foreground">{title}</span>
              <span className="block text-xs text-muted-foreground">{prompt}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function AIAvatar() {
  return (
    <div
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
      aria-hidden
    >
      <Bot className="h-4 w-4" />
    </div>
  );
}

function UserAvatar({ user }: { user: ChatUser }) {
  const initials = (user?.username ?? "VC").slice(0, 2).toUpperCase();
  return (
    <Avatar className="size-8 shrink-0">
      <AvatarImage src={user?.avatar_url ?? ""} alt={user?.username ?? "Você"} className="object-cover" />
      <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">{initials}</AvatarFallback>
    </Avatar>
  );
}

/** Estilo do markdown da IA (o projeto não usa o plugin de tipografia do Tailwind). */
const MARKDOWN_CLASS = cn(
  "break-words text-[15px] leading-7 text-foreground/90",
  "[&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
  "[&_p]:my-3",
  "[&_ul]:my-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6",
  "[&_ol]:my-3 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6",
  "[&_li]:pl-1 [&_li>p]:my-0 [&_li::marker]:text-muted-foreground",
  "[&_strong]:font-semibold [&_strong]:text-foreground",
  "[&_h1]:mb-2 [&_h1]:mt-5 [&_h1]:text-base [&_h1]:font-semibold [&_h1]:text-foreground",
  "[&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-foreground",
  "[&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-[15px] [&_h3]:font-semibold [&_h3]:text-foreground",
  "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[13px]",
  "[&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0",
  "[&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground",
  "[&_hr]:my-4 [&_hr]:border-border",
  "[&_a]:text-primary [&_a]:underline",
  "[&_table]:my-3 [&_table]:w-full [&_table]:border-collapse [&_table]:text-sm",
  "[&_th]:border [&_th]:border-border [&_th]:bg-muted/50 [&_th]:px-3 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-semibold",
  "[&_td]:border [&_td]:border-border [&_td]:px-3 [&_td]:py-1.5",
);

function Message({ message, user }: { message: ChatMessage; user: ChatUser }) {
  const html = useMemo(() => (message.role === "model" ? renderMarkdown(message.content) : null), [message]);

  if (message.role === "user") {
    return (
      <div className="flex justify-end gap-3">
        <p className="max-w-[80%] whitespace-pre-wrap break-words rounded-xl rounded-tr-md bg-muted/70 px-4 py-2.5 text-[15px] leading-6 text-foreground">
          {message.content}
        </p>
        <UserAvatar user={user} />
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      <AIAvatar />
      <div className="min-w-0 flex-1 pt-1">
        <MathJax dynamic>
          <div className={MARKDOWN_CLASS} dangerouslySetInnerHTML={{ __html: html ?? "" }} />
        </MathJax>
        {message.created_at && <p className="mt-1.5 text-xs text-muted-foreground">{formatTime(message.created_at)}</p>}
      </div>
    </div>
  );
}
