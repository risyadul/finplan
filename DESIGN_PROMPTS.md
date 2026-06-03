# FinPlan — Open Design Prompts

**Global Design Direction:**
Modern financial management PWA, mobile-first (360px), clean and minimal. Indonesian language UI. Color palette: deep navy/dark blue primary, emerald green for positive values, coral red for negative values, neutral gray backgrounds. Card-based layout with rounded corners (12px). Font: Inter or system sans-serif. Currency format: "Rp" with dot separator (Rp 15.000.000). Bottom navigation bar with 5 tabs. Support dark mode variant.

---

## Prompt 1: Dashboard (Home)

```
Design a mobile financial dashboard home screen for a PWA called "FinPlan". Indonesian language.

Top section:
- App name "FinPlan" on the left, gear icon (settings) on the right
- Greeting text "Halo! 👋" and subtitle "Juni 2026"

Summary cards row (3 cards, horizontal scroll or equal width):
- Card 1: "Pendapatan" label, "Rp 21.000.000" in large bold text, subtle green accent
- Card 2: "Pengeluaran" label, "Rp 13.414.200" in large bold text, subtle red accent  
- Card 3: "Dana Tersisa" label, "Rp 535.800" in large bold text, amber/yellow accent since it's low

Below cards:
- A small sparkline chart showing "Tren Dana Tersisa" over 6 months with subtle gradient fill

"Bulan belum diisi" section:
- Warning/reminder card with soft yellow background
- List items with circle bullet: "April 2026" and "Mei 2026"
- Each with a small "Isi Sekarang →" link/button on the right

Quick Actions section:
- Two prominent buttons side by side
- Primary button: "+ Input Bulan Ini" (filled, primary blue)
- Secondary button: "📊 Lihat Overview" (outlined)

Bottom navigation bar with 5 tabs:
- 🏠 Home (active, highlighted)
- ✏️ Input
- 📅 Bulanan
- 📊 Tahunan
- ⚙️ Setting

Style: Clean white background, card shadows subtle, rounded corners 12px, modern minimal fintech aesthetic. Mobile width 360px.
```

---

## Prompt 2: Input Bulanan (Input Master)

```
Design a mobile financial data entry form screen for "FinPlan" PWA. Indonesian language. Title "INPUT MASTER" at top.

Header section:
- "BULAN & TAHUN" label
- Two dropdowns side by side: "Bulan: Januari" and "Tahun: 2026"
- Below: merged display "Januari 2026" as active period badge

RANGKUMAN section (read-only summary card, gray background):
- Table layout with 2 columns (Kategori | Total):
  - Pendapatan: Rp 21.000.000 (green)
  - Pengeluaran: Rp 13.414.200 (red)
  - Investasi: Rp 7.050.000 (blue)
  - Cicilan: Rp 1.200.000 (orange)
  - Divider line
  - Dana Tersisa: Rp 535.800 (bold, amber since low)

The form is split into LEFT and RIGHT columns on tablet, stacked on mobile:

LEFT COLUMN:

"PEMASUKAN" section (collapsible, green header accent):
- 10 rows, each row: text input "Sumber" + currency input "Nominal"
- Example filled: "Gaji Aduy" | "Rp 16.000.000"
- Example filled: "Gaji Nuyuy" | "Rp 5.000.000"
- Remaining 8 rows empty with placeholder

"INVESTASI" section (collapsible, blue header accent):
- 6 rows: text input "Instrumen" + currency input "Nominal"
- Example: "Dana Darurat" | "Rp 1.600.000"
- Example: "Zakat mal" | "Rp 400.000"
- Example: "Tab. goals jk pendek" | "Rp 2.000.000"
- Example: "Tab. goals jk panjang" | "Rp 1.500.000"
- Example: "Anak" | "Rp 1.200.000"
- Example: "Qurban" | "Rp 350.000"

"CICILAN" section (collapsible, orange header accent):
- 10 rows: text input "Kategori" + currency input "Nominal"
- Example: "Rumah" | "Rp 1.200.000"
- Remaining empty

RIGHT COLUMN:

"PENGELUARAN" section with nested categories:
- Category header "Tempat Tinggal" (bold, not editable, auto-total "Rp 771.000" shown)
  - Sub-items (editable currency inputs only):
    - Perawatan dan Kebersihan | Rp 50.000
    - Asuransi Tempat Tinggal | Rp 0
    - Listrik, Air, & Gas | Rp 246.000
    - TV Kabel, Internet, & Telepon | Rp 475.000
    - Asisten Rumah Tangga | Rp 0
    - Peralatan & Perlengkapan RT | Rp 0
- Category header "Transportasi" (auto-total "Rp 1.167.000")
  - Perawatan dan Perbaikan | Rp 167.000
  - Bensin | Rp 200.000
  - e-Money & Parkir | Rp 0
  - Transportasi Online & Umum | Rp 800.000
  - Asuransi Kendaraan | Rp 0
- Category header "Makanan" (auto-total "Rp 4.000.000")
  - Belanja / Biaya Makan di Rumah | Rp 4.000.000
  - Biaya Makan di Luar | Rp 0
- (Continue pattern for remaining 5 categories...)

REKAPITULASI PENGELUARAN section (read-only card at bottom-left):
- Compact table: category name | total
- 8 rows matching the 8 expense categories
- Bottom row: "Total Pengeluaran Non Cicilan" | "Rp 12.214.200" (bold)

Floating bottom button: "💾 Simpan" (full width, primary color, sticky)

Bottom navigation bar (same 5 tabs, "Input" tab active)

Style: Form inputs with subtle borders, grouped in cards with colored left-border accent per section. Currency inputs right-aligned. Clean white bg, mobile-first but responsive.
```

