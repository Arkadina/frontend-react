export function normalizeEssayTexts(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (typeof item === "string" && item.trim()) {
      return [item.trim()];
    }

    if (
      item &&
      typeof item === "object" &&
      "content" in item &&
      typeof item.content === "string" &&
      item.content.trim()
    ) {
      return [item.content.trim()];
    }

    return [];
  });
}
