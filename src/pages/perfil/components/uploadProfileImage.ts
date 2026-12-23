import { createClient } from "@/utils/supabase/client";

type ProfileImageKind = "avatar" | "banner";

/**
 * Uploads the user's avatar or banner to storage and saves its URL on the user row.
 * The file path is fixed per user, so the URL gets a version query to bust caches
 * (otherwise the browser/CDN keeps showing the old image for `cacheControl` seconds).
 */
export async function uploadProfileImage({
  userId,
  kind,
  file,
}: {
  userId: string;
  kind: ProfileImageKind;
  file: { name: string; content: ArrayBuffer };
}): Promise<{ url: string | null; error: string | null }> {
  const supabase = createClient();
  const path = `${userId}/${kind}.png`;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "png";

  const { error: uploadError } = await supabase.storage.from("users").upload(path, file.content, {
    contentType: `image/${extension === "jpg" ? "jpeg" : extension}`,
    cacheControl: "600",
    upsert: true,
  });
  if (uploadError) return { url: null, error: uploadError.message };

  const { data } = supabase.storage.from("users").getPublicUrl(path);
  const url = `${data.publicUrl}?v=${Date.now()}`;

  const { error: updateError } = await supabase
    .from("users")
    .update(kind === "avatar" ? { avatar_url: url } : { banner_url: url })
    .eq("id", userId);
  if (updateError) return { url: null, error: updateError.message };

  return { url, error: null };
}
