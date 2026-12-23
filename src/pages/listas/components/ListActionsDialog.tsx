import { type ReactElement, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertTriangle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { useListsStore } from "@/providers/ListStoreProvider";
import { createClient } from "@/utils/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

type Props = {
  children?: ReactElement;
  id: string;
  name: string;
  onRenamed?: (name: string) => void;
};

export function ListActionsDialog({ children, id, name, onRenamed }: Props) {
  const supabase = createClient();
  const [isOpen, setIsOpen] = useState(false);
  const [newName, setNewName] = useState(name);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const lists = useListsStore((state) => state.lists);
  const setUserLists = useListsStore((state) => state.setUserLists);
  const removeUserListById = useListsStore((state) => state.removeUserListById);

  async function handleRename() {
    if (!newName.trim()) return;
    setLoading(true);

    if (newName.trim() === name.trim()) {
      toast.error("O novo nome não pode ser igual ao nome atual.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("lists").update({ name: newName.trim() }).eq("id", id);

    if (error) {
      toast.error("Erro ao renomear lista. Tente novamente.");
      setLoading(false);
      return;
    }

    if (lists) setUserLists(lists.map((list) => (list.id === id ? { ...list, name: newName.trim() } : list)));
    onRenamed?.(newName.trim());
    toast.success("Lista renomeada com sucesso.");
    setLoading(false);
    setIsOpen(false);
  }

  async function handleDelete() {
    setLoading(true);

    const { error } = await supabase.from("lists").delete().eq("id", id);

    if (error) {
      toast.error("Erro ao excluir lista. Tente novamente.");
      setLoading(false);
      return;
    }

    toast.success("Lista excluída com sucesso.");
    setLoading(false);
    removeUserListById(id);
    navigate("/listas");
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) setNewName(name);
      }}
    >
      <DialogTrigger render={children} />

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Configurações da lista</DialogTitle>
          <DialogDescription>Gerencie as configurações da sua lista.</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="general" className="mt-2">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="general">Geral</TabsTrigger>
            <TabsTrigger value="danger">Excluir lista</TabsTrigger>
          </TabsList>

          {/* Geral */}
          <TabsContent value="general" className="mt-4">
            <div className="space-y-6">
              <div className="space-y-1">
                <h3 className="font-semibold">Nome da lista</h3>
                <p className="text-sm text-muted-foreground">Escolha um nome que facilite identificar esta lista.</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="list-name">Nome</Label>
                <Input
                  id="list-name"
                  value={newName}
                  maxLength={100}
                  placeholder="Ex.: Revisão de Radiologia"
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleRename();
                  }}
                />
              </div>

              <div className="flex justify-end">
                <Button disabled={loading || !newName.trim() || newName.trim() === name.trim()} onClick={handleRename}>
                  Salvar alterações
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* Excluir */}
          <TabsContent value="danger" className="mt-4">
            <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-5">
              <div className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>

                <div className="flex-1 space-y-2">
                  <div>
                    <h3 className="font-semibold text-destructive">Excluir lista</h3>

                    <p className="text-sm text-muted-foreground">
                      Esta ação removerá permanentemente a lista{" "}
                      <span className="font-medium text-foreground">"{name}"</span> e todas as informações associadas.
                      Essa ação não poderá ser desfeita.
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <Button variant="destructive" disabled={loading} onClick={handleDelete}>
                      Excluir lista
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
