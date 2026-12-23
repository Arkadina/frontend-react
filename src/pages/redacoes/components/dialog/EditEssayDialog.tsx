import { type FormEvent, useMemo, useState } from "react";
import { Loader2, Pencil } from "lucide-react";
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
import type { Essay } from "@/types/essay";
import { createClient } from "@/utils/supabase/client";
import { isImageURL } from "@/utils/isImageURL";

import EssayMetaFields, { type EssayMeta } from "@/pages/redacoes/components/EssayMetaFields";
import MotivadoresEditor from "@/pages/redacoes/components/MotivadoresEditor";
import { updateEssay } from "@/pages/redacoes/components/createEssay";
import {
  entriesFromEssayTexts,
  useMotivadorEntries,
  type MotivadorImage,
} from "@/pages/redacoes/components/motivadores";

type Props = {
  essay: Essay;
  onUpdated: (essay: Essay) => void;
};

export default function EditEssayDialog({ essay, onUpdated }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-primary-soft-foreground"
            title="Editar redação"
            aria-label="Editar redação"
          >
            <Pencil className="size-3.5" />
          </Button>
        }
      />
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Editar redação</DialogTitle>
          <DialogDescription>Atualize os dados da proposta e seus textos motivadores.</DialogDescription>
        </DialogHeader>
        <EditEssayForm key={essay.id} essay={essay} onUpdated={onUpdated} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

type FormProps = {
  essay: Essay;
  onUpdated: (essay: Essay) => void;
  onDone: () => void;
};

function EditEssayForm({ essay, onUpdated, onDone }: FormProps) {
  const supabase = useMemo(() => createClient(), []);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [meta, setMeta] = useState<EssayMeta>({
    title: essay.title,
    institution: essay.institution,
    year: String(essay.year),
    description: essay.description,
    type: essay.type ?? "",
    origin: essay.origin ?? "",
    grading: essay.grading ?? "geral",
  });

  const initialEntries = useMemo(() => entriesFromEssayTexts(essay.texts), [essay.texts]);
  const { entries, updateText, add, remove, addImages, removeImage } = useMotivadorEntries(initialEntries);

  function updateMeta<K extends keyof EssayMeta>(field: K, value: EssayMeta[K]) {
    setMeta((current) => ({ ...current, [field]: value }));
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
      const originalImages = essay.texts.filter(isImageURL);
      const keptUrls = new Set(
        entries.flatMap((entry) => entry.images.map((image) => image.publicUrl ?? image.previewUrl)),
      );
      const removedImages: MotivadorImage[] = originalImages
        .filter((url) => !keptUrls.has(url))
        .map((url) => ({ previewUrl: url, publicUrl: url }));

      const updated = await updateEssay(supabase, Number(essay.id), {
        title: meta.title.trim(),
        institution: meta.institution.trim(),
        year: Number(meta.year),
        description: meta.description.trim(),
        type: meta.type.trim(),
        origin: meta.origin,
        grading: meta.grading,
        entries: filledEntries,
        removedImages,
      });

      onUpdated(updated);
      toast.success("Redação atualizada com sucesso.");
      onDone();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Não foi possível atualizar a redação.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <EssayMetaFields values={meta} onChange={updateMeta} />
      <MotivadoresEditor
        entries={entries}
        onAdd={add}
        onRemove={remove}
        onTextChange={updateText}
        onAddImages={addImages}
        onRemoveImage={removeImage}
      />
      {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting} className="bg-primary text-primary-foreground hover:bg-primary">
          {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
          Salvar alterações
        </Button>
      </DialogFooter>
    </form>
  );
}
