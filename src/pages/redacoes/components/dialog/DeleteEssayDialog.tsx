import { useMemo, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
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

import { deleteEssay } from "@/pages/redacoes/components/createEssay";

type Props = {
  essay: Essay;
  onDeleted: (id: string) => void;
};

export default function DeleteEssayDialog({ essay, onDeleted }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    setIsDeleting(true);
    setError("");

    try {
      await deleteEssay(supabase, Number(essay.id), essay.texts.filter(isImageURL));

      onDeleted(essay.id);
      toast.success("Redação excluída com sucesso.");
      setOpen(false);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Não foi possível excluir a redação.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-destructive"
            title="Excluir redação"
            aria-label="Excluir redação"
          >
            <Trash2 className="size-3.5" />
          </Button>
        }
      />

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Excluir redação</DialogTitle>
          <DialogDescription>
            Tem certeza que deseja excluir &ldquo;{essay.title}&rdquo;? Esta ação não pode ser desfeita e as imagens
            vinculadas também serão removidas.
          </DialogDescription>
        </DialogHeader>

        {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isDeleting}>
            Cancelar
          </Button>
          <Button type="button" variant="destructive" onClick={handleDelete} disabled={isDeleting}>
            {isDeleting && <Loader2 className="mr-2 size-4 animate-spin" />}
            Excluir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
