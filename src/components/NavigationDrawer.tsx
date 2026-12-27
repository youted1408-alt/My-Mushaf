import { useState, useMemo, useEffect, useRef } from 'react';
import { X, Search, Bookmark, Highlighter, Trash2 } from 'lucide-react';
import {
  HIZBS,
  JUZS,
  RIWAYAH_MAP,
  SURAHS,
  getSurahById,
  toArabicDigits,
} from '../constants/riwayat';
import type { AyahHighlight, BookmarkItem, HighlightColor, RiwayahId } from '../types/mushaf';

type DrawerTab = 'surah' | 'juz' | 'hizb' | 'highlights' | 'bookmarks';

interface NavigationDrawerProps {
  open: boolean;
  onClose: () => void;
  currentPage: number;
  bookmarks: BookmarkItem[];
  highlights: Record<string, AyahHighlight>;
  onSelectPage: (page: number, switchRiwayah?: RiwayahId) => void;
  onRemoveBookmark: (id: string) => void;
  onRemoveHighlight: (key: string) => void;
}

const COLOR_SWATCH: Record<HighlightColor, string> = {
  gold: '#d8a52c',
  emerald: '#2e9b6f',
  sky: '#2b82c4',
  rose: '#c95c72',
};

export function NavigationDrawer({
  open,
  onClose,
  currentPage,
  bookmarks,
  highlights,
  onSelectPage,
  onRemoveBookmark,
  onRemoveHighlight,
}: NavigationDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('surah');
  const [query, setQuery] = useState('');
  const [colorFilter, setColorFilter] = useState<'all' | HighlightColor>('all');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      const t = window.setTimeout(() => {
        if (tab === 'surah') searchInputRef.current?.focus();
      }, 160);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [open, tab]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) =>
        s.nameSimple.toLowerCase().includes(q) ||
        s.nameTranslated.toLowerCase().includes(q) ||
        s.nameArabic.includes(q) ||
        String(s.id) === q ||
        String(s.startPage) === q
    );
  }, [query]);

  const highlightList = useMemo(() => {
    const all = Object.values(highlights).sort((a, b) => b.updatedAt - a.updatedAt);
    if (colorFilter === 'all') return all;
    return all.filter((h) => h.color === colorFilter);
  }, [highlights, colorFilter]);

  const totalHighlights = Object.keys(highlights).length;

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Mushaf Index"
    >
      {/* Backdrop */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close index"
        className="absolute inset-0 bg-black/35 backdrop-blur-[1px] cursor-default"
      />

      {/* Slide-over Drawer */}
      <aside className="relative flex flex-col w-full max-w-md h-full bg-[var(--surface-elevated)] border-l border-[var(--surface-border)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 h-14 border-b border-[var(--surface-border)] shrink-0">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-[var(--ink-primary)]">Mushaf Index</h2>
            <span className="text-xs text-[var(--ink-muted)] tabular-nums">
              Page {currentPage} / 604
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close index"
            className="p-2 rounded-md text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-bg)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="px-3 pt-3 pb-2 border-b border-[var(--surface-border)] shrink-0">
          <div className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-[var(--surface-bg)]">
            {(
              [
                ['surah', 'Surah'],
                ['juz', 'Juz'],
                ['hizb', 'Hizb'],
                ['highlights', totalHighlights > 0 ? `HL (${totalHighlights})` : 'HL'],
                ['bookmarks', 'Saved'],
              ] as [DrawerTab, string][]
            ).map(([key, label]) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                    active
                      ? 'bg-[var(--surface-elevated)] text-[var(--ink-primary)] shadow-sm'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {tab === 'surah' && (
            <div className="relative mt-3">
              <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search surah name, Arabic, or number…"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          )}

          {tab === 'highlights' && totalHighlights > 0 && (
            <div className="flex items-center gap-1.5 mt-3 overflow-x-auto no-scrollbar">
              {(['all', 'gold', 'emerald', 'sky', 'rose'] as const).map((c) => {
                const active = colorFilter === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColorFilter(c)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium capitalize rounded-md border transition-colors shrink-0 cursor-pointer ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--surface-border)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {c !== 'all' && (
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: COLOR_SWATCH[c] }}
                      />
                    )}
                    {c}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto drawer-scroll">
          {tab === 'surah' && (
            <ul className="divide-y divide-[var(--surface-border)]">
              {filteredSurahs.length === 0 ? (
                <li className="px-5 py-10 text-center text-sm text-[var(--ink-muted)]">
                  No surah matches “{query}”.
                </li>
              ) : (
                filteredSurahs.map((s) => {
                  const isCurrent = currentPage >= s.startPage && currentPage <= s.endPage;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPage(s.startPage);
                          onClose();
                        }}
                        className={`w-full flex items-center justify-between gap-3 px-5 py-3 text-left transition-colors cursor-pointer ${
                          isCurrent ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-bg)]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 text-xs font-medium text-[var(--ink-muted)] tabular-nums shrink-0">
                            {s.id}.
                          </span>
                          <div className="min-w-0">
                            <div
                              className={`text-sm font-medium truncate ${
                                isCurrent ? 'text-[var(--accent)]' : 'text-[var(--ink-primary)]'
                              }`}
                            >
                              {s.nameSimple}
                            </div>
                            <div className="text-xs text-[var(--ink-muted)] truncate">
                              {s.nameTranslated} · {s.revelationPlace === 'makkah' ? 'Makki' : 'Madani'} ·{' '}
                              <span className="tabular-nums">{s.versesCount} ayat</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-arabic text-lg text-[var(--ink-primary)] leading-none" dir="rtl">
                            {s.nameArabic}
                          </span>
                          <span className="text-xs text-[var(--ink-muted)] tabular-nums w-9 text-right">
                            p.{s.startPage}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          )}

          {tab === 'juz' && (
            <ul className="divide-y divide-[var(--surface-border)]">
              {JUZS.map((j, idx) => {
                const nextJuzPage = JUZS[idx + 1]?.page ?? 605;
                const isCurrent = currentPage >= j.page && currentPage < nextJuzPage;
                const surah = getSurahById(j.surahId);
                return (
                  <li key={j.juz}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPage(j.page);
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-5 py-3 text-left transition-colors cursor-pointer ${
                        isCurrent ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-bg)]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`text-sm font-semibold tabular-nums w-16 shrink-0 ${
                            isCurrent ? 'text-[var(--accent)]' : 'text-[var(--ink-primary)]'
                          }`}
                        >
                          Juz {j.juz}
                        </span>
                        <span className="text-xs text-[var(--ink-secondary)] truncate">
                          {surah.nameSimple} · Ayah {j.ayah}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-arabic text-base text-[var(--ink-primary)]" dir="rtl">
                          الجزء {toArabicDigits(j.juz)}
                        </span>
                        <span className="text-xs text-[var(--ink-muted)] tabular-nums w-9 text-right">
                          p.{j.page}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {tab === 'hizb' && (
            <ul className="divide-y divide-[var(--surface-border)]">
              {HIZBS.map((h, idx) => {
                const nextPage = HIZBS[idx + 1]?.page ?? 605;
                const isCurrent = currentPage >= h.page && currentPage < nextPage;
                const surah = getSurahById(h.surahId);
                return (
                  <li key={h.hizb}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPage(h.page);
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-5 py-2.5 text-left transition-colors cursor-pointer ${
                        isCurrent ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-bg)]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`text-sm font-medium tabular-nums w-16 shrink-0 ${
                            isCurrent ? 'text-[var(--accent)]' : 'text-[var(--ink-primary)]'
                          }`}
                        >
                          Hizb {h.hizb}
                        </span>
                        <span className="text-xs text-[var(--ink-secondary)] truncate">
                          Juz {h.juz} · {surah.nameSimple} ({h.ayah})
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-arabic text-base text-[var(--ink-primary)]" dir="rtl">
                          حزب {toArabicDigits(h.hizb)}
                        </span>
                        <span className="text-xs text-[var(--ink-muted)] tabular-nums w-9 text-right">
                          p.{h.page}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {tab === 'highlights' && (
            <div>
              {highlightList.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
                  <Highlighter className="w-6 h-6 text-[var(--ink-muted)]" />
                  <p className="text-sm font-medium text-[var(--ink-primary)]">No highlighted ayat</p>
                  <p className="text-xs text-[var(--ink-muted)] max-w-[240px]">
                    Tap or click any ayah on the page to highlight it in gold, emerald, sky, or rose and optionally add a note.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--surface-border)]">
                  {highlightList.map((hl) => {
                    const surah = getSurahById(hl.surah);
                    return (
                      <li
                        key={hl.key}
                        className="flex items-start justify-between gap-2 px-5 py-3 hover:bg-[var(--surface-bg)] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectPage(hl.page);
                            onClose();
                          }}
                          className="flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: COLOR_SWATCH[hl.color] }}
                            />
                            <span className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                              {surah.nameSimple} {hl.surah}:{hl.aya}
                            </span>
                            <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                              · p.{hl.page}
                            </span>
                          </div>
                          <p
                            dir="rtl"
                            className="font-arabic text-base text-[var(--ink-primary)] line-clamp-2 leading-relaxed"
                          >
                            {hl.textSnippet}
                          </p>
                          {hl.note && (
                            <p className="mt-1 text-xs text-[var(--ink-secondary)] line-clamp-2">
                              {hl.note}
                            </p>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveHighlight(hl.key)}
                          aria-label={`Remove highlight for ${surah.nameSimple} ${hl.surah}:${hl.aya}`}
                          className="p-2 rounded-md text-[var(--ink-muted)] hover:text-red-600 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {tab === 'bookmarks' && (
            <div>
              {bookmarks.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
                  <Bookmark className="w-6 h-6 text-[var(--ink-muted)]" />
                  <p className="text-sm font-medium text-[var(--ink-primary)]">No saved pages yet</p>
                  <p className="text-xs text-[var(--ink-muted)] max-w-[220px]">
                    Click the bookmark icon in the toolbar or press B to save your current page.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--surface-border)]">
                  {bookmarks.map((bm) => (
                    <li
                      key={bm.id}
                      className="flex items-center justify-between gap-2 px-5 py-3 hover:bg-[var(--surface-bg)] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPage(bm.page, bm.riwayah);
                          onClose();
                        }}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-[var(--ink-primary)] truncate">
                            {bm.surahNameSimple}
                          </span>
                          <span className="font-arabic text-base text-[var(--ink-secondary)]" dir="rtl">
                            {bm.surahNameArabic}
                          </span>
                        </div>
                        <div className="text-xs text-[var(--ink-muted)] tabular-nums">
                          Page {bm.page} · Juz {bm.juz} · {RIWAYAH_MAP[bm.riwayah].shortLabel}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveBookmark(bm.id)}
                        aria-label={`Remove bookmark for page ${bm.page}`}
                        className="p-2 rounded-md text-[var(--ink-muted)] hover:text-red-600 hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
