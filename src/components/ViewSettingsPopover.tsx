import { useEffect, useRef } from 'react';
import {
  BookOpen,
  Columns2,
  FileText,
  Highlighter,
  Image as ImageIcon,
  Maximize2,
  Minus,
  Moon,
  Plus,
  ScrollText,
  Sun,
} from 'lucide-react';
import { RIWAYAT } from '../constants/riwayat';
import type { ReadingTheme, RenderEngine, RiwayahId, ViewMode } from '../types/mushaf';

interface ViewSettingsPopoverProps {
  open: boolean;
  onClose: () => void;
  renderEngine: RenderEngine;
  onRenderEngineChange: (engine: RenderEngine) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  primaryRiwayah: RiwayahId;
  compareRiwayah: RiwayahId;
  onCompareRiwayahChange: (id: RiwayahId) => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  fontScale: number;
  onFontScaleChange: (scale: number) => void;
  windowWidth: number;
  minWidth: number;
  maxWidth: number;
  onWindowWidthChange: (width: number) => void;
  windowHeightPct: number;
  onWindowHeightPctChange: (pct: number) => void;
  onPresetWidth: (preset: 'compact' | 'standard' | 'wide' | 'full') => void;
  theme: ReadingTheme;
  onThemeChange: (theme: ReadingTheme) => void;
  onToggleFullscreen: () => void;
  isFullscreen: boolean;
}

