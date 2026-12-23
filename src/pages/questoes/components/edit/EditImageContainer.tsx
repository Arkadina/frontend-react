import { Button } from "@/components/ui/button";
import { createClient } from "@/utils/supabase/client";
import { toast } from "sonner";
import { ClipboardPaste, Copy, Crop, ImagePlus, Trash2, Upload } from "lucide-react";
import { type ClipboardEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useFilePicker } from "use-file-picker";
import { FileAmountLimitValidator, FileSizeValidator, FileTypeValidator } from "use-file-picker/validators";
import ImageCropDialog from "@/pages/questoes/components/edit/ImageCropDialog";

type ImageItem = {
  id: number;
  created_at?: string;
  question_id: number;
  img_name: string;
  public_url: string;
};

type Props = {
  id: number;
};

export default function EditImageContainer({ id }: Props) {
  const [questionImages, setQuestionImages] = useState<ImageItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [editingImage, setEditingImage] = useState<ImageItem | null>(null);

  const supabase = useMemo(() => createClient(), []);

  const { openFilePicker, filesContent, plainFiles, clear } = useFilePicker({
    readAs: "DataURL",
    accept: ["image/*"],
    multiple: true,
    validators: [
      new FileAmountLimitValidator({ max: 5 }),
      new FileTypeValidator(["jpg", "png", "jpeg"]),
      new FileSizeValidator({ maxFileSize: 10 * 1024 * 1024 }),
    ],
  });

  const loadImages = useCallback(async () => {
    const { data, error } = await supabase
      .from("questions_images")
      .select("id, created_at, question_id, img_name, public_url")
      .eq("question_id", id)
      .order("created_at", { ascending: true });

    if (error) {
      toast.error("Não foi possível carregar as imagens.");
      return;
    }

    setQuestionImages((data ?? []) as ImageItem[]);
  }, [id, supabase]);

  useEffect(() => {
    void loadImages();
  }, [loadImages]);

  const handleDeleteImage = async (questionImageId: number, imgName: string) => {
    if (isUploading) return;

    setIsUploading(true);

    try {
      const { error: storageError } = await supabase.storage.from("questions_images").remove([`${id}/${imgName}`]);

      if (storageError) throw storageError;

      const { error: databaseError } = await supabase
        .from("questions_images")
        .delete()
        .eq("id", questionImageId)
        .eq("question_id", id);

      if (databaseError) {
        throw new Error(
          "O arquivo foi removido, mas não foi possível excluir o registro no banco. Atualize a lista e verifique o cadastro.",
        );
      }

      setQuestionImages((prev) => prev.filter((img) => img.id !== questionImageId));

      toast.success("Imagem removida com sucesso.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível remover a imagem.");
    } finally {
      setIsUploading(false);
    }
  };

  const uploadImages = async (files: File[]) => {
    if (files.length === 0 || isUploading) return;

    setIsUploading(true);

    try {
      const preparedFiles = files.map((file) => {
        const ext = file.name.includes(".") ? file.name.split(".").pop()?.toLowerCase() : file.type.split("/").pop();

        const normalizedExt = ext === "jpeg" ? "jpg" : ext;

        if (!normalizedExt || !["jpg", "png"].includes(normalizedExt) || file.size > 10 * 1024 * 1024) {
          throw new Error("Formato de imagem não suportado. Use JPG ou PNG de até 10 MB.");
        }

        const fileName = `${crypto.randomUUID()}.${normalizedExt}`;

        return {
          file,
          fileName,
          filePath: `${id}/${fileName}`,
        };
      });

      const uploadedPaths: string[] = [];

      try {
        const uploadedFiles = await Promise.all(
          preparedFiles.map(async ({ file, fileName, filePath }) => {
            const { error } = await supabase.storage.from("questions_images").upload(filePath, file, {
              contentType: file.type,
            });

            if (error) throw error;

            uploadedPaths.push(filePath);

            const { data } = supabase.storage.from("questions_images").getPublicUrl(filePath);

            return {
              question_id: id,
              img_name: fileName,
              public_url: data.publicUrl,
            };
          }),
        );

        const { data: images, error } = await supabase
          .from("questions_images")
          .insert(uploadedFiles)
          .select("id, created_at, question_id, img_name, public_url");

        if (error) throw error;

        setQuestionImages((prev) => [...prev, ...((images ?? []) as ImageItem[])]);

        toast.success(`${images?.length ?? 0} imagem(ns) enviada(s) com sucesso.`);
      } catch (error) {
        if (uploadedPaths.length > 0) {
          await supabase.storage.from("questions_images").remove(uploadedPaths);
        }

        throw error;
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar a imagem.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveImages = async () => {
    await uploadImages(plainFiles);
    clear();
  };

  const handlePaste = async (event: ClipboardEvent<HTMLDivElement>) => {
    const imageFiles = Array.from(event.clipboardData.items)
      .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
      .map((item) => item.getAsFile())
      .filter((file): file is File => file !== null);

    if (imageFiles.length === 0) return;

    event.preventDefault();

    // Evita formatos que não são aceitos pelo upload.
    const validFiles = imageFiles.filter((file) => ["image/jpeg", "image/png"].includes(file.type));

    if (validFiles.length === 0) {
      toast.error("Cole uma imagem JPG ou PNG.");
      return;
    }

    await uploadImages(validFiles);
  };

  const copyToClipboard = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("URL copiada.");
    } catch {
      toast.error("Não foi possível copiar a URL.");
    }
  };

  const handleCropConfirm = async (file: File): Promise<boolean> => {
    if (!editingImage || isUploading) return false;

    const originalImage = editingImage;
    const path = `${id}/${originalImage.img_name}`;

    setIsUploading(true);

    try {
      // Sobrescreve o arquivo original no Storage com a imagem recortada.
      const { error: uploadError } = await supabase.storage.from("questions_images").update(path, file, {
        contentType: "image/png",
        upsert: false,
      });

      if (uploadError) throw uploadError;

      // O nome e a URL continuam os mesmos, pois o arquivo foi sobrescrito.
      setQuestionImages((prev) =>
        prev.map((img) =>
          img.id === originalImage.id
            ? { ...img, img_name: originalImage.img_name, public_url: originalImage.public_url }
            : img,
        ),
      );

      setEditingImage(null);
      toast.success("Imagem recortada e atualizada com sucesso.");

      return true;
    } catch {
      return false;
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div
      className="space-y-5"
      onPaste={handlePaste}
      tabIndex={0}
      aria-label="Área de imagens. Cole uma imagem para enviá-la."
    >
      <div>
        <h3 className="text-sm font-semibold text-foreground">Imagens</h3>
        <p className="text-xs text-muted-foreground">Gerencie e edite imagens usadas na questão.</p>
      </div>

      {questionImages.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {questionImages.map((img) => (
            <div key={img.id} className="group relative overflow-hidden rounded-lg bg-muted">
              <img
                src={img.public_url}
                alt=""
                className="block aspect-square w-full bg-muted object-contain transition-transform group-hover:scale-105"
              />

              <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-foreground/40 p-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  disabled={isUploading}
                  onClick={() => setEditingImage(img)}
                  aria-label="Editar e recortar imagem"
                  title="Editar e recortar"
                >
                  <Crop size={15} />
                </Button>

                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  disabled={isUploading}
                  onClick={() => void copyToClipboard(img.public_url)}
                  aria-label="Copiar URL"
                  title="Copiar URL"
                >
                  <Copy size={15} />
                </Button>

                <Button
                  type="button"
                  size="icon"
                  variant="destructive"
                  disabled={isUploading}
                  onClick={() => void handleDeleteImage(img.id, img.img_name)}
                  aria-label="Excluir imagem"
                  title="Excluir imagem"
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex h-28 flex-col items-center justify-center gap-1 rounded-lg bg-muted/50 text-sm text-muted-foreground">
          <span>Nenhuma imagem adicionada</span>
          <span className="flex items-center gap-1 text-xs">
            <ClipboardPaste size={13} />
            Clique aqui e cole uma imagem para enviá-la
          </span>
        </div>
      )}

      {filesContent.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium text-foreground/75">Pré-visualização das imagens selecionadas</p>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {filesContent.map((file, index) => (
              <img
                key={`${file.name}-${index}`}
                src={file.content}
                alt=""
                className="aspect-square rounded-lg bg-muted object-contain"
              />
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={openFilePicker}
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={isUploading}
        >
          <ImagePlus size={15} />
          Selecionar
        </Button>

        <Button
          type="button"
          onClick={() => void handleSaveImages()}
          size="sm"
          className="gap-2"
          disabled={isUploading || plainFiles.length === 0}
        >
          <Upload size={15} />
          {isUploading ? "Processando..." : "Enviar"}
        </Button>
      </div>

      {editingImage && (
        <ImageCropDialog
          key={editingImage.id}
          open
          image={editingImage.public_url}
          onClose={() => {
            if (!isUploading) setEditingImage(null);
          }}
          onConfirm={handleCropConfirm}
        />
      )}
    </div>
  );
}
