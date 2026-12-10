/** Dev uses Vite proxies + splice middleware. Pages is static. */
export const IS_PAGES =
  import.meta.env.PROD || import.meta.env.VITE_STATIC === "1";

export function baseUrl(): string {
  const b = import.meta.env.BASE_URL || "/";
  return b.endsWith("/") ? b : `${b}/`;
}

export function dataUrl(rel: string): string {
  return `${baseUrl()}data/${rel.replace(/^\//, "")}`;
}

/** Public static asset under Vite `base` (Pages = `/pulsetape/…`). */
export function assetUrl(rel: string): string {
  return `${baseUrl()}${rel.replace(/^\//, "")}`;
}

export function dexApiUrl(path: string): string {
  if (IS_PAGES) {
    return `https://api.dexscreener.com${path.startsWith("/") ? path : `/${path}`}`;
  }
  return `/dex${path.startsWith("/") ? path : `/${path}`}`;
}

export function geckoApiUrl(path: string): string {
  if (IS_PAGES) {
    return `https://api.geckoterminal.com${path.startsWith("/") ? path : `/${path}`}`;
  }
  return `/gecko${path.startsWith("/") ? path : `/${path}`}`;
}