---

## Prompt 3: Overview Per Bulan

```
Design a mobile monthly financial overview screen for "FinPlan" PWA. Indonesian language.

Top: "OVERVIEW PER BULAN" title

Month navigator:
- Left arrow, center "Januari 2026" (tappable dropdown), right arrow
- Swipe gesture hint

RANGKUMAN card (prominent, top section):
- 5 rows with icon + label + value:
  - 💰 Pendapatan: Rp 21.000.000 (green text)
  - 💸 Pengeluaran: Rp 13.414.200 (red text)
  - 📈 Investasi: Rp 7.050.000 (blue text)
  - 🏦 Cicilan: Rp 1.200.000 (orange text)
  - Divider
  - 💵 Dana Tersisa: Rp 535.800 (large, bold, amber/warning color since low)

Donut chart card:
- Donut/pie chart showing expense proportion by 8 categories
- Color-coded legend below:
  - Tempat Tinggal (Rp 771.000)
  - Transportasi (Rp 1.167.000)
  - Makanan (Rp 4.000.000) ← largest slice
  - Pakaian (Rp 200.000)
  - Dana Sosial (Rp 2.200.000)
  - Kesehatan & Perawatan Diri (Rp 2.931.500)
  - Pendidikan (Rp 300.000)
  - Hiburan & Lainnya (Rp 644.700)

ARUS KAS section with collapsible accordion cards:

"Pemasukan" accordion (expanded by default):
- Gaji Aduy: Rp 16.000.000
- Gaji Nuyuy: Rp 5.000.000
- Total: Rp 21.000.000

"Pengeluaran" accordion (collapsed, showing total Rp 13.414.200):
- When expanded: nested tree showing category → sub-category with amounts
- Category "Tempat Tinggal" Rp 771.000
  - Perawatan dan Kebersihan: Rp 50.000
  - Listrik, Air, & Gas: Rp 246.000
  - TV Kabel, Internet: Rp 475.000
- (same pattern for other categories)

"Rekapitulasi Pengeluaran" accordion:
- Simple table: 8 category rows + total
- Total Pengeluaran Non Cicilan: Rp 12.214.200 (bold)

"Investasi" accordion (collapsed):
- 6 items when expanded (Dana Darurat, Zakat mal, etc.)

"Cicilan" accordion (collapsed):
- Rumah: Rp 1.200.000

Bottom navigation bar (📅 Bulanan tab active)

Style: Clean cards, subtle shadows, green/red color coding for positive/negative values. Donut chart uses distinct but harmonious colors for each expense category.
```

---

## Prompt 4: Overview 1 Tahun

