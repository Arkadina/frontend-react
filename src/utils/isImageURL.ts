export function isImageURL(url: string) {
  if (typeof url !== "string") return false;

  const imagePattern = /(https?:\/\/.*\.(?:png|jpg|jpeg|gif|bmp|webp|svg)(\?.*)?$)/i;

  return imagePattern.test(url);
}
