import { useState } from "react";
import { ReactCrop, type Crop, type PixelCrop, centerCrop, makeAspectCrop } from "react-image-crop";

import "react-image-crop/dist/ReactCrop.css";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Props = {
  open: boolean;
  image: string;
  onClose: () => void;
  onConfirm: (file: File) => Promise<boolean>;
};

export default function ImageCropDialog({ open, image, onClose, onConfirm }: Props) {
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
  const [imageElement, setImageElement] = useState<HTMLImageElement | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleImageLoad = (event: React.SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget;
    setImageElement(img);

    setCrop(
      centerCrop(
        makeAspectCrop({ unit: "%", width: 80 }, undefined as never, img.width, img.height),
        img.width,
        img.height,
      ),
    );
  };

  const handleConfirm = async () => {
    if (!completedCrop || !imageElement || isProcessing) return;

    setIsProcessing(true);

    try {
      const scaleX = imageElement.naturalWidth / imageElement.width;
      const scaleY = imageElement.naturalHeight / imageElement.height;

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(completedCrop.width * scaleX);
      canvas.height = Math.round(completedCrop.height * scaleY);

      const context = canvas.getContext("2d");
      if (!context) throw new Error("Não foi possível recortar a imagem.");

      context.drawImage(
        imageElement,
        completedCrop.x * scaleX,
        completedCrop.y * scaleY,
        completedCrop.width * scaleX,
        completedCrop.height * scaleY,
        0,
        0,
        canvas.width,
        canvas.height,
      );

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => (result ? resolve(result) : reject(new Error("Falha ao gerar a imagem."))),
          "image/png",
        );
      });

      const file = new File([blob], `recorte-${crypto.randomUUID()}.png`, {
        type: "image/png",
      });

      if (await onConfirm(file)) onClose();
    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Recortar imagem</DialogTitle>
        </DialogHeader>

        <div className="flex max-h-[65vh] justify-center overflow-auto rounded-lg bg-primary p-3">
          <ReactCrop
            crop={crop}
            onChange={(_, percentCrop) => setCrop(percentCrop)}
            onComplete={(pixelCrop) => setCompletedCrop(pixelCrop)}
            keepSelection
          >
            <img
              src={image}
              alt="Imagem para recortar"
              onLoad={handleImageLoad}
              crossOrigin="anonymous"
              className="block max-h-[60vh] max-w-full object-contain"
            />
          </ReactCrop>
        </div>

        <p className="text-xs text-muted-foreground">
          Arraste a área selecionada ou puxe os cantos e as laterais para definir o recorte.
        </p>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={!completedCrop || isProcessing}>
            {isProcessing ? "Salvando..." : "Salvar recorte"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
