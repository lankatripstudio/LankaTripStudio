// Same rules as the API (apps/api-node/src/lib/imageUrl.ts) so the admin preview shows what will be saved.
/**
 * Turns the links people usually copy (Google Images result, Google Drive share link,
 * Unsplash photo page, Dropbox or Imgur page) into a direct image address that an <img> can show.
 * Any other https link, an uploaded /uploads/ path or a built-in /images/ path is kept as it is.
 */
export function normalizeImageUrl(raw: string): string {
  const value = raw.trim();
  if (!value || value.startsWith("/uploads/") || value.startsWith("/images/")) return value;
  let url: URL;
  try { url = new URL(value); } catch { return value; }
  const host = url.hostname.replace(/^www\./, "");

  // Google Images: https://www.google.com/imgres?imgurl=<real image>&…
  if (/^google\.[a-z.]+$/.test(host) && url.searchParams.get("imgurl")) return normalizeImageUrl(url.searchParams.get("imgurl")!);

  // Google Drive share link: /file/d/<id>/view, /open?id=<id>, /uc?id=<id>
  if (host === "drive.google.com") {
    const fileId = url.pathname.match(/\/file\/d\/([^/]+)/)?.[1] ?? url.searchParams.get("id");
    if (fileId) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w2000`;
  }

  // Unsplash photo page: /photos/<words>-<11 character id>
  if (host === "unsplash.com") {
    const segment = url.pathname.match(/^\/photos\/([^/]+)/)?.[1];
    if (segment) {
      const photoId = segment.length > 11 && segment.at(-12) === "-" ? segment.slice(-11) : segment;
      return `https://unsplash.com/photos/${photoId}/download?force=true&w=1600`;
    }
  }

  // Dropbox share link: ask for the raw file instead of the preview page.
  if (host === "dropbox.com") { url.searchParams.delete("dl"); url.searchParams.set("raw", "1"); return url.toString(); }

  // Imgur page: imgur.com/<id> → i.imgur.com/<id>.jpg
  if (host === "imgur.com") {
    const imageId = url.pathname.match(/^\/([A-Za-z0-9]{5,10})$/)?.[1];
    if (imageId) return `https://i.imgur.com/${imageId}.jpg`;
  }

  return url.toString();
}

export function isAllowedImageUrl(value: string): boolean {
  return !value || /^https?:\/\//i.test(value) || value.startsWith("/uploads/") || value.startsWith("/images/");
}
