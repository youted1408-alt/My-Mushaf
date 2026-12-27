import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Bookmark,
  SlidersHorizontal,
  List,
  Minimize2,
} from 'lucide-react';
import {
  RIWAYAT,
  RIWAYAH_MAP,
  TOTAL_PAGES,
  clampPage,
  getJuzForPage,
  getSurahForPage,
} from './constants/riwayat';
import { usePersistentState } from './hooks/usePersistentState';
import { usePagePreloader } from './hooks/usePagePreloader';
import { SlidingMushafDeck } from './components/SlidingMushafDeck';
import { NavigationDrawer } from './components/NavigationDrawer';
import { ViewSettingsPopover } from './components/ViewSettingsPopover';
import { BottomSliderBar } from './components/BottomSliderBar';
import { AyahHighlightToolbar } from './components/AyahHighlightToolbar';
import type {
  AyahHighlight,
  AyahSelection,
  BookmarkItem,
  HighlightColor,
  ReadingTheme,
  RenderEngine,
  RiwayahId,
  ViewMode,
} from './types/mushaf';

const isRiwayah = (v: unknown): v is RiwayahId =>
  v === 'hafs' || v === 'azraq' || v === 'asbahani' || v === 'qaloun';

const isViewMode = (v: unknown): v is ViewMode =>
  v === 'single' || v === 'spread' || v === 'compare';

const isRenderEngine = (v: unknown): v is RenderEngine =>
  v === 'text' || v === 'image';

const isTheme = (v: unknown): v is ReadingTheme =>
  v === 'paper' || v === 'sepia' || v === 'night';

const isPageNum = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 1 && v <= TOTAL_PAGES;

const isWidthNum = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 260 && v <= 1800;

const isHeightPct = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 55 && v <= 100;

const isFontScale = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0.7 && v <= 2.0;

const isZoom = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0.5 && v <= 2.5;

const isBookmarks = (v: unknown): v is BookmarkItem[] => Array.isArray(v);

const isHighlights = (v: unknown): v is Record<string, AyahHighlight> =>
  Boolean(v) && typeof v === 'object' && !Array.isArray(v);

function computeIdealSingleWidth(): number {
  if (typeof window === 'undefined') return 560;
  if (window.innerWidth < 640) return Math.max(280, window.innerWidth - 16);
  const availH = Math.max(400, window.innerHeight - 132);
  const byHeight = Math.round(availH * 0.72);
  return Math.max(380, Math.min(780, Math.min(window.innerWidth - 100, byHeight)));
}

function computeIdealDualWidth(): number {
  if (typeof window === 'undefined') return 1020;
  const availH = Math.max(400, window.innerHeight - 132);
  const byHeight = Math.round(availH * 1.42);
  const maxByViewport = Math.max(640, window.innerWidth - 140);
  return Math.max(680, Math.min(maxByViewport, Math.min(1420, byHeight)));
}

