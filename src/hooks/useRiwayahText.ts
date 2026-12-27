import { useState, useEffect, useCallback } from 'react';
import type { RiwayahId, RiwayahPageData } from '../types/mushaf';

const cache = new Map<RiwayahId, RiwayahPageData>();
const inFlight = new Map<RiwayahId, Promise<RiwayahPageData>>();

async function loadRiwayahData(riwayah: RiwayahId): Promise<RiwayahPageData> {
  const existing = cache.get(riwayah);
  if (existing) return existing;

  const running = inFlight.get(riwayah);
  if (running) return running;

  const promise = fetch(`${import.meta.env.BASE_URL}data/${riwayah}.json`, { cache: 'force-cache' })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<RiwayahPageData>;
    })
    .then((data) => {
      cache.set(riwayah, data);
      inFlight.delete(riwayah);
      return data;
    })
    .catch((err) => {
      inFlight.delete(riwayah);
      throw err;
    });

  inFlight.set(riwayah, promise);
  return promise;
}

export function useRiwayahText(riwayah: RiwayahId, enabled = true) {
  const [data, setData] = useState<RiwayahPageData | null>(() => cache.get(riwayah) ?? null);
  const [loading, setLoading] = useState<boolean>(() => enabled && !cache.has(riwayah));
  const [error, setError] = useState<boolean>(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    const cached = cache.get(riwayah);
    if (cached) {
      setData(cached);
      setLoading(false);
      setError(false);
      return;
    }

    setLoading(true);
    setError(false);

    loadRiwayahData(riwayah)
      .then((result) => {
        if (!active) return;
        setData(result);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [riwayah, enabled, retryCount]);

  const reload = useCallback(() => {
    cache.delete(riwayah);
    setRetryCount((n) => n + 1);
  }, [riwayah]);

  return { data, loading, error, reload };
}
