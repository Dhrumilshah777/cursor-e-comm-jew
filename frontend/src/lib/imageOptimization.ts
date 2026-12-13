/**
 * Helpers for serving high-sharpness images without double-compressing
 * ImageKit-hosted assets through Next.js Image Optimization.
 */

export function isImageKitUrl(src: string): boolean {
  if (!src) return false;
  try {
    const parsed = new URL(src);
    return parsed.hostname === "ik.imagekit.io";
  } catch {
    return false;
  }
}

export function getOptimizedImageSrc(
  src: string,
  width?: number,
  quality = 90,
): string {
  if (!isImageKitUrl(src)) return src;

  try {
    const parsed = new URL(src);
    if (parsed.searchParams.has("tr")) return src;

    const transforms = [
      ...(width ? [`w-${width}`] : []),
      `q-${quality}`,
      "f-auto",
    ];
    parsed.searchParams.set("tr", transforms.join(","));
    return parsed.toString();
  } catch {
    return src;
  }
}