export default function App() {
  const [page, setPage] = usePersistentState<number>('mushaf.page', 1, isPageNum);
  const [riwayah, setRiwayah] = usePersistentState<RiwayahId>('mushaf.riwayah', 'hafs', isRiwayah);
  const [compareRiwayah, setCompareRiwayah] = usePersistentState<RiwayahId>(
    'mushaf.compareRiwayah',
    'azraq',
    isRiwayah
  );
  const [renderEngine, setRenderEngine] = usePersistentState<RenderEngine>(
    'mushaf.renderEngine',
    'text',
    isRenderEngine
  );
  const [viewMode, setViewMode] = usePersistentState<ViewMode>('mushaf.viewMode', 'single', isViewMode);
  const [theme, setTheme] = usePersistentState<ReadingTheme>('mushaf.theme', 'paper', isTheme);
  const [zoom, setZoom] = usePersistentState<number>('mushaf.zoom', 1.0, isZoom);
  const [fontScale, setFontScale] = usePersistentState<number>('mushaf.fontScale', 1.0, isFontScale);
  const [windowHeightPct, setWindowHeightPct] = usePersistentState<number>(
    'mushaf.heightPct',
    100,
    isHeightPct
  );
  const [singleWidth, setSingleWidth] = usePersistentState<number>(
    'mushaf.singleWidth',
    computeIdealSingleWidth(),
    isWidthNum
  );
  const [dualWidth, setDualWidth] = usePersistentState<number>(
    'mushaf.dualWidth',
    computeIdealDualWidth(),
    isWidthNum
  );
  const [bookmarks, setBookmarks] = usePersistentState<BookmarkItem[]>(
    'mushaf.bookmarks',
    [],
    isBookmarks
  );
  const [highlights, setHighlights] = usePersistentState<Record<string, AyahHighlight>>(
    'mushaf.highlights',
    {},
    isHighlights
  );

  const [selectedAyah, setSelectedAyah] = useState<AyahSelection | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chromeHidden, setChromeHidden] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [slideCommand, setSlideCommand] = useState<{ target: number; seq: number } | null>(null);
  const commandSeq = useRef(0);

  const handleZoomChange = useCallback(
    (next: number) => {
      setZoom(Math.max(0.5, Math.min(2.5, +next.toFixed(2))));
    },
    [setZoom]
  );

  // Sync theme classes to <html> root element for Tailwind v4 dark variant and CSS tokens
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'theme-sepia');
    if (theme === 'night') {
      root.classList.add('dark');
    } else if (theme === 'sepia') {
      root.classList.add('theme-sepia');
    }
  }, [theme]);

  // Listen for native fullscreen state changes
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Only preload scanned images when Scanned Plate mode is active
  usePagePreloader(
    riwayah,
    page,
    renderEngine === 'image' ? 2 : 0,
    viewMode === 'compare' ? compareRiwayah : null
  );

  // Clear selection when leaving text mode or changing page
  useEffect(() => {
    if (renderEngine !== 'text') setSelectedAyah(null);
  }, [renderEngine]);

  useEffect(() => {
    setSelectedAyah(null);
  }, [page]);

  const isDualMode = viewMode === 'spread' || viewMode === 'compare';
  const activeWidth = isDualMode ? dualWidth : singleWidth;
  const minWidth = isDualMode ? 560 : 280;
  const maxWidth = isDualMode ? 1680 : 1200;

  const setActiveWidth = useCallback(
    (width: number) => {
      const clamped = Math.max(minWidth, Math.min(maxWidth, Math.round(width)));
      if (isDualMode) {
        setDualWidth(clamped);
      } else {
        setSingleWidth(clamped);
      }
    },
    [isDualMode, maxWidth, minWidth, setDualWidth, setSingleWidth]
  );

  const handlePresetWidth = useCallback(
    (preset: 'compact' | 'standard' | 'wide' | 'full') => {
      const vw = window.innerWidth;
      if (isDualMode) {
        const avail = Math.max(600, vw - (vw < 1024 ? 64 : 120));
        const map = {
          compact: Math.min(avail, 760),
          standard: computeIdealDualWidth(),
          wide: Math.min(avail, 1280),
          full: Math.min(maxWidth, avail),
        };
        setDualWidth(Math.max(minWidth, Math.min(maxWidth, map[preset])));
        setWindowHeightPct(preset === 'compact' ? 88 : 100);
      } else {
        const avail = Math.max(280, vw - (vw < 640 ? 16 : vw < 1024 ? 76 : 120));
        const map = {
          compact: Math.min(avail, vw < 640 ? Math.round(vw * 0.88) : 420),
          standard: computeIdealSingleWidth(),
          wide: Math.min(avail, 820),
          full: Math.min(maxWidth, avail),
        };
        setSingleWidth(Math.max(minWidth, Math.min(maxWidth, map[preset])));
        setWindowHeightPct(preset === 'compact' ? 90 : 100);
      }
    },
    [isDualMode, maxWidth, minWidth, setDualWidth, setSingleWidth, setWindowHeightPct]
  );

  const triggerStepSlide = useCallback(
    (delta: number) => {
      const step = viewMode === 'spread' ? 2 : 1;
      const target = clampPage(page + delta * step);
      if (target === page) return;
      commandSeq.current += 1;
      setSlideCommand({ target, seq: commandSeq.current });
    },
    [page, viewMode]
  );

  const handleDirectJump = useCallback(
    (targetPage: number, switchRiwayah?: RiwayahId) => {
      if (switchRiwayah && switchRiwayah !== riwayah) {
        setRiwayah(switchRiwayah);
      }
      setPage(clampPage(targetPage));
    },
    [riwayah, setPage, setRiwayah]
  );

  // Ayah Highlight Handlers
  const selectedKey = selectedAyah ? `${selectedAyah.surah}:${selectedAyah.aya}` : null;

  const handleHighlightColor = useCallback(
    (color: HighlightColor) => {
      if (!selectedAyah) return;
      const key = `${selectedAyah.surah}:${selectedAyah.aya}`;
      setHighlights((prev) => ({
        ...prev,
        [key]: {
          key,
          surah: selectedAyah.surah,
          aya: selectedAyah.aya,
          page: selectedAyah.page,
          riwayah: selectedAyah.riwayah,
          color,
          textSnippet: selectedAyah.text.slice(0, 220),
          note: prev[key]?.note,
          updatedAt: Date.now(),
        },
      }));
    },
    [selectedAyah, setHighlights]
  );

  const handleSaveHighlightNote = useCallback(
    (note: string) => {
      if (!selectedAyah) return;
      const key = `${selectedAyah.surah}:${selectedAyah.aya}`;
      setHighlights((prev) => {
        const existing = prev[key];
        return {
          ...prev,
          [key]: {
            key,
            surah: selectedAyah.surah,
            aya: selectedAyah.aya,
            page: selectedAyah.page,
            riwayah: selectedAyah.riwayah,
            color: existing?.color ?? 'gold',
            textSnippet: selectedAyah.text.slice(0, 220),
            note: note || undefined,
            updatedAt: Date.now(),
          },
        };
      });
    },
    [selectedAyah, setHighlights]
  );

  const handleRemoveHighlight = useCallback(
    (key: string) => {
      setHighlights((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    },
    [setHighlights]
  );

  const isCurrentBookmarked = bookmarks.some(
    (b) => b.page === page && b.riwayah === riwayah
  );

  const toggleBookmark = useCallback(() => {
    setBookmarks((prev) => {
      const existing = prev.find((b) => b.page === page && b.riwayah === riwayah);
      if (existing) {
        return prev.filter((b) => b.id !== existing.id);
      }
      const surah = getSurahForPage(page);
      const juz = getJuzForPage(page);
      const item: BookmarkItem = {
        id: `${riwayah}-${page}-${Date.now()}`,
        page,
        riwayah,
        surahNameSimple: surah.nameSimple,
        surahNameArabic: surah.nameArabic,
        juz: juz.juz,
        createdAt: Date.now(),
      };
      return [item, ...prev];
    });
  }, [page, riwayah, setBookmarks]);

  const removeBookmark = useCallback(
    (id: string) => {
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
    },
    [setBookmarks]
  );

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        setChromeHidden(true);
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
        setChromeHidden(false);
      } else {
        setChromeHidden((prev) => !prev);
      }
    } catch {
      setChromeHidden((prev) => !prev);
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isTyping || indexOpen) return;

      if (e.key === 'Escape' && selectedAyah) {
        setSelectedAyah(null);
      } else if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerStepSlide(1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'ArrowRight') {
        e.preventDefault();
        triggerStepSlide(-1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setPage(1);
      } else if (e.key === 'End') {
        e.preventDefault();
        setPage(TOTAL_PAGES);
      } else if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        toggleBookmark();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'g' || e.key === 'G' || e.key === '/') {
        e.preventDefault();
        setIndexOpen(true);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomChange(zoom + 0.1);
      } else if (e.key === '-') {
        e.preventDefault();
        handleZoomChange(zoom - 0.1);
      } else if (e.key === '0') {
        e.preventDefault();
        handleZoomChange(1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleZoomChange,
    indexOpen,
    selectedAyah,
    setPage,
    toggleBookmark,
    toggleFullscreen,
    triggerStepSlide,
    zoom,
  ]);

  const activeRiwayahMeta = RIWAYAH_MAP[riwayah];

  return (
    <div className="relative flex flex-col w-full h-full overflow-hidden bg-[var(--desk-bg)] text-[var(--ink-primary)] transition-colors duration-200">
      {/* Top Bar */}
      {!chromeHidden && (
        <header className="relative z-30 shrink-0 border-b border-[var(--surface-border)] bg-[var(--surface-bg)]">
          <div className="flex items-center justify-between gap-3 sm:gap-6 h-14 px-3 sm:px-5 max-w-[1600px] mx-auto">
            {/* Brand zone: 48x48 icon.png + single-line wordmark */}
            <div className="flex items-center gap-2.5 shrink-0">
              <img
                src={`${import.meta.env.BASE_URL}icon.png`}
                alt="Mushaf al-Madinah"
                width={30}
                height={30}
                className="w-[30px] h-[30px] object-contain shrink-0"
              />
              <h1 className="text-[15px] sm:text-base font-semibold tracking-tight text-[var(--ink-primary)] whitespace-nowrap shrink-0">
                Mushaf al-Madinah
              </h1>
            </div>

            {/* Desktop Riwayah Selector */}
            <nav
              aria-label="Select Riwayah"
              className="hidden md:flex items-center gap-1 p-1 rounded-lg bg-[var(--desk-bg)] border border-[var(--surface-border)]/70"
            >
              {RIWAYAT.map((item) => {
                const active = riwayah === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRiwayah(item.id)}
                    title={`${item.arabicDetail} — ${item.maddNote}`}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                      active
                        ? 'bg-[var(--surface-elevated)] text-[var(--accent)] shadow-sm'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {item.shortLabel}
                  </button>
                );
              })}
            </nav>

            {/* Right controls */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleBookmark}
                aria-label={isCurrentBookmarked ? 'Remove bookmark' : 'Bookmark this page'}
                title={isCurrentBookmarked ? 'Remove bookmark (B)' : 'Bookmark page (B)'}
                className={`flex items-center justify-center w-9 h-9 rounded-md border transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                  isCurrentBookmarked
                    ? 'border-[var(--gold)]/60 bg-[var(--gold)]/12 text-[var(--gold)]'
                    : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]'
                }`}
              >
                <Bookmark
                  className="w-4 h-4"
                  fill={isCurrentBookmarked ? 'currentColor' : 'none'}
                />
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                aria-expanded={settingsOpen}
                aria-label="Window and display settings"
                title="View & window size settings"
                className={`flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                  settingsOpen
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--surface-border)] bg-[var(--surface-elevated)] text-[var(--ink-primary)] hover:border-[var(--accent)]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">View</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setIndexOpen(true);
                }}
                className="flex items-center gap-1.5 h-9 px-3 sm:px-3.5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <List className="w-3.5 h-3.5" />
                <span>Index</span>
              </button>
            </div>
          </div>

          {/* Compact Mobile Riwayah Switcher */}
          <div className="flex md:hidden items-center gap-1 px-2.5 pb-2 overflow-x-auto no-scrollbar">
            {RIWAYAT.map((item) => {
              const active = riwayah === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRiwayah(item.id)}
                  className={`flex-1 px-2 py-1 text-[11px] font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--surface-elevated)] text-[var(--accent)] shadow-sm border border-[var(--surface-border)]'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  {item.id === 'azraq'
                    ? 'Azraq'
                    : item.id === 'asbahani'
                      ? 'Asbahani'
                      : item.shortLabel}
                </button>
              );
            })}
          </div>

          {/* View Settings Popover */}
          <ViewSettingsPopover
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            renderEngine={renderEngine}
            onRenderEngineChange={setRenderEngine}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            primaryRiwayah={riwayah}
            compareRiwayah={compareRiwayah}
            onCompareRiwayahChange={setCompareRiwayah}
            zoom={zoom}
            onZoomChange={handleZoomChange}
            fontScale={fontScale}
            onFontScaleChange={setFontScale}
            windowWidth={activeWidth}
            minWidth={minWidth}
            maxWidth={maxWidth}
            onWindowWidthChange={setActiveWidth}
            windowHeightPct={windowHeightPct}
            onWindowHeightPctChange={setWindowHeightPct}
            onPresetWidth={handlePresetWidth}
            theme={theme}
            onThemeChange={setTheme}
            onToggleFullscreen={toggleFullscreen}
            isFullscreen={isFullscreen || chromeHidden}
          />
        </header>
      )}

      {/* Subtle restore button in distraction-free mode */}
      {chromeHidden && (
        <button
          type="button"
          onClick={() => {
            if (document.fullscreenElement && document.exitFullscreen) {
              void document.exitFullscreen();
            }
            setChromeHidden(false);
          }}
          className="fixed top-3 right-3 z-40 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--surface-border)] bg-[var(--surface-elevated)]/90 text-xs font-medium text-[var(--ink-primary)] shadow-sm hover:border-[var(--accent)] transition-colors cursor-pointer"
        >
          <Minimize2 className="w-3.5 h-3.5" />
          Show controls
        </button>
      )}

      {/* Subtle single-line riwayah & interaction cue */}
      {!chromeHidden && (
        <div className="shrink-0 flex items-center justify-center gap-2 px-4 pt-1.5 pb-0.5 text-[11px] sm:text-xs text-[var(--ink-muted)] select-none">
          <span className="font-arabic text-sm text-[var(--ink-primary)] leading-none" dir="rtl">
            {activeRiwayahMeta.arabicDetail}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">
            {renderEngine === 'text' ? 'Tap any ayah to highlight' : activeRiwayahMeta.maddNote}
          </span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">Slide up for next page</span>
        </div>
      )}

      {/* Centerpiece: Vertical Sliding Mushaf Deck */}
      <main className="flex-1 min-h-0 flex flex-col w-full overflow-hidden">
        <SlidingMushafDeck
          page={page}
          riwayah={riwayah}
          compareRiwayah={compareRiwayah}
          viewMode={viewMode}
          renderEngine={renderEngine}
          theme={theme}
          zoom={zoom}
          onZoomChange={handleZoomChange}
          fontScale={fontScale}
          windowWidth={activeWidth}
          windowHeightPct={windowHeightPct}
          onWindowWidthChange={setActiveWidth}
          minWidth={minWidth}
          maxWidth={maxWidth}
          highlights={highlights}
          selectedAyahKey={selectedKey}
          onSelectAyah={setSelectedAyah}
          onPageChange={setPage}
          onToggleChrome={() => {
            if (selectedAyah) {
              setSelectedAyah(null);
            } else if (chromeHidden) {
              setChromeHidden(false);
            }
          }}
          slideCommand={slideCommand}
        />
      </main>

      {/* Floating Ayah Highlight Toolbar */}
      {selectedAyah && renderEngine === 'text' && (
        <AyahHighlightToolbar
          selection={selectedAyah}
          existing={selectedKey ? highlights[selectedKey] : undefined}
          onHighlight={handleHighlightColor}
          onClear={() => {
            if (selectedKey) handleRemoveHighlight(selectedKey);
          }}
          onSaveNote={handleSaveHighlightNote}
          onClose={() => setSelectedAyah(null)}
        />
      )}

      {/* Bottom Sliding Navigation Bar */}
      {!chromeHidden && (
        <BottomSliderBar
          page={page}
          riwayah={riwayah}
          onJumpToPage={(p) => handleDirectJump(p)}
          onStepPage={triggerStepSlide}
          zoom={zoom}
          onZoomChange={handleZoomChange}
        />
      )}

      {/* Surah / Juz / Hizb / Highlights / Bookmarks Index Drawer */}
      <NavigationDrawer
        open={indexOpen}
        onClose={() => setIndexOpen(false)}
        currentPage={page}
        bookmarks={bookmarks}
        highlights={highlights}
        onSelectPage={handleDirectJump}
        onRemoveBookmark={removeBookmark}
        onRemoveHighlight={handleRemoveHighlight}
      />
    </div>
  );
}
