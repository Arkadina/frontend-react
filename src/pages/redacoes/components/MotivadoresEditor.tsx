import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import MotivadorEntryCard from "@/pages/redacoes/components/MotivadorEntryCard";
import type { MotivadorEntry } from "@/pages/redacoes/components/motivadores";

type Props = {
  entries: MotivadorEntry[];
  onAdd: () => void;
  onRemove: (id: string) => void;
  onTextChange: (id: string, text: string) => void;
  onAddImages: (id: string, files: File[]) => void;
  onRemoveImage: (id: string, previewUrl: string) => void;
};

export default function MotivadoresEditor({
  entries,
  onAdd,
  onRemove,
  onTextChange,
  onAddImages,
  onRemoveImage,
}: Props) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <Label>Textos motivadores</Label>
        <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={onAdd}>
          <Plus className="size-3.5" />
          Adicionar texto
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Cada texto pode receber imagens (JPG ou PNG, até 5 MB). A ordem definida aqui é mantida na leitura.
      </p>

      <div className="space-y-3">
        {entries.map((entry, index) => (
          <MotivadorEntryCard
            key={entry.id}
            entry={entry}
            index={index}
            onTextChange={(text) => onTextChange(entry.id, text)}
            onAddImages={(files) => onAddImages(entry.id, files)}
            onRemoveImage={(previewUrl) => onRemoveImage(entry.id, previewUrl)}
            onRemove={() => onRemove(entry.id)}
          />
        ))}
      </div>
    </div>
  );
}
