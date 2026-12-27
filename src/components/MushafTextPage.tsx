import { useMemo } from 'react';
import { RotateCw } from 'lucide-react';
import {
  RIWAYAH_MAP,
  getHizbForPage,
  getJuzForPage,
  getSurahById,
  getSurahForPage,
  toArabicDigits,
} from '../constants/riwayat';
import { useRiwayahText } from '../hooks/useRiwayahText';
import type {
  AyahHighlight,
  AyahSelection,
  AyahTuple,
  RiwayahId,
} from '../types/mushaf';

interface MushafTextPageProps {
  riwayah: RiwayahId;
  page: number;
  fontScale: number;
  highlights: Record<string, AyahHighlight>;
  selectedAyahKey: string | null;
  onSelectAyah: (selection: AyahSelection) => void;
  showRiwayahCaption?: boolean;
  /** Width of the parent Mushaf frame in px for fluid responsive typography */
  frameWidth: number;
}

const HIGHLIGHT_CLASS_MAP = {
  gold: 'ayah-hl-gold',
  emerald: 'ayah-hl-emerald',
  sky: 'ayah-hl-sky',
  rose: 'ayah-hl-rose',
} as const;

const FONT_CLASS_MAP: Record<RiwayahId, string> = {
  hafs: 'font-mushaf-hafs',
  azraq: 'font-mushaf-azraq',
  qaloun: 'font-mushaf-qaloun',
  asbahani: 'font-mushaf-asbahani',
};

interface SurahGroup {
  surahId: number;
  startsHere: boolean;
  items: AyahTuple[];
}

