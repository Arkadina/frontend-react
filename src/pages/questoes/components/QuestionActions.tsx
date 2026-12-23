import { Settings, Share2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { SITE_URL } from "@/constants/origin";
import DialogAddQuestionToList from "@/pages/questoes/components/DialogAddQuestionToList";
import { useUserStore } from "@/providers/UserStoreProvider";

type QuestionActionsProps = {
  questionId: number;
  isEditing?: boolean;
  setIsEditing?: (isEditing: boolean) => void;
};

/** Botões do canto da questão: editar (admin), salvar em lista e compartilhar. */
export default function QuestionActions({ questionId, isEditing = false, setIsEditing }: QuestionActionsProps) {
  const isAdmin = useUserStore((state) => state.user?.role === "admin");

  async function handleShare() {
    try {
      // O link aponta para o site público: quem recebe abre sem precisar de conta.
      await navigator.clipboard.writeText(`${SITE_URL}/questoes/${questionId}`);
      toast.success("Link da questão copiado.");
    } catch {
      toast.error("Não foi possível copiar o link.");
    }
  }

  return (
    <div className="flex shrink-0 items-center text-muted-foreground print:hidden">
      {isAdmin && setIsEditing && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Editar questão"
          title="Editar questão"
          aria-pressed={isEditing}
          onClick={() => setIsEditing(!isEditing)}
        >
          <Settings />
        </Button>
      )}
      <DialogAddQuestionToList questionId={questionId} />
      <Button variant="ghost" size="icon-sm" aria-label="Compartilhar" title="Compartilhar" onClick={handleShare}>
        <Share2 />
      </Button>
    </div>
  );
}
