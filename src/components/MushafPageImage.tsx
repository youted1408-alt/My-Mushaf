import { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { RotateCw } from 'lucide-react';
import { RIWAYAH_MAP, getPageImageUrls, getSurahForPage, toArabicDigits } from '../constants/riwayat';
import { isUrlLoaded, markUrlLoaded } from '../utils/imageCache';
import type { ReadingTheme, RiwayahId } from '../types/mushaf';

interface MushafPageImageProps {
  riwayah: RiwayahId;
  page: number;
  theme: ReadingTheme;
  zoom?: number;
  priority?: boolean;
  showRiwayahCaption?: boolean;
  className?: string;
}

export function MushafPageImage({
  riwayah,
  page,
  theme,
  zoom = 1,
  priority = false,
  showRiwayahCaption = false,
  className = '',
}: MushafPageImageProps) {
  const [primaryUrl, fallbackUrl] = getPageImageUrls(riwayah, page);
  const [sourceIndex, setSourceIndex] = useState<0 | 1>(() =>
    isUrlLoaded(fallbackUrl) && !isUrlLoaded(primaryUrl) ? 1 : 0
  );
  const currentUrl = sourceIndex === 0 ? primaryUrl : fallbackUrl;
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>(() =>
    isUrlLoaded(currentUrl) ? 'loaded' : 'loading'
  );
  const [retrySeed, setRetrySeed] = useState(0);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Sync status without flashing shimmer when image is already in cache
  useEffect(() => {
    const preferredIndex: 0 | 1 = isUrlLoaded(fallbackUrl) && !isUrlLoaded(primaryUrl) ? 1 : 0;
    const url = preferredIndex === 0 ? primaryUrl : fallbackUrl;
    setSourceIndex(preferredIndex);
    setStatus(isUrlLoaded(url) ? 'loaded' : 'loading');
  }, [primaryUrl, fallbackUrl, retrySeed]);

  // Synchronously detect already-cached browser images before paint
  useLayoutEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      markUrlLoaded(currentUrl);
      if (status !== 'loaded') setStatus('loaded');
    }
  }, [currentUrl, status]);

  const riwayahMeta = RIWAYAH_MAP[riwayah];
  const surah = getSurahForPage(page);

  const filterClass =
    theme === 'sepia'
      ? 'mushaf-filter-sepia'
      : theme === 'night'
        ? 'mushaf-filter-night'
        : 'mushaf-filter-paper';

  const handleLoad = () => {
    markUrlLoaded(currentUrl);
    setStatus('loaded');
  };

  const handleError = () => {
    if (sourceIndex === 0) {
      setSourceIndex(1);
      setStatus(isUrlLoaded(fallbackUrl) ? 'loaded' : 'loading');
    } else {
      setStatus('error');
    }
  };

  const handleRetry = (e: React.MouseEvent) => {
    e.stopPropagation();
    setRetrySeed((n) => n + 1);
  };

  const alreadyLoaded = status === 'loaded' || isUrlLoaded(currentUrl);

  return (
    <div
      className={`relative flex flex-col items-center justify-center w-full h-full select-none ${className}`}
    >
      {showRiwayahCaption && (
        <div className="flex items-center justify-between w-full px-3 py-1.5 text-xs border-b border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--ink-secondary)] shrink-0">
          <span className="font-medium text-[var(--ink-primary)] truncate">
            {riwayahMeta.shortLabel}
          </span>
          <span className="font-arabic text-sm text-[var(--ink-primary)] shrink-0 mr-1" dir="rtl">
            {riwayahMeta.arabicName}
          </span>
        </div>
      )}

      <div
        data-page-scroll={zoom > 1.02 ? 'true' : undefined}
        className={`relative flex w-full flex-1 min-h-0 ${
          zoom > 1.02
            ? 'items-start justify-start overflow-auto drawer-scroll'
            : 'items-center justify-center overflow-hidden'
        }`}
        style={{ backgroundColor: 'var(--page-paper)' }}
      >
        {/* Shimmer placeholder only shown when image is genuinely still downloading */}
        {!alreadyLoaded && status === 'loading' && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 page-skeleton pointer-events-none"
            aria-hidden="true"
          >
            <div className="font-arabic text-2xl text-[var(--ink-muted)]/70">
              {surah.nameArabic}
            </div>
            <div className="text-xs text-[var(--ink-muted)]/70 tabular-nums">
              {toArabicDigits(page)} · {page}
            </div>
          </div>
        )}

        {/* Resilient error fallback */}
        {status === 'error' ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center m-auto">
            <p className="font-arabic text-xl text-[var(--ink-primary)]" dir="rtl">
              {surah.nameArabic} · صفحة {toArabicDigits(page)}
            </p>
            <p className="text-sm text-[var(--ink-secondary)] max-w-xs">
              Could not load page {page} for {riwayahMeta.shortLabel}. Please check your connection and try again.
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Retry page
            </button>
          </div>
        ) : (
          <img
            ref={imgRef}
            src={currentUrl}
            alt={`Mushaf al-Madinah — ${riwayahMeta.label}, Surah ${surah.nameSimple}, page ${page}`}
            referrerPolicy="no-referrer"
            draggable={false}
            loading="eager"
            fetchPriority={priority ? 'high' : 'low'}
            decoding={priority ? 'sync' : 'async'}
            onLoad={handleLoad}
            onError={handleError}
            style={
              zoom !== 1
                ? {
                    width: `${Math.round(zoom * 100)}%`,
                    height: zoom > 1.02 ? 'auto' : `${Math.round(zoom * 100)}%`,
                    minHeight: zoom > 1.02 ? `${Math.round(zoom * 100)}%` : undefined,
                    maxWidth: 'none',
                    margin: 'auto',
                  }
                : undefined
            }
            className={`block ${
              zoom === 1 ? 'w-full h-full' : 'shrink-0'
            } object-contain pointer-events-none ${filterClass} ${
              alreadyLoaded ? 'opacity-100' : 'opacity-0 transition-opacity duration-150'
            }`}
          />
        )}
      </div>
    </div>
  );
}