```
Design a mobile yearly financial overview screen for "FinPlan" PWA. Indonesian language. This is a data-rich dashboard with scrollable content.

Top: "OVERVIEW SATU TAHUN" title with year dropdown "2026 ▼"

Bar chart card (hero section):
- Grouped bar chart, 12 groups (Jan-Des on X axis)
- Two bars per month: blue (Pendapatan) and red (Pengeluaran)
- January shows bars (21jt vs 1.4jt), other months at 0
- Y axis: Rp values
- Legend: ■ Pendapatan ■ Pengeluaran
- Horizontally scrollable on mobile

RINGKASAN table card:
- Horizontal scrollable table
- Columns: Kategori | Jan | Feb | Mar | ... | Des | Total | Rata-rata
- Rows:
  - Pendapatan: 21jt | 0 | 0 | ... | 21jt | 1.75jt
  - Pengeluaran: 1.4jt | 0 | 0 | ... | 1.4jt | 116rb
  - Investasi: 6.7jt | 0 | 0 | ... | 6.7jt | 558rb
  - Dana Tersisa: 12.9jt | 0 | 0 | ... | 12.9jt | 1.07jt
- Color coding: green for Pendapatan row, red for Pengeluaran

RINGKASAN PENGELUARAN table card:
- Same horizontal scroll table format
- Columns: Kategori | Jan | Feb | ... | Des | Total | Rata-rata
- 8 rows for each expense category:
  - Tempat Tinggal | 0 | 0 | ...
  - Transportasi | 0 | 0 | ...
  - Makanan | 0 | 0 | ...
  - Pakaian | 0 | 0 | ...
  - Dana Sosial | 0 | 0 | ...
  - Kesehatan & Perawatan Diri | 0 | 0 | ...
  - Pendidikan | 0 | 0 | ...
  - Hiburan & Lainnya | 0 | 0 | ...

RINGKASAN PENDAPATAN table card:
- Columns: Sumber | Jan | Feb | ... | Des | Total | Rata-rata
- 10 rows for income sources (dynamic from master data)

RINGKASAN CICILAN card (special layout):
- Table columns: Kategori | Total | Dibayar | Sisa | % | Status | Mulai | Est. Lunas
- Each row has a visual progress bar spanning the width
- Example row: "Rumah" | 300jt | 36jt | 264jt | 12% | "Aktif" (orange badge) | Jan 2025 | Des 2030 | [████░░░░░░]
- Status badges: "Lunas" = green badge, "Aktif" = orange badge
- Progress bar: filled portion in green, remaining in light gray

Bottom navigation bar (📊 Tahunan tab active)

Style: Data-dense but clean. Tables use alternating row colors for readability. Horizontal scroll with sticky first column (Kategori). Cards with headers in dark blue. Mobile-optimized with swipe gestures.
```

---

## Prompt 5: Setup Tahun

```
Design a mobile year setup/onboarding screen for "FinPlan" PWA. Indonesian language.

Top: "Setup Tahun Baru" title with back arrow

Year input section:
- Large year input field with stepper (+/-): "2026"
- Helper text: "Pilih tahun yang ingin dikelola"

Section 1 - "Sumber Pendapatan" (green left-border card):
- Header: "Sumber Pendapatan" with subtext "Maksimal 10 sumber"
- Numbered list of text inputs (1-10):
  - Row 1: "1." + text input (placeholder: "contoh: Gaji")
  - Row 2: "2." + text input (placeholder: "contoh: Freelance")
  - ... up to 10
- "Sumber yang kamu isi di sini akan muncul otomatis saat input bulanan"
- Small info text below

Section 2 - "Daftar Cicilan" (orange left-border card):
- Header: "Daftar Cicilan" with subtext "Maksimal 10 cicilan"
- Each cicilan item is a mini-card with:
  - Text input: "Nama Cicilan" (e.g., "KPR Rumah")
  - Currency input: "Total Cicilan" (e.g., "Rp 300.000.000")
  - Two date pickers side by side:
    - "Mulai" (month + year picker, e.g., "Jan 2025")
    - "Est. Lunas" (month + year picker, e.g., "Des 2030")
  - Delete button (trash icon, red) on top-right
- "+ Tambah Cicilan" button at bottom of list (dashed border, secondary style)

Bottom sticky section:
- "Simpan" button (full width, primary blue, large)
- "Lewati untuk sekarang" text link below (subtle gray)

Style: Clean onboarding/setup feel. Cards with clear grouping. Inputs well-spaced for easy mobile entry. Validation indicators (green check when filled). Progressive disclosure - start simple, add more as needed.
```