export function MushafTextPage({
  riwayah,
  page,
  fontScale,
  highlights,
  selectedAyahKey,
  onSelectAyah,
  showRiwayahCaption = false,
  frameWidth,
}: MushafTextPageProps) {
  const { data, loading, error, reload } = useRiwayahText(riwayah, true);
  const riwayahMeta = RIWAYAH_MAP[riwayah];
  const primarySurah = getSurahForPage(page);
  const juz = getJuzForPage(page);
  const hizb = getHizbForPage(page);

  const pageAyat: AyahTuple[] = data?.[String(page)] ?? [];

  const groups = useMemo<SurahGroup[]>(() => {
    const result: SurahGroup[] = [];
    for (const tuple of pageAyat) {
      const [surahId, ayaNo] = tuple;
      const last = result[result.length - 1];
      if (!last || last.surahId !== surahId) {
        result.push({
          surahId,
          startsHere: ayaNo === 1,
          items: [tuple],
        });
      } else {
        last.items.push(tuple);
      }
    }
    return result;
  }, [pageAyat]);

  // Fluid responsive base font size driven by frame width & user scale slider
  const isOpeningPage = page === 1 || page === 2;
  const widthFactor = Math.max(0.76, Math.min(1.22, frameWidth / 520));
  const basePx = isOpeningPage ? 27 : 22;
  const computedFontSize = Math.round(Math.max(15, Math.min(48, basePx * widthFactor * fontScale)));
  const computedLineHeight = isOpeningPage ? 2.15 : riwayah === 'asbahani' ? 2.08 : 1.98;

  return (
    <div
      className="relative flex flex-col w-full h-full overflow-hidden"
      style={{ backgroundColor: 'var(--page-paper)' }}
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

      {/* Authentic Mushaf of Madinah inner framed canvas */}
      <div className="flex-1 min-h-0 flex flex-col px-2.5 sm:px-4 md:px-5 pt-2 sm:pt-3 pb-2 overflow-hidden">
        {/* Top Running Header (Surah on right, Juz/Hizb on left — classic Madinah layout) */}
        <div
          dir="rtl"
          className="flex items-center justify-between px-1 pb-1.5 text-xs sm:text-[13px] font-arabic text-[var(--ink-secondary)] shrink-0"
        >
          <span className="truncate">سُورَةُ {primarySurah.nameArabic}</span>
          <span className="truncate tabular-nums">
            الجزء {toArabicDigits(juz.juz)} · الحزب {toArabicDigits(hizb.hizb)}
          </span>
        </div>

        {/* Double hairline ornamental Madinah frame */}
        <div
          className="relative flex-1 min-h-0 flex flex-col rounded-[3px] border p-[3px] overflow-hidden"
          style={{ borderColor: 'var(--page-frame)' }}
        >
          <div
            className="flex-1 min-h-0 flex flex-col rounded-[2px] border overflow-y-auto drawer-scroll px-3 sm:px-5 md:px-6 py-3 sm:py-4"
            style={{ borderColor: 'var(--page-frame-inner)' }}
            data-page-scroll="true"
          >
            {loading ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 py-12 page-skeleton rounded">
                <span className="font-arabic text-2xl text-[var(--ink-muted)]">
                  {primarySurah.nameArabic}
                </span>
                <span className="text-xs text-[var(--ink-muted)] tabular-nums">
                  {toArabicDigits(page)} · {page}
                </span>
              </div>
            ) : error ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center px-4">
                <p className="font-arabic text-xl text-[var(--ink-primary)]" dir="rtl">
                  {primarySurah.nameArabic} · صفحة {toArabicDigits(page)}
                </p>
                <p className="text-xs text-[var(--ink-secondary)] max-w-xs">
                  Unable to load {riwayahMeta.shortLabel} text. Please retry.
                </p>
                <button
                  type="button"
                  onClick={reload}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Retry
                </button>
              </div>
            ) : (
              <div
                dir="rtl"
                className={`flex flex-col ${
                  isOpeningPage ? 'justify-center my-auto' : 'justify-start'
                } gap-3 sm:gap-4 text-[var(--ink-primary)]`}
              >
                {groups.map((group) => {
                  const surahInfo = getSurahById(group.surahId);
                  // Bismillah shown at start of every surah except Surah 9 (At-Tawbah),
                  // and except Surah 1 in Hafs (where Bismillah is already ayah 1)
                  const showBismillah =
                    group.startsHere &&
                    group.surahId !== 9 &&
                    !(group.surahId === 1 && riwayah === 'hafs');

                  return (
                    <section key={`${page}-${group.surahId}`} className="flex flex-col gap-2 sm:gap-2.5">
                      {/* Authentic Madinah Surah ornamental banner */}
                      {group.startsHere && (
                        <div
                          className="relative flex items-center justify-between px-3 sm:px-4 py-1.5 sm:py-2 rounded-[3px] border my-0.5 select-none"
                          style={{
                            borderColor: 'var(--page-frame)',
                            backgroundColor: 'var(--page-banner-bg)',
                          }}
                        >
                          <span className="text-[10px] sm:text-[11px] font-arabic text-[var(--ink-secondary)] shrink-0">
                            {surahInfo.revelationPlace === 'makkah' ? 'مكية' : 'مدنية'}
                          </span>
                          <h2 className="font-arabic font-bold text-lg sm:text-xl md:text-2xl text-[var(--ink-primary)] leading-snug text-center px-2">
                            سُورَةُ {surahInfo.nameArabic}
                          </h2>
                          <span className="text-[10px] sm:text-[11px] font-arabic text-[var(--ink-secondary)] shrink-0 tabular-nums">
                            {toArabicDigits(surahInfo.versesCount)} آية
                          </span>
                        </div>
                      )}

                      {/* Centered Bismillah */}
                      {showBismillah && (
                        <div
                          className={`${FONT_CLASS_MAP[riwayah]} text-center text-[var(--ink-primary)] select-none leading-relaxed py-0.5`}
                          style={{ fontSize: `${Math.max(17, Math.round(computedFontSize * 0.94))}px` }}
                        >
                          بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                        </div>
                      )}

                      {/* Justified Mushaf Ayah Flow — every ayah is clickable & highlightable */}
                      <p
                        className={`${FONT_CLASS_MAP[riwayah]} ${
                          isOpeningPage ? 'text-center' : 'text-justify'
                        } text-[var(--ink-primary)] tracking-normal break-words`}
                        style={{
                          fontSize: `${computedFontSize}px`,
                          lineHeight: computedLineHeight,
                          textAlignLast: isOpeningPage ? 'center' : 'center',
                        }}
                      >
                        {group.items.map(([surahNo, ayaNo, text]) => {
                          const key = `${surahNo}:${ayaNo}`;
                          const hl = highlights[key];
                          const isSelected = selectedAyahKey === key;

                          return (
                            <span
                              key={key}
                              role="button"
                              tabIndex={0}
                              data-ayah-key={key}
                              aria-label={`Surah ${surahInfo.nameSimple} ayah ${ayaNo}${
                                hl ? `, highlighted ${hl.color}` : ''
                              }`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectAyah({
                                  surah: surahNo,
                                  aya: ayaNo,
                                  page,
                                  riwayah,
                                  text,
                                });
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  onSelectAyah({
                                    surah: surahNo,
                                    aya: ayaNo,
                                    page,
                                    riwayah,
                                    text,
                                  });
                                }
                              }}
                              className={`ayah-span ${hl ? HIGHLIGHT_CLASS_MAP[hl.color] : ''} ${
                                isSelected ? 'ayah-span-selected' : ''
                              }`}
                            >
                              {text}{' '}
                              <span
                                className="inline-flex items-center justify-center align-middle mx-0.5 text-[0.68em] leading-none font-arabic text-[var(--gold)] select-none"
                                aria-hidden="true"
                              >
                                <span
                                  className="inline-flex items-center justify-center min-w-[1.55em] h-[1.55em] px-0.5 rounded-full border tabular-nums"
                                  style={{ borderColor: 'var(--page-frame)' }}
                                >
                                  {toArabicDigits(ayaNo)}
                                </span>
                                {hl?.note && (
                                  <span
                                    className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] -mr-0.5 -mt-3 shrink-0"
                                    title="Has note"
                                  />
                                )}
                              </span>{' '}
                            </span>
                          );
                        })}
                      </p>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom centered Arabic-Indic Page Number */}
        <div className="flex items-center justify-center pt-1.5 shrink-0 select-none">
          <span
            className="font-arabic text-xs sm:text-sm text-[var(--ink-secondary)] px-3 py-0.5 border-t tabular-nums"
            style={{ borderColor: 'var(--page-frame-inner)' }}
          >
            {toArabicDigits(page)}
          </span>
        </div>
      </div>
    </div>
  );
}
