import { useState, useEffect } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { useUserStore } from "@/providers/UserStoreProvider";
import { Pencil, Loader2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { toast } from "sonner";

interface DialogUpdatePerfilProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactElement;
}

function DialogUpdatePerfil({ open, onOpenChange, trigger }: DialogUpdatePerfilProps) {
  const user = useUserStore((state) => state.user);
  const setUserDescription = useUserStore((state) => state.setUserDescription);
  const [internalOpen, setInternalOpen] = useState(false);
  const [description, setDescription] = useState(user?.description || "");
  const [isLoading, setIsLoading] = useState(false);
  const supabase = createClient();

  const isControlled = open !== undefined;
  const currentOpen = isControlled ? open : internalOpen;

  const handleOpenChange = (newOpen: boolean) => {
    if (isControlled) {
      onOpenChange?.(newOpen);
    } else {
      setInternalOpen(newOpen);
    }
  };

  // Update description when user changes or dialog opens
  useEffect(() => {
    if (currentOpen) {
      setDescription(user?.description || "");
    }
  }, [currentOpen, user?.description]);

  const handleSave = async () => {
    if (!user) return;

    if (description === user.description) {
      handleOpenChange(false);
      return;
    }

    if (!description) {
      toast.error("A descrição não pode ser vazia.");
      return;
    }

    if (description.length > 200) {
      toast.error("A descrição não pode exceder 200 caracteres.");
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.from("users").update({ description }).eq("id", user.id);
      if (error) throw error;
      setUserDescription(description);
      handleOpenChange(false);
      toast.success("Descrição atualizada com sucesso.");
    } catch (error) {
      console.error("Erro ao atualizar descrição:", error);
      toast.error("Não foi possível salvar a descrição. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={currentOpen} onOpenChange={handleOpenChange}>
      {trigger ? (
        <DialogTrigger render={trigger} />
      ) : (
        <DialogTrigger
          render={
            <Button variant="outline" className="h-10 px-4">
              <Pencil className="size-4" />
              Editar perfil
            </Button>
          }
        />
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar perfil</DialogTitle>
          <DialogDescription>Edite sua descrição para outros usuários saberem mais sobre você.</DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <Textarea
            placeholder="Escreva uma descrição sobre você…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="min-h-[120px]"
            maxLength={200}
            aria-label="Descrição"
            disabled={isLoading}
          />
          <p className="mt-2 text-right text-xs tabular-nums text-muted-foreground">{description.length}/200</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading && <Loader2 className="size-4 animate-spin" />}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default DialogUpdatePerfil;