---

## Prompt 6: Pengaturan (Settings)

```
Design a mobile settings screen for "FinPlan" PWA. Indonesian language.

Top: "Pengaturan" title with back arrow

Section "Tampilan":
- "Tema" row with 3-option segmented control: ☀️ Terang | 🌙 Gelap | 🔄 Sistem
- Current selection highlighted

Section "Data & Backup":
- "Export Data (JSON)" row → icon: download, description: "Backup seluruh data ke file JSON"
- "Import Data (JSON)" row → icon: upload, description: "Restore data dari file backup"
- "Export ke Excel" row → icon: spreadsheet, description: "Download overview tahun sebagai .xlsx"
- Each row is tappable with chevron right arrow

Section "Kelola Data":
- "Hapus Data Tahun" row → icon: calendar-x, description: "Hapus semua data satu tahun tertentu", red text
- "Reset Aplikasi" row → icon: warning triangle, description: "Hapus semua data dan mulai dari awal", red text, destructive style

Section "Tentang":
- "FinPlan" + version "v1.0.0"
- "Berdasarkan Template Financial Management ala Rumah Ramai"
- Small text: "Semua data tersimpan di perangkat kamu. Tidak ada data yang dikirim ke server."

Bottom navigation bar (⚙️ Setting tab active)

Style: Standard iOS/Android settings page aesthetic. Clean grouped rows with dividers. Icons on left, text center, chevron right. Destructive actions in red. Privacy assurance message in green card at bottom.
```

---

## Prompt 7: Dark Mode Variants

```
Design dark mode variants of the "FinPlan" Dashboard and Overview Per Bulan screens.

Dark mode color scheme:
- Background: #0F172A (slate-900)
- Card background: #1E293B (slate-800)
- Text primary: #F1F5F9 (slate-100)
- Text secondary: #94A3B8 (slate-400)
- Green (positive): #34D399 (emerald-400)
- Red (negative): #FB7185 (rose-400)
- Blue (investment): #60A5FA (blue-400)
- Orange (loans): #FBBF24 (amber-400)
- Border/divider: #334155 (slate-700)
- Bottom nav background: #1E293B
- Active tab: #3B82F6 (blue-500)

Apply these colors to:
1. Dashboard home screen (same layout as Prompt 1)
2. Overview Per Bulan screen (same layout as Prompt 3)

Charts should use slightly brighter colors for visibility against dark background. Cards should have subtle border instead of shadow. Currency values maintain their green/red color coding but use the lighter variants.
```

---

## Prompt 8: Empty States & Onboarding

```
Design empty state screens for "FinPlan" PWA. Indonesian language.

Screen A - First Launch / No Year Setup:
- Centered illustration: calendar with sparkles
- Heading: "Selamat Datang di FinPlan! 👋"
- Subtext: "Yuk mulai kelola keuangan kamu. Langkah pertama, setup data tahun ini."
- Primary button: "Mulai Setup 2026"
- Small text: "Data kamu 100% tersimpan di perangkat ini"

Screen B - No Monthly Data Yet:
- Centered illustration: empty clipboard with pen
- Heading: "Belum ada data bulan ini"
- Subtext: "Rekap data keuangan kamu dari aplikasi money tracker ke sini."
- Primary button: "+ Input Data Januari 2026"

Screen C - Confirmation Dialog (Hapus Data):
- Modal/bottom sheet overlay
- Warning icon (red triangle)
- Heading: "Hapus Data Tahun 2026?"
- Body: "Semua data pemasukan, pengeluaran, investasi, dan cicilan tahun 2026 akan dihapus permanen. Tindakan ini tidak bisa dibatalkan."
- Input field: "Ketik '2026' untuk konfirmasi"
- Two buttons: "Batal" (outlined) | "Hapus Permanen" (red filled, disabled until confirmation typed)

Style: Friendly, approachable. Illustrations minimal and flat. Consistent with main app design language.
```
