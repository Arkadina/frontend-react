import { useState } from "react";

import { isImageURL } from "@/utils/isImageURL";

export type MotivadorImage = {
  /** Arquivo novo, ainda não enviado. Ausente quando a imagem já foi salva. */
  file?: File;
  /** URL para exibição: blob (novo) ou publicUrl (já salvo). */
  previewUrl: string;
  /** URL pública da imagem já persistida no bucket. */
  publicUrl?: string;
};

export type MotivadorEntry = {
  id: string;
  text: string;
  images: MotivadorImage[];
};

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png"];

export function createEmptyMotivador(): MotivadorEntry {
  return { id: crypto.randomUUID(), text: "", images: [] };
}

/** Reconstrói os textos motivadores a partir de `essays.texts`, agrupando cada imagem ao texto anterior. */
export function entriesFromEssayTexts(texts: string[]): MotivadorEntry[] {
  const entries: MotivadorEntry[] = [];

  for (const item of texts) {
    if (isImageURL(item)) {
      const lastEntry = entries[entries.length - 1];
      const image: MotivadorImage = { previewUrl: item, publicUrl: item };

      if (lastEntry) {
        lastEntry.images.push(image);
      } else {
        entries.push({ id: crypto.randomUUID(), text: "", images: [image] });
      }
    } else {
      entries.push({ id: crypto.randomUUID(), text: item, images: [] });
    }
  }

  return entries.length ? entries : [createEmptyMotivador()];
}

function releaseImages(entry: MotivadorEntry) {
  entry.images.forEach((image) => {
    if (image.file) URL.revokeObjectURL(image.previewUrl);
  });
}

export function useMotivadorEntries(initialEntries?: MotivadorEntry[]) {
  const [entries, setEntries] = useState<MotivadorEntry[]>(() =>
    initialEntries?.length ? initialEntries : [createEmptyMotivador()],
  );

  function updateText(id: string, text: string) {
    setEntries((current) => current.map((entry) => (entry.id === id ? { ...entry, text } : entry)));
  }

  function add() {
    setEntries((current) => [...current, createEmptyMotivador()]);
  }

  function remove(id: string) {
    setEntries((current) => {
      const target = current.find((entry) => entry.id === id);
      if (target) releaseImages(target);

      const next = current.filter((entry) => entry.id !== id);
      return next.length ? next : [createEmptyMotivador()];
    });
  }

  function addImages(id: string, files: File[]) {
    if (!files.length) return;

    const accepted: MotivadorImage[] = files.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setEntries((current) =>
      current.map((entry) => (entry.id === id ? { ...entry, images: [...entry.images, ...accepted] } : entry)),
    );
  }

  function removeImage(entryId: string, previewUrl: string) {
    setEntries((current) =>
      current.map((entry) => {
        if (entry.id !== entryId) return entry;

        entry.images
          .filter((image) => image.previewUrl === previewUrl)
          .forEach((image) => {
            if (image.file) URL.revokeObjectURL(image.previewUrl);
          });

        return { ...entry, images: entry.images.filter((image) => image.previewUrl !== previewUrl) };
      }),
    );
  }

  function reset(next?: MotivadorEntry[]) {
    setEntries((current) => {
      current.forEach(releaseImages);
      return next?.length ? next : [createEmptyMotivador()];
    });
  }

  return { entries, updateText, add, remove, addImages, removeImage, reset };
}
