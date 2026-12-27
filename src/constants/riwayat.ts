import surahsRaw from '../data/surahs.json';
import juzsRaw from '../data/juzs.json';
import hizbsRaw from '../data/hizbs.json';
import type { HizbInfo, JuzInfo, RiwayahId, RiwayahMeta, SurahInfo } from '../types/mushaf';

export const TOTAL_PAGES = 604;

export const RIWAYAT: RiwayahMeta[] = [
  {
    id: 'hafs',
    shortLabel: 'Hafs',
    label: "Hafs 'an 'Asim",
    arabicName: 'حفص عن عاصم',
    arabicDetail: 'رواية حفص عن عاصم',
    imamLine: 'Kufi · 6,236 Ayat',
    maddNote: 'Madd Munfasil 4–5 harakat',
    totalPages: 604,
  },
  {
    id: 'azraq',
    shortLabel: 'Warsh · Azraq',
    label: "Warsh 'an Nafi' (al-Azraq)",
    arabicName: 'ورش · الأزرق',
    arabicDetail: 'ورش عن نافع من طريق الأزرق',
    imamLine: 'Madani · 6,214 Ayat',
    maddNote: 'Ishba‘ 6 harakat · Naql · Taqleel',
    totalPages: 604,
  },
  {
    id: 'asbahani',
    shortLabel: 'Warsh · Asbahani',
    label: "Warsh 'an Nafi' (al-Asbahani)",
    arabicName: 'ورش · الأصبهاني',
    arabicDetail: 'ورش عن نافع من طريق الأصبهاني',
    imamLine: 'Madani · 6,214 Ayat',
    maddNote: 'Tawassut 4 harakat · Ibdal',
    totalPages: 604,
  },
  {
    id: 'qaloun',
    shortLabel: 'Qaloon',
    label: "Qaloon 'an Nafi'",
    arabicName: 'قالون عن نافع',
    arabicDetail: 'رواية قالون عن نافع المدني',
    imamLine: 'Madani · 6,214 Ayat',
    maddNote: 'Qasr / Tawassut · Silah option',
    totalPages: 604,
  },
];

export const RIWAYAH_MAP: Record<RiwayahId, RiwayahMeta> = RIWAYAT.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<RiwayahId, RiwayahMeta>
);

export const SURAHS: SurahInfo[] = surahsRaw as SurahInfo[];
export const JUZS: JuzInfo[] = juzsRaw as JuzInfo[];
export const HIZBS: HizbInfo[] = hizbsRaw as HizbInfo[];

export function clampPage(page: number): number {
  if (!Number.isFinite(page)) return 1;
  return Math.max(1, Math.min(TOTAL_PAGES, Math.round(page)));
}

export function getPageImageUrls(riwayah: RiwayahId, page: number): [string, string] {
  const safePage = clampPage(page);
  const padded = String(safePage).padStart(3, '0');

  switch (riwayah) {
    case 'hafs':
      return [
        `https://motakafi-mushaf.pages.dev/images/hafs/${padded}.webp`,
        `https://cdn.jsdelivr.net/gh/AhmedAzzi/big_mushaf@main/hafs/pages/${safePage}.jpg`,
      ];
    case 'azraq':
      return [
        `https://motakafi-mushaf.pages.dev/images/warsh/${padded}.webp`,
        `https://cdn.jsdelivr.net/gh/Zohanur2026/zohanur-mushaf-pages-warsh@main/${safePage}.jpg`,
      ];
    case 'qaloun':
      return [
        `https://motakafi-mushaf.pages.dev/images/qalun/${padded}.webp`,
        `https://cdn.jsdelivr.net/gh/Zohanur2026/zohanur-mushaf-pages-qaloon@main/${safePage}.jpg`,
      ];
    case 'asbahani':
      return [
        `https://cdn.jsdelivr.net/gh/atefBB/asbahani-quran-app@main/assets/quran_pages/${safePage}.png`,
        `https://raw.githubusercontent.com/atefBB/asbahani-quran-app/main/assets/quran_pages/${safePage}.png`,
      ];
  }
}

export function getSurahForPage(page: number): SurahInfo {
  const safe = clampPage(page);
  for (let i = SURAHS.length - 1; i >= 0; i--) {
    if (safe >= SURAHS[i].startPage) {
      return SURAHS[i];
    }
  }
  return SURAHS[0];
}

export function getSurahsOnPage(page: number): SurahInfo[] {
  const safe = clampPage(page);
  return SURAHS.filter((s) => safe >= s.startPage && safe <= s.endPage);
}

export function getJuzForPage(page: number): JuzInfo {
  const safe = clampPage(page);
  for (let i = JUZS.length - 1; i >= 0; i--) {
    if (safe >= JUZS[i].page) {
      return JUZS[i];
    }
  }
  return JUZS[0];
}

export function getHizbForPage(page: number): HizbInfo {
  const safe = clampPage(page);
  for (let i = HIZBS.length - 1; i >= 0; i--) {
    if (safe >= HIZBS[i].page) {
      return HIZBS[i];
    }
  }
  return HIZBS[0];
}

export function getSurahById(id: number): SurahInfo {
  return SURAHS.find((s) => s.id === id) ?? SURAHS[0];
}

/**
 * Authentic Mushaf of Madinah spread pairing:
 * Page 1 stands alone on the right? In classic spreads:
 *   - Page 1 & Page 2 are the ornate opening spread (1 on right, 2 on left)
 *   - Odd pages sit on the RIGHT side, even pages sit on the LEFT side.
 * Returns { right, left } page numbers.
 */
export function getSpreadPair(page: number): { right: number; left: number | null } {
  const safe = clampPage(page);
  if (safe % 2 === 1) {
    return {
      right: safe,
      left: safe + 1 <= TOTAL_PAGES ? safe + 1 : null,
    };
  }
  return {
    right: safe - 1 >= 1 ? safe - 1 : safe,
    left: safe,
  };
}

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}
