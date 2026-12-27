import { useState, useEffect, useRef } from 'react';
import { ChevronUp, ChevronDown, Minus, Plus } from 'lucide-react';
import {
  RIWAYAH_MAP,
  TOTAL_PAGES,
  clampPage,
  getHizbForPage,
  getJuzForPage,
  getSurahForPage,
  toArabicDigits,
} from '../constants/riwayat';
import type { RiwayahId } from '../types/mushaf';

interface BottomSliderBarProps {
  page: number;
  riwayah: RiwayahId;
  onJumpToPage: (page: number) => void;
  onStepPage: (delta: number) => void;
  windowWidth: number;
  minWidth: number;
  maxWidth: number;
  onWindowWidthChange: (width: number) => void;
}

export function BottomSliderBar({
  page,
  riwayah,
  onJumpToPage,
  onStepPage,
  windowWidth,
  minWidth,
  maxWidth,
  onWindowWidthChange,
}: BottomSliderBarProps) {
  const [scrubPage, setScrubPage] = useState<number | null>(null);
  const latestScrubRef = useRef<number | null>(null);
  const [editingInput, setEditingInput] = useState(false);
  const [inputValue, setInputValue] = useState(String(page));

  useEffect(() => {
    if (!editingInput) setInputValue(String(page));
  }, [page, editingInput]);

  const commitScrub = () => {
    if (latestScrubRef.current !== null) {
      const target = latestScrubRef.current;
      latestScrubRef.current = null;
      setScrubPage(null);
      onJumpToPage(target);
    }
  };

  const activePage = scrubPage ?? page;
  const surah = getSurahForPage(activePage);
  const juz = getJuzForPage(activePage);
  const hizb = getHizbForPage(activePage);
  const riwayahMeta = RIWAYAH_MAP[riwayah];

  const handleInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(inputValue, 10);
    if (!Number.isNaN(parsed)) {
      onJumpToPage(clampPage(parsed));
    }
    setEditingInput(false);
  };

  // Compute RTL thumb percent for preview bubble positioning (page 1 on right = ~100%, page 604 on left = ~0%)
  const rtlPercent = ((TOTAL_PAGES - activePage) / (TOTAL_PAGES - 1)) * 100;

  return (
    <footer className="relative z-20 shrink-0 border-t border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 sm:px-5 py-2">
      {/* Live preview tooltip while sliding the page bar */}
      {scrubPage !== null && (
        <div
          className="absolute -top-11 -translate-x-1/2 pointer-events-none px-3 py-1.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] shadow-md whitespace-nowrap flex items-center gap-2 text-xs z-30"
          style={{
            left: `clamp(96px, ${rtlPercent}%, calc(100% - 96px))`,
          }}
        >
          <span className="font-arabic text-sm text-[var(--ink-primary)]" dir="rtl">
            {surah.nameArabic}
          </span>
          <span className="text-[var(--ink-muted)]" aria-hidden="true">·</span>
          <span className="font-medium text-[var(--ink-primary)] tabular-nums">
            Page {scrubPage}
          </span>
          <span className="text-[var(--ink-muted)] tabular-nums">
            Juz {juz.juz}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 sm:gap-5 max-w-[1600px] mx-auto">
        {/* Left zone: Next page button (RTL left arrow) + active metadata */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => onStepPage(1)}
            disabled={page >= TOTAL_PAGES}
            aria-label="Next page"
            className="flex sm:hidden items-center justify-center w-9 h-9 rounded-md border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-[var(--ink-primary)] disabled:opacity-30 cursor-pointer shrink-0"
          >
            <ChevronDown className="w-4 h-4" />
          </button>

          <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--ink-secondary)] whitespace-nowrap">
            <span className="font-arabic text-base text-[var(--ink-primary)] leading-none" dir="rtl">
              {surah.nameArabic}
            </span>
            <span className="text-[var(--ink-muted)]" aria-hidden="true">·</span>
            <span className="font-medium text-[var(--ink-primary)]">{surah.nameSimple}</span>
            <span className="text-[var(--ink-muted)]" aria-hidden="true">·</span>
            <span className="tabular-nums">Juz {juz.juz}</span>
            <span className="text-[var(--ink-muted)] hidden lg:inline" aria-hidden="true">·</span>
            <span className="tabular-nums hidden lg:inline">Hizb {hizb.hizb}</span>
            <span className="text-[var(--ink-muted)] hidden xl:inline" aria-hidden="true">·</span>
            <span className="hidden xl:inline text-[var(--ink-muted)]">{riwayahMeta.arabicName}</span>
          </div>
        </div>

        {/* Center zone: Authentic RTL sliding page bar (Page 1 on right → Page 604 on left) */}
        <div className="flex items-center gap-2.5 flex-1 min-w-[120px] max-w-xl">
          <span className="text-[11px] text-[var(--ink-muted)] tabular-nums hidden sm:inline shrink-0">
            604
          </span>
          <input
            type="range"
            dir="rtl"
            min={1}
            max={TOTAL_PAGES}
            step={1}
            value={activePage}
            onChange={(e) => {
              const val = Number(e.target.value);
              latestScrubRef.current = val;
              setScrubPage(val);
            }}
            onPointerUp={commitScrub}
            onMouseUp={commitScrub}
            onTouchEnd={commitScrub}
            onKeyUp={commitScrub}
            onBlur={commitScrub}
            aria-label="Slide to Mushaf page (right-to-left)"
            className="mushaf-range w-full"
          />
          <span className="text-[11px] text-[var(--ink-muted)] tabular-nums hidden sm:inline shrink-0">
            1
          </span>
        </div>

        {/* Right zone: Page number jump + inline window size control (desktop) + Prev arrow (mobile) */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          {/* Desktop inline window size adjuster */}
          <div className="hidden lg:flex items-center gap-1.5 border-r border-[var(--surface-border)] pr-4">
            <button
              type="button"
              onClick={() => onWindowWidthChange(Math.max(minWidth, windowWidth - 60))}
              disabled={windowWidth <= minWidth}
              aria-label="Decrease window size"
              title="Smaller window (-)"
              className="p-1.5 rounded text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] disabled:opacity-30 transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min={minWidth}
              max={maxWidth}
              step={10}
              value={Math.min(maxWidth, Math.max(minWidth, windowWidth))}
              onChange={(e) => onWindowWidthChange(Number(e.target.value))}
              aria-label="Window width"
              title={`Window width: ${windowWidth}px`}
              className="mushaf-range w-24"
            />
            <button
              type="button"
              onClick={() => onWindowWidthChange(Math.min(maxWidth, windowWidth + 60))}
              disabled={windowWidth >= maxWidth}
              aria-label="Increase window size"
              title="Larger window (+)"
              className="p-1.5 rounded text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] disabled:opacity-30 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Clickable page number input */}
          {editingInput ? (
            <form onSubmit={handleInputSubmit} className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                max={TOTAL_PAGES}
                autoFocus
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onBlur={handleInputSubmit}
                aria-label="Enter page number"
                className="w-14 px-2 py-1 text-xs font-medium text-center tabular-nums rounded border border-[var(--accent)] bg-[var(--surface-elevated)] text-[var(--ink-primary)] focus:outline-none"
              />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setInputValue(String(page));
                setEditingInput(true);
              }}
              title="Click to jump to a specific page"
              className="px-2 py-1 rounded text-xs font-medium tabular-nums text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span className="font-arabic text-sm mr-1.5 hidden sm:inline">
                {toArabicDigits(page)}
              </span>
              {page} <span className="text-[var(--ink-muted)]">/ 604</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onStepPage(-1)}
            disabled={page <= 1}
            aria-label="Previous page"
            className="flex sm:hidden items-center justify-center w-9 h-9 rounded-md border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-[var(--ink-primary)] disabled:opacity-30 cursor-pointer shrink-0"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </footer>
  );
}
