import type { ExpenseCategory } from '../types';

export const EXPENSE_STRUCTURE: Omit<ExpenseCategory, 'total'>[] = [
  {
    category: 'Tempat Tinggal',
    items: [
      { name: 'Perawatan dan Kebersihan', amount: 0 },
      { name: 'Asuransi Tempat Tinggal', amount: 0 },
      { name: 'Listrik, Air, & Gas', amount: 0 },
      { name: 'TV Kabel, Internet, & Telepon', amount: 0 },
      { name: 'Asisten Rumah Tangga', amount: 0 },
      { name: 'Peralatan & Perlengkapan Rumah Tangga', amount: 0 }
    ]
  },
  {
    category: 'Transportasi',
    items: [
      { name: 'Perawatan dan Perbaikan', amount: 0 },
      { name: 'Bensin', amount: 0 },
      { name: 'e-Money & Parkir', amount: 0 },
      { name: 'Transportasi Online & Umum', amount: 0 },
      { name: 'Asuransi Kendaraan', amount: 0 }
    ]
  },
  {
    category: 'Makanan',
    items: [
      { name: 'Belanja / Biaya Makan di Rumah', amount: 0 },
      { name: 'Biaya Makan di Luar', amount: 0 }
    ]
  },
  {
    category: 'Pakaian',
    items: [
      { name: 'Baju & Sepatu', amount: 0 },
      { name: 'Aksesoris & Perhiasan', amount: 0 },
      { name: 'Laundry', amount: 0 }
    ]
  },
  {
    category: 'Dana Sosial',
    items: [
      { name: 'Donasi', amount: 0 },
      { name: 'Keluarga', amount: 0 }
    ]
  },
  {
    category: 'Kesehatan & Perawatan Diri',
    items: [
      { name: 'Biaya / Asuransi Kesehatan', amount: 0 },
      { name: 'Biaya Obat-obatan', amount: 0 },
      { name: 'Biaya Kesehatan Gigi', amount: 0 },
      { name: 'Perawatan Diri', amount: 0 }
    ]
  },
  {
    category: 'Pendidikan',
    items: [
      { name: 'Biaya Pendidikan', amount: 0 },
      { name: 'Biaya Kursus', amount: 0 },
      { name: 'Buku & Alat Tulis', amount: 0 }
    ]
  },
  {
    category: 'Hiburan & Lainnya',
    items: [
      { name: 'Biaya Langganan / Membership', amount: 0 },
      { name: 'Biaya Hobi & Hiburan', amount: 0 },
      { name: 'Hewan Peliharaan', amount: 0 },
      { name: 'Biaya Liburan', amount: 0 },
      { name: 'Elektronik', amount: 0 },
      { name: 'Lainnya', amount: 0 }
    ]
  }
];

export const MONTH_NAMES = [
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
  'Desember'
];

export const DEFAULT_THEME = 'light';
