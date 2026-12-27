import { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronUp, ChevronDown, GripVertical } from 'lucide-react';
import { MushafPageImage } from './MushafPageImage';
import { MushafTextPage } from './MushafTextPage';
import { TOTAL_PAGES, clampPage, getSpreadPair } from '../constants/riwayat';
import type {
  AyahHighlight,
  AyahSelection,
  ReadingTheme,
  RenderEngine,
  RiwayahId,
  ViewMode,
} from '../types/mushaf';

interface SlidingMushafDeckProps {
  page: number;
  riwayah: RiwayahId;
  compareRiwayah: RiwayahId;
  viewMode: ViewMode;
  renderEngine: RenderEngine;
  theme: ReadingTheme;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  fontScale: number;
  /** Desired window width in pixels (clamped responsively to any screen size) */
  windowWidth: number;
  /** Desired window height percent of available container (50–100) */
  windowHeightPct: number;
  onWindowWidthChange: (width: number) => void;
  minWidth: number;
  maxWidth: number;
  highlights: Record<string, AyahHighlight>;
  selectedAyahKey: string | null;
  onSelectAyah: (selection: AyahSelection) => void;
  onPageChange: (page: number) => void;
  onToggleChrome?: () => void;
  slideCommand?: { target: number; seq: number } | null;
}

const TRANSITION_MS = 260;