export function ViewSettingsPopover({
  open,
  onClose,
  renderEngine,
  onRenderEngineChange,
  viewMode,
  onViewModeChange,
  primaryRiwayah,
  compareRiwayah,
  onCompareRiwayahChange,
  zoom,
  onZoomChange,
  fontScale,
  onFontScaleChange,
  windowWidth,
  minWidth,
  maxWidth,
  onWindowWidthChange,
  windowHeightPct,
  onWindowHeightPctChange,
  onPresetWidth,
  theme,
  onThemeChange,
  onToggleFullscreen,
  isFullscreen,
}: ViewSettingsPopoverProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Reading display settings"
      className="absolute right-3 sm:right-5 top-[58px] z-40 w-[calc(100%-24px)] max-w-[330px] max-h-[calc(100dvh-110px)] overflow-y-auto drawer-scroll rounded-xl border border-[var(--surface-border)] bg-[var(--surface-elevated)] shadow-[0_14px_38px_-12px_rgba(0,0,0,0.25)] p-4 flex flex-col gap-3.5"
    >
      {/* Reading Mode: Highlightable Text vs Classic Scan */}
      <div className="flex flex-col gap-1.5">
        <div className="text-xs font-medium text-[var(--ink-secondary)]">Reading Format</div>
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--surface-bg)]">
          <button
            type="button"
            onClick={() => onRenderEngineChange('text')}
            className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              renderEngine === 'text'
                ? 'bg-[var(--surface-elevated)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Highlighter className="w-3.5 h-3.5" />
            Highlightable Text
          </button>
          <button
            type="button"
            onClick={() => onRenderEngineChange('image')}
            className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              renderEngine === 'image'
                ? 'bg-[var(--surface-elevated)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Scanned Plate
          </button>
        </div>
      </div>

      {/* Layout Mode */}
      <div className="flex flex-col gap-1.5 pt-2.5 border-t border-[var(--surface-border)]">
        <div className="text-xs font-medium text-[var(--ink-secondary)]">Page Layout</div>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[var(--surface-bg)]">
          {(
            [
              ['single', 'Single', FileText],
              ['spread', 'Spread', BookOpen],
              ['compare', 'Compare', Columns2],
            ] as const
          ).map(([mode, label, Icon]) => {
            const active = viewMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onViewModeChange(mode)}
                className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[var(--surface-elevated)] text-[var(--ink-primary)] shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Secondary Riwayah selector when Compare mode is active */}
      {viewMode === 'compare' && (
        <div className="flex flex-col gap-1.5 pt-2.5 border-t border-[var(--surface-border)]">
          <div className="text-xs font-medium text-[var(--ink-secondary)]">Compare Against</div>
          <div className="grid grid-cols-2 gap-1.5">
            {RIWAYAT.map((r) => {
              const active = compareRiwayah === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onCompareRiwayahChange(r.id)}
                  className={`px-2.5 py-1.5 text-xs rounded-md border text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                      : 'border-[var(--surface-border)] text-[var(--ink-secondary)] hover:border-[var(--ink-muted)]'
                  }`}
                >
                  <div className="truncate">{r.shortLabel}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Zoom Adjustment (works in both Highlightable Text & Scanned Plate modes) */}
      <div className="flex flex-col gap-1.5 pt-2.5 border-t border-[var(--surface-border)]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--ink-secondary)]">Zoom</span>
          <button
            type="button"
            onClick={() => onZoomChange(1)}
            title="Reset zoom to 100%"
            className="text-xs font-medium text-[var(--ink-primary)] hover:text-[var(--accent)] tabular-nums cursor-pointer"
          >
            {Math.round(zoom * 100)}%
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(0.5, +(zoom - 0.1).toFixed(2)))}
            disabled={zoom <= 0.5}
            aria-label="Zoom out"
            className="p-1.5 rounded border border-[var(--surface-border)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] disabled:opacity-30 cursor-pointer"
          >
            <Minus className="w-3 h-3" />
          </button>
          <input
            type="range"
            min={0.5}
            max={2.5}
            step={0.05}
            value={zoom}
            onChange={(e) => onZoomChange(Number(e.target.value))}
            aria-label="Adjust zoom level"
            className="mushaf-range flex-1"
          />
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(2.5, +(zoom + 0.1).toFixed(2)))}
            disabled={zoom >= 2.5}
            aria-label="Zoom in"
            className="p-1.5 rounded border border-[var(--surface-border)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] disabled:opacity-30 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
        <div className="grid grid-cols-5 gap-1 pt-0.5">
          {[0.75, 1, 1.25, 1.5, 2].map((preset) => {
            const active = Math.abs(zoom - preset) < 0.02;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => onZoomChange(preset)}
                className={`py-1 text-[11px] font-medium tabular-nums rounded border transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--surface-border)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--accent)]'
                }`}
              >
                {Math.round(preset * 100)}%
              </button>
            );
          })}
        </div>
      </div>

      {/* Text Size (in Highlightable Text mode) */}
      {renderEngine === 'text' && (
        <div className="flex flex-col gap-1.5 pt-2.5 border-t border-[var(--surface-border)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--ink-secondary)]">Text Size</span>
            <span className="text-xs font-medium text-[var(--ink-primary)] tabular-nums">
              {Math.round(fontScale * 100)}%
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onFontScaleChange(Math.max(0.75, +(fontScale - 0.1).toFixed(2)))}
              aria-label="Smaller text"
              className="p-1.5 rounded border border-[var(--surface-border)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
            >
              <Minus className="w-3 h-3" />
            </button>
            <input
              type="range"
              min={0.75}
              max={1.8}
              step={0.05}
              value={fontScale}
              onChange={(e) => onFontScaleChange(Number(e.target.value))}
              aria-label="Adjust Quran text size"
              className="mushaf-range flex-1"
            />
            <button
              type="button"
              onClick={() => onFontScaleChange(Math.min(1.8, +(fontScale + 0.1).toFixed(2)))}
              aria-label="Larger text"
              className="p-1.5 rounded border border-[var(--surface-border)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* Adjustable Window Width & Height */}
      <div className="flex flex-col gap-2 pt-2.5 border-t border-[var(--surface-border)]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--ink-secondary)]">Window Width</span>
          <span className="text-xs font-medium text-[var(--ink-primary)] tabular-nums">
            {windowWidth}px
          </span>
        </div>
        <input
          type="range"
          min={minWidth}
          max={maxWidth}
          step={10}
          value={Math.min(maxWidth, Math.max(minWidth, windowWidth))}
          onChange={(e) => onWindowWidthChange(Number(e.target.value))}
          aria-label="Adjust Mushaf window width"
          className="mushaf-range w-full"
        />

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs font-medium text-[var(--ink-secondary)]">Window Height</span>
          <span className="text-xs font-medium text-[var(--ink-primary)] tabular-nums">
            {windowHeightPct}%
          </span>
        </div>
        <input
          type="range"
          min={60}
          max={100}
          step={2}
          value={windowHeightPct}
          onChange={(e) => onWindowHeightPctChange(Number(e.target.value))}
          aria-label="Adjust Mushaf window height"
          className="mushaf-range w-full"
        />

        <div className="grid grid-cols-4 gap-1 pt-0.5">
          {(['compact', 'standard', 'wide', 'full'] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onPresetWidth(preset)}
              className="py-1 text-[11px] font-medium capitalize rounded border border-[var(--surface-border)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--accent)] transition-colors cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Reading Theme */}
      <div className="flex flex-col gap-1.5 pt-2.5 border-t border-[var(--surface-border)]">
        <div className="text-xs font-medium text-[var(--ink-secondary)]">Paper Tone</div>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[var(--surface-bg)]">
          {(
            [
              ['paper', 'Paper', Sun],
              ['sepia', 'Sepia', ScrollText],
              ['night', 'Night', Moon],
            ] as const
          ).map(([t, label, Icon]) => {
            const active = theme === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => onThemeChange(t)}
                className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--surface-elevated)] text-[var(--ink-primary)] shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Fullscreen action & shortcut cue */}
      <div className="pt-2.5 border-t border-[var(--surface-border)] flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            onToggleFullscreen();
            onClose();
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          {isFullscreen ? 'Exit fullscreen' : 'Fullscreen reading'}
        </button>
        <span className="text-[11px] text-[var(--ink-muted)]">↑ / ↓ slide · F focus</span>
      </div>
    </div>
  );
}
