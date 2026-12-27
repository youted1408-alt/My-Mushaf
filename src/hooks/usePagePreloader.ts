import { useEffect } from 'react';
import { TOTAL_PAGES, getPageImageUrls } from '../constants/riwayat';
import { isUrlLoaded, preloadQueue } from '../utils/imageCache';
import type { RiwayahId } from '../types/mushaf';

/**
 * Preloads neighboring pages gently AFTER a short delay so the currently
 * visible page always gets full bandwidth and paints as fast as possible.
 */
export function usePagePreloader(
  riwayah: RiwayahId,
  page: number,
  radius = 3,
  secondaryRiwayah?: RiwayahId | null
): void {
  useEffect(() => {
    const signal = { cancelled: false };

    const activeRiwayat: RiwayahId[] =
      secondaryRiwayah && secondaryRiwayah !== riwayah
        ? [riwayah, secondaryRiwayah]
        : [riwayah];

    // Order by reading likelihood: +1, -1, +2, +3, -2
    const offsets: number[] = [];
    for (let i = 1; i <= radius; i++) {
      offsets.push(i);
      if (i <= 2) offsets.push(-i);
    }

    const targets: string[] = [];
    for (const offset of offsets) {
      const p = page + offset;
      if (p < 1 || p > TOTAL_PAGES) continue;
      for (const r of activeRiwayat) {
        const [primaryUrl] = getPageImageUrls(r, p);
        if (!isUrlLoaded(primaryUrl)) {
          targets.push(primaryUrl);
        }
      }
    }

    if (targets.length === 0) return undefined;

    // Wait briefly so the current visible page gets full network priority first
    const timer = window.setTimeout(() => {
      if (!signal.cancelled) {
        preloadQueue(targets, signal, 2);
      }
    }, 180);

    return () => {
      signal.cancelled = true;
      window.clearTimeout(timer);
    };
  }, [riwayah, page, radius, secondaryRiwayah]);
}
