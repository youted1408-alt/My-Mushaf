import { useState, useEffect } from 'react';
import { Check, Copy, Eraser, StickyNote, X } from 'lucide-react';
import { getSurahById, toArabicDigits } from '../constants/riwayat';
import type { AyahHighlight, AyahSelection, HighlightColor } from '../types/mushaf';

interface AyahHighlightToolbarProps {
  selection: AyahSelection;
  existing?: AyahHighlight;
  onHighlight: (color: HighlightColor) => void;
  onClear: () => void;
  onSaveNote: (note: string) => void;
  onClose: () => void;
}

const COLORS: { id: HighlightColor; label: string; swatch: string }[] = [
  { id: 'gold', label: 'Gold', swatch: '#d8a52c' },
  { id: 'emerald', label: 'Emerald', swatch: '#2e9b6f' },
  { id: 'sky', label: 'Sky', swatch: '#2b82c4' },
  { id: 'rose', label: 'Rose', swatch: '#c95c72' },
];

export function AyahHighlightToolbar({
  selection,
  existing,
  onHighlight,
  onClear,
  onSaveNote,
  onClose,
}: AyahHighlightToolbarProps) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState(existing?.note ?? '');
  const [copied, setCopied] = useState(false);

  const surah = getSurahById(selection.surah);

  useEffect(() => {
    setNoteDraft(existing?.note ?? '');
    setNoteOpen(false);
    setCopied(false);
  }, [selection.surah, selection.aya, existing?.note]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        `${selection.text} — (${surah.nameSimple} ${selection.surah}:${selection.aya})`
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveNote(noteDraft.trim());
    setNoteOpen(false);
  };

  return (
    <div
      role="toolbar"
      aria-label="Ayah highlight options"
      className="fixed bottom-[66px] sm:bottom-[62px] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-20px)] max-w-[460px] rounded-xl border border-[var(--surface-border)] bg-[var(--surface-elevated)] shadow-[0_14px_38px_-10px_rgba(0,0,0,0.28)] px-3 py-2.5 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2">
        {/* Reference */}
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-arabic text-sm text-[var(--ink-primary)] shrink-0" dir="rtl">
            {surah.nameArabic} ({toArabicDigits(selection.aya)})
          </span>
          <span className="text-[11px] text-[var(--ink-muted)] truncate tabular-nums">
            {selection.surah}:{selection.aya}
          </span>
        </div>

        {/* Highlight color swatches */}
        <div className="flex items-center gap-1.5 shrink-0">
          {COLORS.map((c) => {
            const active = existing?.color === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onHighlight(c.id)}
                title={`Highlight ${c.label}`}
                aria-label={`Highlight ${c.label}`}
                className={`w-6 h-6 rounded-full transition-transform cursor-pointer flex items-center justify-center ${
                  active ? 'scale-110 ring-2 ring-offset-2 ring-[var(--ink-primary)]' : 'hover:scale-110'
                }`}
                style={{
                  backgroundColor: c.swatch,
                  ['--tw-ring-offset-color' as string]: 'var(--surface-elevated)',
                }}
              >
                {active && <Check className="w-3.5 h-3.5 text-white stroke-[2.5]" />}
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-0.5 shrink-0 pl-1 border-l border-[var(--surface-border)]">
          <button
            type="button"
            onClick={() => setNoteOpen((v) => !v)}
            title="Add or edit note"
            aria-label="Add or edit note"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              noteOpen || existing?.note
                ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-bg)]'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title="Copy ayah"
            aria-label="Copy ayah"
            className="p-1.5 rounded-md text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-bg)] transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>

          {existing && (
            <button
              type="button"
              onClick={onClear}
              title="Remove highlight"
              aria-label="Remove highlight"
              className="p-1.5 rounded-md text-[var(--ink-secondary)] hover:text-red-600 hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            title="Close"
            aria-label="Close highlight bar"
            className="p-1.5 rounded-md text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-bg)] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {noteOpen && (
        <form onSubmit={handleNoteSubmit} className="flex items-center gap-2 pt-1 border-t border-[var(--surface-border)]">
          <input
            type="text"
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            autoFocus
            placeholder="Write a reflection or study note…"
            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-md border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            className="px-3 py-1.5 text-xs font-medium rounded-md bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer shrink-0"
          >
            Save
          </button>
        </form>
      )}
    </div>
  );
}