export function SlidingMushafDeck({
  page,
  riwayah,
  compareRiwayah,
  viewMode,
  renderEngine,
  theme,
  zoom,
  onZoomChange,
  fontScale,
  windowWidth,
  windowHeightPct,
  onWindowWidthChange,
  minWidth,
  maxWidth,
  highlights,
  selectedAyahKey,
  onSelectAyah,
  onPageChange,
  onToggleChrome,
  slideCommand,
}: SlidingMushafDeckProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1200,
    h: typeof window !== 'undefined' ? window.innerHeight - 130 : 720,
  }));
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [compareSplit, setCompareSplit] = useState(50);

  const pointerState = useRef<{
    id: number;
    startX: number;
    startY: number;
    lastY: number;
    lastTime: number;
    axis: 'none' | 'x' | 'y';
    moved: boolean;
    startedOnInteractive: boolean;
    scrollEl: HTMLElement | null;
  } | null>(null);

  const settleTimer = useRef<number | null>(null);
  const wheelLockTimer = useRef<number | null>(null);
  const lastCommandSeq = useRef<number>(0);

  // Responsive effective mode: force single page on narrow phones/portrait screens
  const canDualPage = viewportSize.w >= 768;
  const effectiveMode: ViewMode = viewMode === 'single' || !canDualPage ? 'single' : viewMode;
  const step = effectiveMode === 'spread' ? 2 : 1;

  const currentPair = getSpreadPair(page);
  const prevPageNum =
    effectiveMode === 'spread'
      ? Math.max(1, currentPair.right - 2)
      : Math.max(1, page - 1);
  const nextPageNum =
    effectiveMode === 'spread'
      ? Math.min(TOTAL_PAGES, currentPair.right + 2)
      : Math.min(TOTAL_PAGES, page + 1);

  const canGoPrev = effectiveMode === 'spread' ? currentPair.right > 1 : page > 1;
  const canGoNext =
    effectiveMode === 'spread'
      ? currentPair.left !== null
        ? currentPair.left < TOTAL_PAGES
        : currentPair.right < TOTAL_PAGES
      : page < TOTAL_PAGES;

  // Live responsive tracking across all screen sizes & orientations
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateSize = () => {
      setViewportSize({
        w: el.clientWidth || window.innerWidth,
        h: el.clientHeight || window.innerHeight - 130,
      });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute safe responsive gutters for every screen size (320px -> 4K)
  const sideGutter =
    viewportSize.w < 480 ? 12 : viewportSize.w < 640 ? 20 : viewportSize.w < 1024 ? 76 : 120;
  const availableMax = Math.max(260, Math.min(maxWidth, viewportSize.w - sideGutter));
  const safeMinWidth = Math.min(minWidth, availableMax);
  const clampedFrameWidth = Math.max(safeMinWidth, Math.min(windowWidth, availableMax));
  const perPaneWidth = effectiveMode === 'single' ? clampedFrameWidth : Math.round(clampedFrameWidth / 2);

  // Adjustable height percentage of viewport (clamped safely so reading stays comfortable)
  const clampedHeightPct = Math.max(55, Math.min(100, windowHeightPct));

  const clearSettleTimer = () => {
    if (settleTimer.current !== null) {
      window.clearTimeout(settleTimer.current);
      settleTimer.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearSettleTimer();
      if (wheelLockTimer.current !== null) {
        window.clearTimeout(wheelLockTimer.current);
      }
    };
  }, []);

  const commitSlide = useCallback(
    (direction: 'next' | 'prev' | 'cancel', explicitTarget?: number) => {
      const frameH = frameRef.current?.clientHeight || viewportSize.h || 640;
      clearSettleTimer();

      if (direction === 'cancel') {
        setIsAnimating(true);
        setDragOffsetY(0);
        settleTimer.current = window.setTimeout(() => {
          setIsAnimating(false);
        }, TRANSITION_MS);
        return;
      }

      if (direction === 'next' && !canGoNext) {
        commitSlide('cancel');
        return;
      }
      if (direction === 'prev' && !canGoPrev) {
        commitSlide('cancel');
        return;
      }

      const destination =
        explicitTarget !== undefined
          ? clampPage(explicitTarget)
          : direction === 'next'
            ? nextPageNum
            : prevPageNum;

      // Vertical sliding: NEXT page slides UP (-frameH), PREVIOUS page slides DOWN (+frameH)
      setIsAnimating(true);
      setDragOffsetY(direction === 'next' ? -frameH : frameH);

      settleTimer.current = window.setTimeout(() => {
        onPageChange(destination);
        setIsAnimating(false);
        setDragOffsetY(0);
      }, TRANSITION_MS);
    },
    [canGoNext, canGoPrev, nextPageNum, onPageChange, prevPageNum, viewportSize.h]
  );

  // External button / keyboard slide animations
  useEffect(() => {
    if (!slideCommand || slideCommand.seq === lastCommandSeq.current) return;
    lastCommandSeq.current = slideCommand.seq;
    const diff = slideCommand.target - page;
    if (diff === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || Math.abs(diff) > step + 1) {
      onPageChange(clampPage(slideCommand.target));
      return;
    }

    if (diff > 0) {
      commitSlide('next', slideCommand.target);
    } else {
      commitSlide('prev', slideCommand.target);
    }
  }, [slideCommand, page, step, commitSlide, onPageChange]);

  // Respect internal page scroll before triggering vertical wheel page slide; handle Ctrl/Cmd+Wheel zoom
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.1 : -0.1;
        const nextZoom = Math.max(0.5, Math.min(2.5, +(zoom + delta).toFixed(2)));
        onZoomChange(nextZoom);
        return;
      }

      if (isAnimating || wheelLockTimer.current !== null) return;
      if (Math.abs(e.deltaY) < 24 || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;

      const target = e.target as HTMLElement | null;
      const scrollEl = target?.closest('[data-page-scroll="true"]') as HTMLElement | null;
      if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 4) {
        const atTop = scrollEl.scrollTop <= 2;
        const atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 2;
        if ((e.deltaY > 0 && !atBottom) || (e.deltaY < 0 && !atTop)) {
          return; // Let user scroll comfortably inside the zoomed page first
        }
      }

      const direction = e.deltaY > 0 ? 'next' : 'prev';
      if ((direction === 'next' && !canGoNext) || (direction === 'prev' && !canGoPrev)) {
        return;
      }

      wheelLockTimer.current = window.setTimeout(() => {
        wheelLockTimer.current = null;
      }, TRANSITION_MS + 160);

      commitSlide(direction);
    },
    [canGoNext, canGoPrev, commitSlide, isAnimating, onZoomChange, zoom]
  );

  // Pointer drag handlers for vertical sliding (does not block clicking ayat to highlight!)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (isAnimating) return;

    const target = e.target as HTMLElement | null;
    const isAyah = Boolean(target?.closest('[data-ayah-key]'));
    const scrollEl = target?.closest('[data-page-scroll="true"]') as HTMLElement | null;

    pointerState.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: performance.now(),
      axis: 'none',
      moved: false,
      startedOnInteractive: isAyah,
      scrollEl,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = pointerState.current;
    if (!st || st.id !== e.pointerId) return;

    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;

    if (st.axis === 'none') {
      if (Math.abs(dy) > 10 || Math.abs(dx) > 10) {
        // If page content itself is scrollable and not at edge, let native scroll handle vertical drag
        if (st.scrollEl && st.scrollEl.scrollHeight > st.scrollEl.clientHeight + 4) {
          const atTop = st.scrollEl.scrollTop <= 2;
          const atBottom =
            st.scrollEl.scrollTop + st.scrollEl.clientHeight >= st.scrollEl.scrollHeight - 2;
          if ((dy < 0 && !atBottom) || (dy > 0 && !atTop)) {
            st.axis = 'x';
            return;
          }
        }
        st.axis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';
        if (st.axis === 'y') {
          setIsDragging(true);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Safe ignore
          }
        }
      } else {
        return;
      }
    }

    if (st.axis === 'y') {
      st.moved = true;
      st.lastY = e.clientY;
      st.lastTime = performance.now();

      let offset = dy;
      if ((dy < 0 && !canGoNext) || (dy > 0 && !canGoPrev)) {
        offset = dy * 0.22;
      }
      setDragOffsetY(offset);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = pointerState.current;
    if (!st || st.id !== e.pointerId) return;
    pointerState.current = null;
    setIsDragging(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (st.axis !== 'y' || !st.moved) {
      // Quiet tap on empty area (not an ayah) exits distraction-free mode if active
      if (
        !st.startedOnInteractive &&
        Math.abs(e.clientX - st.startX) < 6 &&
        Math.abs(e.clientY - st.startY) < 6 &&
        onToggleChrome
      ) {
        onToggleChrome();
      }
      return;
    }

    const totalDy = e.clientY - st.startY;
    const elapsed = Math.max(16, performance.now() - st.lastTime);
    const frameH = frameRef.current?.clientHeight || 640;
    const velocity = (e.clientY - st.lastY) / elapsed;
    const threshold = Math.min(125, frameH * 0.16);

    if ((totalDy < -threshold || (totalDy < -32 && velocity < -0.32)) && canGoNext) {
      commitSlide('next');
    } else if ((totalDy > threshold || (totalDy > 32 && velocity > 0.32)) && canGoPrev) {
      commitSlide('prev');
    } else {
      commitSlide('cancel');
    }
  };

  // Symmetric drag-to-resize side handles
  const handleResizeStart = (side: 'left' | 'right', e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startWidth = clampedFrameWidth;
    setIsResizing(true);

    const onMove = (moveEvent: PointerEvent) => {
      const delta = moveEvent.clientX - startX;
      const widthChange = side === 'right' ? delta * 2 : -delta * 2;
      const next = Math.max(safeMinWidth, Math.min(availableMax, Math.round(startWidth + widthChange)));
      onWindowWidthChange(next);
    };

    const onUp = () => {
      setIsResizing(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // Center split handle in Compare mode
  const handleCompareSplitStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const container = frameRef.current;
    if (!container) return;

    const onMove = (moveEvent: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const pct = ((moveEvent.clientX - rect.left) / rect.width) * 100;
      setCompareSplit(Math.max(30, Math.min(70, pct)));
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const renderSinglePane = (
    paneRiwayah: RiwayahId,
    panePage: number,
    isCurrent: boolean,
    paneWidth: number,
    showCaption: boolean
  ) => {
    if (renderEngine === 'text') {
      return (
        <MushafTextPage
          riwayah={paneRiwayah}
          page={panePage}
          fontScale={fontScale * zoom}
          highlights={highlights}
          selectedAyahKey={isCurrent ? selectedAyahKey : null}
          onSelectAyah={onSelectAyah}
          showRiwayahCaption={showCaption}
          frameWidth={paneWidth}
        />
      );
    }

    return (
      <MushafPageImage
        riwayah={paneRiwayah}
        page={panePage}
        theme={theme}
        zoom={zoom}
        priority={isCurrent}
        showRiwayahCaption={showCaption}
      />
    );
  };

  const renderSlot = (slotPage: number, isCurrent: boolean) => {
    if (effectiveMode === 'spread') {
      const pair = getSpreadPair(slotPage);
      return (
        <div className="flex w-full h-full items-stretch justify-center overflow-hidden">
          <div className="relative flex-1 min-w-0 h-full border-r border-[var(--surface-border)]/70">
            {pair.left !== null ? (
              renderSinglePane(riwayah, pair.left, isCurrent, perPaneWidth, false)
            ) : (
              <div className="w-full h-full" style={{ backgroundColor: 'var(--page-paper)' }} />
            )}
          </div>
          <div
            className="w-2 shrink-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(to right, rgba(0,0,0,0.06), rgba(0,0,0,0.015) 50%, rgba(0,0,0,0.06))',
            }}
            aria-hidden="true"
          />
          <div className="relative flex-1 min-w-0 h-full border-l border-[var(--surface-border)]/70">
            {renderSinglePane(riwayah, pair.right, isCurrent, perPaneWidth, false)}
          </div>
        </div>
      );
    }

    if (effectiveMode === 'compare') {
      const leftW = Math.round((clampedFrameWidth * compareSplit) / 100);
      const rightW = clampedFrameWidth - leftW;
      return (
        <div className="flex w-full h-full items-stretch justify-center overflow-hidden relative">
          <div className="relative min-w-0 h-full" style={{ width: `${compareSplit}%` }}>
            {renderSinglePane(compareRiwayah, slotPage, isCurrent, leftW, true)}
          </div>
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize comparison panes"
            onPointerDown={isCurrent ? handleCompareSplitStart : undefined}
            className="w-2 shrink-0 cursor-col-resize flex items-center justify-center bg-[var(--surface-bg)] border-x border-[var(--surface-border)] hover:bg-[var(--accent-soft)] transition-colors z-10 touch-none"
          >
            <div className="w-0.5 h-8 rounded-full bg-[var(--ink-muted)]/50" />
          </div>
          <div className="relative flex-1 min-w-0 h-full">
            {renderSinglePane(riwayah, slotPage, isCurrent, rightW, true)}
          </div>
        </div>
      );
    }

    return renderSinglePane(riwayah, slotPage, isCurrent, clampedFrameWidth, false);
  };

  const trackStyle: React.CSSProperties = {
    height: '300%',
    transform: `translate3d(0, calc(-33.333333% + ${dragOffsetY}px), 0)`,
    transition: isAnimating
      ? `transform ${TRANSITION_MS}ms cubic-bezier(0.16, 1, 0.3, 1)`
      : 'none',
    willChange: isDragging || isAnimating ? 'transform' : 'auto',
  };

  return (
    <div
      ref={viewportRef}
      onWheel={handleWheel}
      className="relative flex-1 min-h-0 w-full flex items-center justify-center px-1.5 sm:px-6 lg:px-10 py-1.5 sm:py-3 overflow-hidden"
    >
      {/* Adjustable Mushaf Window Frame */}
      <div
        className="relative flex items-center justify-center max-h-full min-w-0"
        style={{ height: `${clampedHeightPct}%` }}
      >
        {/* Left drag-to-resize handle (desktop/tablet) */}
        <button
          type="button"
          onPointerDown={(e) => handleResizeStart('left', e)}
          aria-label="Drag to resize window width"
          title="Drag to resize window"
          className="hidden md:flex items-center justify-center w-4 h-20 -mr-1 rounded-l-md text-[var(--ink-muted)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)]/70 cursor-ew-resize transition-colors z-20 touch-none focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>

        {/* Live width indicator while resizing */}
        {isResizing && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 px-2.5 py-1 rounded bg-[var(--ink-primary)] text-[var(--surface-elevated)] text-xs font-medium tabular-nums shadow-md pointer-events-none">
            {clampedFrameWidth}px
          </div>
        )}

        <div
          ref={frameRef}
          style={{ width: `${clampedFrameWidth}px` }}
          className={`relative h-full max-h-full overflow-hidden rounded-md border border-[var(--surface-border)] shadow-[0_8px_28px_-12px_rgba(20,18,14,0.22)] ${
            isDragging ? 'cursor-grabbing' : ''
          } ${isResizing ? 'ring-1 ring-[var(--accent)]' : ''}`}
        >
          {/* Vertical Sliding Track */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            style={trackStyle}
            className="flex flex-col w-full"
          >
            {/* Slot 0: Previous page */}
            <div className="h-1/3 w-full shrink-0 overflow-hidden" aria-hidden="true">
              {canGoPrev ? (
                renderSlot(prevPageNum, false)
              ) : (
                <div className="w-full h-full" style={{ backgroundColor: 'var(--page-paper)' }} />
              )}
            </div>

            {/* Slot 1: Current page */}
            <div className="h-1/3 w-full shrink-0 overflow-hidden">
              {renderSlot(page, true)}
            </div>

            {/* Slot 2: Next page */}
            <div className="h-1/3 w-full shrink-0 overflow-hidden" aria-hidden="true">
              {canGoNext ? (
                renderSlot(nextPageNum, false)
              ) : (
                <div className="w-full h-full" style={{ backgroundColor: 'var(--page-paper)' }} />
              )}
            </div>
          </div>
        </div>

        {/* Right drag-to-resize handle (desktop/tablet) */}
        <button
          type="button"
          onPointerDown={(e) => handleResizeStart('right', e)}
          aria-label="Drag to resize window width"
          title="Drag to resize window"
          className="hidden md:flex items-center justify-center w-4 h-20 -ml-1 rounded-r-md text-[var(--ink-muted)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)]/70 cursor-ew-resize transition-colors z-20 touch-none focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Vertical Up / Down Slide Navigation Rail (tablet/desktop) */}
      <div className="hidden sm:flex flex-col items-center gap-2 ml-3 shrink-0 z-20">
        <button
          type="button"
          onClick={() => commitSlide('prev')}
          disabled={!canGoPrev || isAnimating}
          aria-label="Previous page (slide down)"
          title="Previous page (↑)"
          className="flex items-center justify-center w-10 h-14 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)]/90 text-[var(--ink-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-25 disabled:pointer-events-none transition-colors shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => commitSlide('next')}
          disabled={!canGoNext || isAnimating}
          aria-label="Next page (slide up)"
          title="Next page (↓)"
          className="flex items-center justify-center w-10 h-14 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)]/90 text-[var(--ink-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-25 disabled:pointer-events-none transition-colors shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
