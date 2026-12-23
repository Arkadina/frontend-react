import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { BookOpenText, Check } from "lucide-react";
import { toast } from "sonner";

import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";
import PageHeader from "@/components/shared/PageHeader";
import { usePageTitle } from "@/hooks/usePageTitle";
import { plural } from "@/utils/format";
import { Button } from "@/components/ui/button";
import EssayReader from "@/pages/redacoes/components/EssayReader";
import EssayCorrectionPanel, { type EssayFeedback } from "@/pages/redacoes/components/EssayCorrectionPanel";
import type { EssayGrading } from "@/types/essay";

type EssayPrompt = {
  id: number;
  title: string;
  institution: string;
  year: number;
  description: string;
  texts: string[];
  type?: string;
  grading: EssayGrading;
};

type UserEssay = {
  id: number;
  essay_id: number | null;
  content: string | null;
  status: string | null;
  model_feedback: EssayFeedback | null;
  corrected_at: string | null;
};

function normalizeEssayTexts(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (typeof item === "string" && item.trim()) return [item.trim()];

    if (
      item &&
      typeof item === "object" &&
      "content" in item &&
      typeof item.content === "string" &&
      item.content.trim()
    ) {
      return [item.content.trim()];
    }

    return [];
  });
}

export default function WriteEssayPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useUserStore((state) => state.user);
  const supabase = useMemo(() => createClient(), []);

  const [essay, setEssay] = useState<EssayPrompt | null>(null);
  const [userEssay, setUserEssay] = useState<UserEssay | null>(null);
  const [content, setContent] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isPromptOpen, setIsPromptOpen] = useState(false);

  usePageTitle(essay?.title ?? "Redação");

  useEffect(() => {
    if (!user || !id) return;

    let isMounted = true;

    async function loadUserEssay() {
      if (!user) return;

      const { data, error } = await supabase
        .from("essays_users")
        .select("id, essay_id, content, status, model_feedback, corrected_at")
        .eq("id", Number(id))
        .eq("user_id", user.id)
        .maybeSingle();

      if (!isMounted) return;

      if (error || !data) {
        if (error) console.error("Erro ao carregar redação:", error);
        toast.error("Não foi possível encontrar sua redação.");
        navigate("/redacoes", { replace: true });
        return;
      }

      const userEssayData = data as UserEssay;
      if (userEssayData.essay_id === null) {
        toast.error("Esta redação não está vinculada a uma proposta.");
        navigate("/redacoes", { replace: true });
        return;
      }

      const { data: promptData, error: promptError } = await supabase
        .from("essays")
        .select("id, title, institution, year, description, texts, type, grading")
        .eq("id", userEssayData.essay_id)
        .maybeSingle();

      if (!isMounted) return;

      if (promptError || !promptData) {
        if (promptError) console.error("Erro ao carregar proposta:", promptError);
        toast.error("Não foi possível carregar a proposta.");
        navigate("/redacoes", { replace: true });
        return;
      }

      setUserEssay({ ...userEssayData, model_feedback: (data.model_feedback as EssayFeedback | null) ?? null });
      setContent(userEssayData.content ?? "");
      setEssay({
        ...promptData,
        texts: normalizeEssayTexts(promptData.texts),
        type: promptData.type ?? undefined,
        grading: promptData.grading === "enem" ? "enem" : "geral",
      } as EssayPrompt);
      setIsLoading(false);
    }

    loadUserEssay();

    return () => {
      isMounted = false;
    };
  }, [id, navigate, supabase, user]);

  const saveDraft = useCallback(async () => {
    if (!user || !userEssay) return false;

    const { error } = await supabase
      .from("essays_users")
      .update({ content, status: "in_progress" })
      .eq("id", userEssay.id)
      .eq("user_id", user.id);

    if (error) {
      console.error("Erro ao salvar redação:", error);
      toast.error("Não foi possível salvar seu texto. Tente novamente.");
      return false;
    }

    toast.success("Rascunho salvo.");
    return true;
  }, [content, supabase, user, userEssay]);

  const saveEssay = useCallback(async () => {
    if (!user || !userEssay) return false;

    const { error } = await supabase
      .from("essays_users")
      .update({ content, status: "completed" })
      .eq("id", userEssay.id)
      .eq("user_id", user.id);

    if (error) {
      console.error("Erro ao salvar redação:", error);
      toast.error("Não foi possível salvar seu texto. Tente novamente.");
      return false;
    }

    toast.success("Redação concluída.");
    return true;
  }, [content, supabase, user, userEssay]);

  if (isLoading || !essay || !userEssay) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] w-full items-center justify-center px-4">
        <p className="text-sm text-muted-foreground">Carregando sua redação…</p>
      </main>
    );
  }

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  return (
    <main className="w-full pb-12">
      <PageHeader
        breadcrumb={[{ label: "Redações", href: "/redacoes" }, { label: essay.title }]}
        title={essay.title}
        description={`${essay.institution} · ${essay.year}`}
        actions={
          <Button type="button" variant="outline" className="h-10 px-4" onClick={() => setIsPromptOpen(true)}>
            <BookOpenText className="size-4" />
            Textos motivadores
          </Button>
        }
      >
        {essay.description && (
          <p className="mt-4 max-w-3xl text-sm leading-6 text-muted-foreground">{essay.description}</p>
        )}
      </PageHeader>

      <div className="page-container">
        <EssayReader
          essay={essay ? { ...essay, id: String(essay.id) } : undefined}
          open={isPromptOpen}
          onClose={() => setIsPromptOpen(false)}
        />

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Sua redação</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Escreva seu texto{essay.type ? ` (${essay.type.toLowerCase()})` : " dissertativo-argumentativo"}.
                </p>
              </div>
              <span className="text-sm tabular-nums text-muted-foreground">
                {plural(wordCount, "palavra", "palavras")}
              </span>
            </div>

            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Comece a escrever sua redação aqui..."
              aria-label="Texto da redação"
              className="mt-5 min-h-[420px] w-full resize-y rounded-md border border-input bg-background px-4 py-4 text-base leading-8 outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 sm:min-h-[560px]"
            />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">Salve seu rascunho para continuar depois.</p>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" onClick={() => saveDraft()} className="h-10 px-4">
                  Salvar rascunho
                </Button>
                <Button type="button" onClick={() => saveEssay()} className="h-10 px-4">
                  <Check className="size-4" />
                  Concluir redação
                </Button>
              </div>
            </div>
          </section>

          <EssayCorrectionPanel
            userEssayId={userEssay.id}
            content={content}
            wordCount={wordCount}
            grading={essay.grading}
            initialFeedback={userEssay.model_feedback}
            initialCorrectedAt={userEssay.corrected_at}
          />
        </div>
      </div>
    </main>
  );
}
