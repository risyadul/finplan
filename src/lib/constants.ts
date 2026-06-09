// Fixed taxonomy & app limits — these mirror the source spreadsheet exactly and
// are intentionally NOT user-editable, to keep month-over-month data comparable.

export interface ExpenseSub {
  id: string;
  name: string;
}

export interface ExpenseCategoryDef {
  id: string;
  name: string;
  color: string; // warm, chart-friendly hue
  subs: ExpenseSub[];
}

export const EXPENSE_CATEGORIES: ExpenseCategoryDef[] = [
  {
    id: 'tempat_tinggal',
    name: 'Tempat Tinggal',
    color: '#2E6FE0',
    subs: [
      { id: 'tt_perawatan', name: 'Perawatan dan Kebersihan' },
      { id: 'tt_asuransi', name: 'Asuransi Tempat Tinggal' },
      { id: 'tt_listrik', name: 'Listrik, Air, & Gas' },
      { id: 'tt_tv', name: 'TV Kabel, Internet, & Telepon' },
      { id: 'tt_art', name: 'Asisten Rumah Tangga' },
      { id: 'tt_peralatan', name: 'Peralatan & Perlengkapan Rumah Tangga' },
    ],
  },
  {
    id: 'transportasi',
    name: 'Transportasi',
    color: '#0EA5C4',
    subs: [
      { id: 'tr_perawatan', name: 'Perawatan dan Perbaikan' },
      { id: 'tr_bensin', name: 'Bensin' },
      { id: 'tr_emoney', name: 'e-Money & Parkir' },
      { id: 'tr_online', name: 'Transportasi Online & Umum' },
      { id: 'tr_asuransi', name: 'Asuransi Kendaraan' },
    ],
  },
  {
    id: 'makanan',
    name: 'Makanan',
    color: '#16A34A',
    subs: [
      { id: 'mk_rumah', name: 'Belanja / Biaya Makan di Rumah' },
      { id: 'mk_luar', name: 'Biaya Makan di Luar' },
    ],
  },
  {
    id: 'pakaian',
    name: 'Pakaian',
    color: '#7C5CF0',
    subs: [
      { id: 'pk_baju', name: 'Baju & Sepatu' },
      { id: 'pk_aksesoris', name: 'Aksesoris & Perhiasan' },
      { id: 'pk_laundry', name: 'Laundry' },
    ],
  },
  {
    id: 'dana_sosial',
    name: 'Dana Sosial',
    color: '#E25C8B',
    subs: [
      { id: 'ds_donasi', name: 'Donasi' },
      { id: 'ds_keluarga', name: 'Keluarga' },
    ],
  },
  {
    id: 'kesehatan',
    name: 'Kesehatan & Perawatan Diri',
    color: '#14B8A6',
    subs: [
      { id: 'ks_asuransi', name: 'Biaya / Asuransi Kesehatan' },
      { id: 'ks_obat', name: 'Biaya Obat-obatan' },
      { id: 'ks_gigi', name: 'Biaya Kesehatan Gigi' },
      { id: 'ks_perawatan', name: 'Perawatan Diri' },
    ],
  },
  {
    id: 'pendidikan',
    name: 'Pendidikan',
    color: '#F59E0B',
    subs: [
      { id: 'pd_biaya', name: 'Biaya Pendidikan' },
      { id: 'pd_kursus', name: 'Biaya Kursus' },
      { id: 'pd_buku', name: 'Buku & Alat Tulis' },
    ],
  },
  {
    id: 'hiburan',
    name: 'Hiburan & Lainnya',
    color: '#F26D4F',
    subs: [
      { id: 'hb_langganan', name: 'Biaya Langganan / Membership' },
      { id: 'hb_hobi', name: 'Biaya Hobi & Hiburan' },
      { id: 'hb_hewan', name: 'Hewan Peliharaan' },
      { id: 'hb_liburan', name: 'Biaya Liburan' },
      { id: 'hb_elektronik', name: 'Elektronik' },
      { id: 'hb_lainnya', name: 'Lainnya' },
    ],
  },
];

/** Flat list of every sub-category id (31 total). */
export const ALL_SUB_IDS: string[] = EXPENSE_CATEGORIES.flatMap((c) =>
  c.subs.map((s) => s.id),
);

/** Lookup: sub id -> { category, sub }. */
export const SUB_LOOKUP: Record<string, { category: ExpenseCategoryDef; sub: ExpenseSub }> =
  Object.fromEntries(
    EXPENSE_CATEGORIES.flatMap((category) =>
      category.subs.map((sub) => [sub.id, { category, sub }]),
    ),
  );

export const CATEGORY_COLORS: Record<string, string> = Object.fromEntries(
  EXPENSE_CATEGORIES.map((c) => [c.id, c.color]),
);

export const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export function monthName(month: number): string {
  return MONTHS_ID[month - 1] ?? '';
}

// Limits (mirroring the spreadsheet's fixed rows).
export const MAX_INCOME_SOURCES = 10;
export const MAX_INVESTMENTS = 6;
export const MAX_LOANS = 10;
export const MAX_SAVINGS_GOALS = 12;
export const YEAR_MIN = 2020;
export const YEAR_MAX = 2099;
export const AMOUNT_MAX = 99_999_999_999; // 99,9 miliar

// Suggested defaults to make first-run friendlier (used as placeholders only).
export const SUGGESTED_INCOME_SOURCES = ['Gaji', 'Freelance', 'Bisnis', 'Bonus'];
