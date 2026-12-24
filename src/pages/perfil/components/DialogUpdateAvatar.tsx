import { useState } from "react";
import { useUserStore } from "@/providers/UserStoreProvider";
import { toast } from "sonner";
import { uploadProfileImage } from "@/pages/perfil/components/uploadProfileImage";
import { useFilePicker } from "use-file-picker";
import { FileAmountLimitValidator, FileSizeValidator, FileTypeValidator } from "use-file-picker/validators";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Camera, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DialogUpdateAvatar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const user = useUserStore((state) => state.user);
  const setUserAvatarURL = useUserStore((state) => state.setUserAvatarURL);

  const {
    openFilePicker: openAvatarPicker,
    filesContent: avatarFilesContent,
    clear: clearAvatar,
  } = useFilePicker({
    readAs: "ArrayBuffer",
    accept: ["image/jpeg", "image/png", "image/jpg"],
    multiple: false,
    validators: [
      new FileAmountLimitValidator({ max: 1 }),
      new FileTypeValidator(["jpg", "png", "jpeg"]),
      new FileSizeValidator({ maxFileSize: 5 * 1024 * 1024 /* 5 MB */ }),
    ],
  });

  async function handleUpdateAvatarImage() {
    if (avatarFilesContent.length === 0 || !user) return;
    setIsLoading(true);

    const { url, error } = await uploadProfileImage({ userId: user.id, kind: "avatar", file: avatarFilesContent[0] });

    setIsLoading(false);
    if (error || !url) {
      toast.error("Não foi possível atualizar a foto. Tente novamente.");
      return;
    }

    setUserAvatarURL(url);
    setIsOpen(false);
    clearAvatar();
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) clearAvatar();
      }}
    >
      <DialogTrigger>
        <div className="relative group cursor-pointer">
          <Avatar className="h-32 w-32 sm:h-40 sm:w-40 border-4 border-background rounded-full bg-background">
            <AvatarImage src={user?.avatar_url ?? ""} className="object-cover" />
            <AvatarFallback className="text-4xl bg-muted font-bold text-muted-foreground">
              {user?.username?.charAt(0).toUpperCase() ?? ""}
            </AvatarFallback>
          </Avatar>

          {/* Hover Overlay */}
          <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <Camera className="h-8 w-8 text-white" />
          </div>
        </div>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Alterar foto de perfil</DialogTitle>
          <DialogDescription>Escolha uma nova imagem para seu avatar.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-6 py-6">
          {avatarFilesContent.length > 0 ? (
            <div className="relative h-40 w-40 rounded-full overflow-hidden border-4 border-muted">
              <img
                src={URL.createObjectURL(new Blob([avatarFilesContent[0].content]))}
                alt="Prévia da foto"
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAvatarPicker()}
              className="h-40 w-40 rounded-full border-2 border-dashed border-muted-foreground/25 flex flex-col items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors gap-2"
            >
              <Camera className="h-8 w-8 text-muted-foreground" />
              <span className="text-xs text-muted-foreground font-medium">Clique para selecionar</span>
            </button>
          )}

          <div className="text-center space-y-1">
            <p className="text-xs text-muted-foreground max-w-[250px]">
              Recomendamos uma imagem quadrada de pelo menos 400 × 400 px, em JPG ou PNG de até 5 MB.
            </p>
          </div>
        </div>
        <DialogFooter className="sm:justify-between gap-2">
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={handleUpdateAvatarImage} disabled={isLoading || avatarFilesContent.length === 0}>
            {isLoading && <Loader2 className="size-4 animate-spin" />}
            Salvar alterações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
