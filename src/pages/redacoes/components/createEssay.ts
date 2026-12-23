import { createClient } from "@/utils/supabase/client";
import type { Essay, EssayGrading, EssayOrigin } from "@/types/essay";
import type { MotivadorEntry, MotivadorImage } from "@/pages/redacoes/components/motivadores";

type Supabase = ReturnType<typeof createClient>;

/**
 * No banco, `essays.id` é numérico; o tipo `Essay` do app usa string porque
 * quem chama normaliza o id com `String(essay.id)`.
 */
function toEssay(row: unknown) {
  return row as Essay;
}

type EssayImageRow = { essay_id: number; img_name: string; public_url: string };

export type EssayInput = {
  title: string;
  institution: string;
  year: number;
  description: string;
  type: string;
  origin: EssayOrigin;
  grading: EssayGrading;
  entries: MotivadorEntry[];
};

export type UpdateEssayInput = EssayInput & {
  /** Imagens já salvas que foram removidas na edição e devem ser apagadas do bucket/tabela. */
  removedImages: MotivadorImage[];
};

const BUCKET = "essays";
const PUBLIC_PATH_MARKER = `/object/public/${BUCKET}/`;

function buildExtension(file: File) {
  const rawExt = file.name.includes(".") ? file.name.split(".").pop()?.toLowerCase() : file.type.split("/").pop();
  return rawExt === "jpeg" ? "jpg" : rawExt;
}

function publicUrlToPath(publicUrl: string): string | null {
  const index = publicUrl.indexOf(PUBLIC_PATH_MARKER);
  if (index === -1) return null;

  return decodeURIComponent(publicUrl.slice(index + PUBLIC_PATH_MARKER.length).split("?")[0]);
}

async function uploadImage(supabase: Supabase, essayId: number, file: File): Promise<EssayImageRow> {
  const fileName = `${crypto.randomUUID()}.${buildExtension(file)}`;
  const filePath = `${essayId}/${fileName}`;

  const { error } = await supabase.storage.from(BUCKET).upload(filePath, file, { contentType: file.type });
  if (error) throw error;

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(filePath);

  return { essay_id: essayId, img_name: fileName, public_url: data.publicUrl };
}

/**
 * Monta `texts` mantendo a ordem de leitura: cada texto seguido das URLs das suas imagens.
 * Imagens novas são enviadas ao bucket; imagens já salvas reutilizam a `publicUrl`.
 */
async function resolveEntries(supabase: Supabase, essayId: number, entries: MotivadorEntry[]) {
  const imageRows: EssayImageRow[] = [];
  const texts: string[] = [];

  for (const entry of entries) {
    const text = entry.text.trim();
    if (text) texts.push(text);

    const urls = await Promise.all(
      entry.images.map(async (image) => {
        if (!image.file) {
          return image.publicUrl ?? image.previewUrl;
        }

        const row = await uploadImage(supabase, essayId, image.file);
        imageRows.push(row);
        return row.public_url;
      }),
    );

    texts.push(...urls);
  }

  return { imageRows, texts };
}

async function removeStoredImages(supabase: Supabase, images: MotivadorImage[]) {
  const urls = images.map((image) => image.publicUrl ?? image.previewUrl);
  const paths = urls.map(publicUrlToPath).filter((path): path is string => path !== null);

  if (paths.length) {
    const { error } = await supabase.storage.from(BUCKET).remove(paths);
    if (error) throw error;
  }

  const { error } = await supabase.from("essays_images").delete().in("public_url", urls);
  if (error) throw error;
}

export async function createEssay(supabase: Supabase, input: EssayInput): Promise<Essay> {
  const { title, institution, year, description, type, origin, grading, entries } = input;

  const { data, error } = await supabase
    .from("essays")
    .insert({
      title,
      institution,
      year,
      description,
      type,
      origin,
      grading,
      texts: entries.map((entry) => entry.text.trim()).filter(Boolean),
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Não foi possível criar a redação.");
  }

  const essayId = Number(data.id);
  const { imageRows, texts } = await resolveEntries(supabase, essayId, entries);

  if (!imageRows.length) {
    return toEssay(data);
  }

  const { error: imageError } = await supabase.from("essays_images").insert(imageRows);
  if (imageError) throw imageError;

  const { data: updated, error: updateError } = await supabase
    .from("essays")
    .update({ texts })
    .eq("id", essayId)
    .select("*")
    .single();

  if (updateError) throw updateError;

  return toEssay(updated);
}

export async function updateEssay(supabase: Supabase, essayId: number, input: UpdateEssayInput): Promise<Essay> {
  const { title, institution, year, description, type, origin, grading, entries, removedImages } = input;

  const { imageRows, texts } = await resolveEntries(supabase, essayId, entries);

  const { data, error } = await supabase
    .from("essays")
    .update({ title, institution, year, description, type, origin, grading, texts })
    .eq("id", essayId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Não foi possível atualizar a redação.");
  }

  if (imageRows.length) {
    const { error: imageError } = await supabase.from("essays_images").insert(imageRows);
    if (imageError) throw imageError;
  }

  if (removedImages.length) {
    await removeStoredImages(supabase, removedImages);
  }

  return toEssay(data);
}

export async function deleteEssay(supabase: Supabase, essayId: number, imageUrls: string[]): Promise<void> {
  const paths = imageUrls.map(publicUrlToPath).filter((path): path is string => path !== null);

  if (paths.length) {
    const { error } = await supabase.storage.from(BUCKET).remove(paths);
    if (error) throw error;
  }

  const { error: imageError } = await supabase.from("essays_images").delete().eq("essay_id", essayId);
  if (imageError) throw imageError;

  const { error } = await supabase.from("essays").delete().eq("id", essayId);
  if (error) throw error;
}
