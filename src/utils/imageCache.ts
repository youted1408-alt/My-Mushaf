/**
 * Lightweight in-memory image cache & throttled background preloader.
 * Ensures already-fetched Mushaf pages paint instantaneously with zero shimmer
 * and prevents preloading from starving the active page's network request.
 */
const loadedUrls = new Set<string>();
const inFlightUrls = new Set<string>();
const retainedImages = new Map<string, HTMLImageElement>();
const MAX_RETAINED = 24;

export function markUrlLoaded(url: string): void {
  loadedUrls.add(url);
  inFlightUrls.delete(url);
}

export function isUrlLoaded(url: string): boolean {
  return loadedUrls.has(url);
}

/**
 * Loads a single URL into browser memory cache without competing with priority images.
 */
export function preloadUrl(url: string): Promise<boolean> {
  if (loadedUrls.has(url)) return Promise.resolve(true);
  if (inFlightUrls.has(url)) return Promise.resolve(false);

  inFlightUrls.add(url);
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    // Keep a small LRU reference map so the browser keeps decoded bitmaps warm
    if (retainedImages.size >= MAX_RETAINED) {
      const oldestKey = retainedImages.keys().next().value;
      if (oldestKey) retainedImages.delete(oldestKey);
    }
    retainedImages.set(url, img);

    img.onload = () => {
      markUrlLoaded(url);
      resolve(true);
    };
    img.onerror = () => {
      inFlightUrls.delete(url);
      retainedImages.delete(url);
      resolve(false);
    };
    img.src = url;
  });
}

/**
 * Sequentially preloads a list of URLs with low concurrency so the active page
 * and UI thread always stay responsive.
 */
export function preloadQueue(
  urls: string[],
  signal: { cancelled: boolean },
  concurrency = 2
): void {
  const pending = urls.filter((u) => !loadedUrls.has(u) && !inFlightUrls.has(u));
  if (pending.length === 0) return;

  let index = 0;

  const runNext = () => {
    if (signal.cancelled || index >= pending.length) return;
    const url = pending[index++];
    void preloadUrl(url).finally(() => {
      if (!signal.cancelled) runNext();
    });
  };

  for (let i = 0; i < Math.min(concurrency, pending.length); i++) {
    runNext();
  }
}
