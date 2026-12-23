import { ImagePlus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useFilePicker } from "use-file-picker";
import { FileSizeValidator, FileTypeValidator } from "use-file-picker/validators";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES, type MotivadorEntry } from "@/pages/redacoes/components/motivadores";

type Props = {
  entry: MotivadorEntry;
  index: number;
  onTextChange: (text: string) => void;
  onAddImages: (files: File[]) => void;
  onRemoveImage: (previewUrl: string) => void;
  onRemove: () => void;
};

export default function MotivadorEntryCard({
  entry,
  index,
  onTextChange,
  onAddImages,
  onRemoveImage,
  onRemove,
}: Props) {
  const { openFilePicker } = useFilePicker({
    readAs: "DataURL",
    accept: ALLOWED_IMAGE_TYPES,
    multiple: true,
    validators: [
      new FileTypeValidator(["jpg", "jpeg", "png"]),
      new FileSizeValidator({ maxFileSize: MAX_IMAGE_BYTES }),
    ],
    onFilesSuccessfullySelected: ({ plainFiles }) => onAddImages(plainFiles),
    onFilesRejected: (data) => {
      if (data.errors.some((error) => error.name === "FileTypeError")) {
        toast.error("Use imagens JPG ou PNG.");
        return;
      }

      if (data.errors.some((error) => error.name === "FileSizeError")) {
        toast.error("Cada imagem deve ter no máximo 5 MB.");
        return;
      }

      toast.error("Não foi possível selecionar a imagem.");
    },
  });

  return (
    <div className="rounded-xl border border-primary/20 bg-primary-soft/30 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-primary-soft-foreground">Texto {index + 1}</span>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remover texto ${index + 1}`}
          title="Remover texto"
          className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-primary-soft hover:text-primary-soft-foreground"
        >
          <X className="size-4" />
        </button>
      </div>

      <Textarea
        value={entry.text}
        onChange={(event) => onTextChange(event.target.value)}
        placeholder={`Cole o Texto ${index + 1} aqui...`}
        rows={4}
      />

      {entry.images.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {entry.images.map((image) => (
            <div
              key={image.previewUrl}
              className="group relative overflow-hidden rounded-lg border border-border/60 bg-card"
            >
              <img src={image.previewUrl} alt="" className="aspect-square w-full object-cover" />
              <button
                type="button"
                onClick={() => onRemoveImage(image.previewUrl)}
                aria-label="Remover imagem"
                title="Remover imagem"
                className="absolute right-1 top-1 inline-flex size-6 items-center justify-center rounded-md bg-foreground/50 text-white opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={openFilePicker}
        className="mt-3 gap-1.5 border-dashed border-primary/20 text-primary-soft-foreground hover:border-primary hover:bg-primary-soft"
      >
        <ImagePlus className="size-3.5" />
        Adicionar imagem
      </Button>
    </div>
  );
}
