import { useState } from "react";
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
import { useUserStore } from "@/providers/UserStoreProvider";
import { toast } from "sonner";
import { uploadProfileImage } from "@/pages/perfil/components/uploadProfileImage";
import { Camera, ImageIcon, Loader2 } from "lucide-react";
import { useFilePicker } from "use-file-picker";
import { FileAmountLimitValidator, FileSizeValidator, FileTypeValidator } from "use-file-picker/validators";

export default function DialogUpdateBanner() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const user = useUserStore((state) => state.user);
  const setUserBannerURL = useUserStore((state) => state.setUserBannerURL);

  const {
    openFilePicker: openBannerPicker,
    filesContent: bannerFilesContent,
    clear: clearBanner,
  } = useFilePicker({
    readAs: "ArrayBuffer",
    accept: ["image/jpeg", "image/png", "image/jpg"],
    multiple: false,
    validators: [
      new FileAmountLimitValidator({ max: 1 }),
      new FileTypeValidator(["jpg", "png", "jpeg"]),
      new FileSizeValidator({ maxFileSize: 10 * 1024 * 1024 /* 10 MB */ }),
    ],
  });

  async function handleUpdateBannerImage() {
    if (bannerFilesContent.length === 0 || !user) return;
    setIsLoading(true);

    const { url, error } = await uploadProfileImage({ userId: user.id, kind: "banner", file: bannerFilesContent[0] });

    setIsLoading(false);
    if (error || !url) {
      toast.error("Não foi possível atualizar a capa. Tente novamente.");
      return;
    }

    setUserBannerURL(url);
    setIsOpen(false);
    clearBanner();
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) clearBanner();
      }}
    >
      <DialogTrigger
        render={
          <Button
          size="sm"
          variant="secondary"
          className="bg-background/10 hover:bg-background/40 text-white border-0 backdrop-blur-sm shadow-sm"
        >
          <Camera className="h-4 w-4 mr-2" />
            Editar capa
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Alterar capa do perfil</DialogTitle>
          <DialogDescription>Escolha uma imagem para personalizar o topo do seu perfil.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-6 py-6">
          {bannerFilesContent.length > 0 ? (
            <div className="relative h-32 w-full rounded-lg overflow-hidden border-2 border-muted">
              <img
                src={URL.createObjectURL(new Blob([bannerFilesContent[0].content]))}
                alt="Prévia da capa"
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openBannerPicker()}
              className="h-32 w-full rounded-lg border-2 border-dashed border-muted-foreground/25 flex flex-col items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors gap-2 bg-muted/20"
            >
              <ImageIcon className="h-8 w-8 text-muted-foreground" />
              <span className="text-xs text-muted-foreground font-medium">Clique para selecionar uma imagem</span>
            </button>
          )}

          <div className="text-center space-y-1">
            <p className="text-xs text-muted-foreground">
              Recomendamos uma imagem com resolução de 1500 × 500 px.
              <br />
              Formatos suportados: JPG, PNG. Máximo de 10 MB.
            </p>
          </div>
        </div>

        <DialogFooter className="sm:justify-between gap-2">
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={handleUpdateBannerImage} disabled={isLoading || bannerFilesContent.length === 0}>
            {isLoading && <Loader2 className="size-4 animate-spin" />}
            Salvar alterações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
