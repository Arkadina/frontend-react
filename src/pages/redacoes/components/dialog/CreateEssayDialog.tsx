import { type FormEvent, useMemo, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import type { Essay } from "@/types/essay";
import { createClient } from "@/utils/supabase/client";

import MotivadorEntryCard from "@/pages/redacoes/components/MotivadorEntryCard";
import EssayMetaFields, { type EssayMeta } from "@/pages/redacoes/components/EssayMetaFields";
import { createEssay } from "@/pages/redacoes/components/createEssay";
import { useMotivadorEntries } from "@/pages/redacoes/components/motivadores";

type Props = {
  onCreated: (essay: Essay) => void;
};

const INITIAL_META: EssayMeta = {
  title: "",
  institution: "",
  year: "",
  description: "",
  type: "",
  origin: "",
  grading: "geral",
};

export default function CreateEssayDialog({ onCreated }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [meta, setMeta] = useState<EssayMeta>(INITIAL_META);
  const { entries, updateText, add, remove, addImages, removeImage, reset: resetEntries } = useMotivadorEntries();

  function updateMeta<K extends keyof EssayMeta>(field: K, value: EssayMeta[K]) {
    setMeta((current) => ({ ...current, [field]: value }));
  }

  function resetForm() {
    setMeta(INITIAL_META);
    setError("");
    resetEntries();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const filledEntries = entries.filter((entry) => entry.text.trim() || entry.images.length);

    if (
      !meta.title.trim() ||
      !meta.institution.trim() ||
      !meta.year ||
      !meta.description.trim() ||
      !meta.type.trim() ||
      !meta.origin ||
      !filledEntries.length
    ) {
      setError("Preencha todos os campos e adicione pelo menos um texto motivador ou imagem.");
      return;
    }

    setIsSubmitting(true);

    try {
      const essay = await createEssay(supabase, {
        title: meta.title.trim(),
        institution: meta.institution.trim(),
        year: Number(meta.year),
        description: meta.description.trim(),
        type: meta.type.trim(),
        origin: meta.origin,
        grading: meta.grading,
        entries: filledEntries,
      });

      onCreated(essay);
      toast.success("Redação criada com sucesso.");
      resetForm();
      setOpen(false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Não foi possível criar a redação.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) resetForm();
        setOpen(value);
      }}
    >
      <DialogTrigger
        render={
          <Button
            variant="default"
            size="lg"
            className="h-11 gap-2 rounded-xl bg-primary px-4 text-primary-foreground hover:bg-primary"
          >
            <Plus className="size-4" />
            Nova redação
          </Button>
        }
      />

      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Criar nova redação</DialogTitle>
          <DialogDescription>Cadastre uma proposta e seus textos motivadores (com imagens).</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <EssayMetaFields values={meta} onChange={updateMeta} />

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <Label>Textos motivadores</Label>
              <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={add}>
                <Plus className="size-3.5" />
                Adicionar texto
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Cada texto pode receber imagens (JPG ou PNG, até 5 MB). A ordem definida aqui é mantida na leitura.
            </p>

            <div className="space-y-3">
              {entries.map((entry, index) => (
                <MotivadorEntryCard
                  key={entry.id}
                  entry={entry}
                  index={index}
                  onTextChange={(text) => updateText(entry.id, text)}
                  onAddImages={(files) => addImages(entry.id, files)}
                  onRemoveImage={(previewUrl) => removeImage(entry.id, previewUrl)}
                  onRemove={() => remove(entry.id)}
                />
              ))}
            </div>
          </div>

          {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-primary text-primary-foreground hover:bg-primary"
            >
              {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
              Criar redação
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
