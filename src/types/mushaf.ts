export type RiwayahId = 'hafs' | 'azraq' | 'asbahani' | 'qaloun';

export type ViewMode = 'single' | 'spread' | 'compare';

export type RenderEngine = 'text' | 'image';

export type ReadingTheme = 'paper' | 'sepia' | 'night';

export type HighlightColor = 'gold' | 'emerald' | 'sky' | 'rose';

/** [surahNo, ayahNo, text, lineStart, lineEnd] */
export type AyahTuple = [number, number, string, number, number];

export type RiwayahPageData = Record<string, AyahTuple[]>;

export interface AyahSelection {
  surah: number;
  aya: number;
  page: number;
  riwayah: RiwayahId;
  text: string;
}

export interface AyahHighlight {
  /** Stable key `${surah}:${aya}` so highlights remain synced across riwayat */
  key: string;
  surah: number;
  aya: number;
  page: number;
  riwayah: RiwayahId;
  color: HighlightColor;
  textSnippet: string;
  note?: string;
  updatedAt: number;
}

export interface RiwayahMeta {
  id: RiwayahId;
  shortLabel: string;
  label: string;
  arabicName: string;
  arabicDetail: string;
  imamLine: string;
  maddNote: string;
  totalPages: number;
}

export interface SurahInfo {
  id: number;
  nameArabic: string;
  nameSimple: string;
  nameTranslated: string;
  revelationPlace: 'makkah' | 'madinah' | string;
  versesCount: number;
  startPage: number;
  endPage: number;
}

export interface JuzInfo {
  juz: number;
  page: number;
  surahId: number;
  ayah: number;
  hizb: number;
}

export interface HizbInfo {
  hizb: number;
  juz: number;
  page: number;
  surahId: number;
  ayah: number;
}

export interface BookmarkItem {
  id: string;
  page: number;
  riwayah: RiwayahId;
  surahNameSimple: string;
  surahNameArabic: string;
  juz: number;
  createdAt: number;
}
