import { useRef, useState } from 'react';
import {
  Sun,
  Moon,
  MonitorSmartphone,
  Download,
  Upload,
  FileSpreadsheet,
  Trash2,
  RotateCcw,
  Heart,
  ChevronRight,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app-store';
import { useTheme } from '@/hooks/useTheme';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { useYears } from '@/hooks/useFinanceData';
import { IosInstallModal } from '@/components/InstallApp';
import {
  getYearRecords,
  listIncomeSources,
  listLoanItems,
  listSavingsGoals,
  listDailyLogs,
  deleteYear,
  resetAll,
} from '@/db/repo';
import {
  downloadBackupJSON,
  restoreBackup,
  exportYearXlsx,
} from '@/lib/export';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import { YearStepper } from '@/components/ui/Pickers';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import type { ThemePref } from '@/types';
import type { ReactNode } from 'react';

function Row({
  icon,
  label,
  desc,
  onClick,
  tone = 'default',
}: {
  icon: ReactNode;
  label: string;
  desc?: string;
  onClick: () => void;
  tone?: 'default' | 'danger';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40"
    >
      <span
        className={
          tone === 'danger'
            ? 'flex h-9 w-9 items-center justify-center rounded-xl bg-negative/12 text-negative'
            : 'flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-primary'
        }
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={
            tone === 'danger'
              ? 'block text-sm font-semibold text-negative'
              : 'block text-sm font-semibold'
          }
        >
          {label}
        </span>
        {desc && <span className="block text-xs text-muted-foreground">{desc}</span>}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>
  );
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const { show } = useToast();
  const { theme, setTheme } = useTheme();
  const { year, setYear } = useAppStore();
  const years = useYears();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [confirmDeleteYear, setConfirmDeleteYear] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const install = useInstallPrompt();
  const [installIosOpen, setInstallIosOpen] = useState(false);

  async function handleInstall() {
    if (install.canPrompt) await install.promptInstall();
    else if (install.isIOS) setInstallIosOpen(true);
  }

  async function handleExportExcel() {
    try {
      const [recs, srcs, lns, gls, dls] = await Promise.all([
        getYearRecords(year),
        listIncomeSources(year),
        listLoanItems(year),
        listSavingsGoals(year),
        listDailyLogs(year),
      ]);
      if (!recs.length && !dls.length) {
        show('Belum ada data tahun ini untuk diekspor.', 'error');
        return;
      }
      await exportYearXlsx(year, recs, srcs, lns, gls, dls);
      show('File Excel sedang diunduh ✓');
    } catch {
      show('Gagal mengekspor ke Excel.', 'error');
    }
  }

  async function handleBackup() {
    try {
      await downloadBackupJSON();
      show('Backup JSON diunduh ✓');
    } catch {
      show('Gagal membuat backup.', 'error');
    }
  }

  function pickImport() {
    fileRef.current?.click();
  }

  async function applyImport() {
    if (!pendingFile) return;
    try {
      const { skippedDailyLogs } = await restoreBackup(pendingFile);
      show(
        skippedDailyLogs > 0
          ? `Data dipulihkan ✓ (${skippedDailyLogs} catatan harian dilewati karena tidak valid)`
          : 'Data berhasil dipulihkan ✓',
      );
    } catch (e) {
      show(e instanceof Error ? e.message : 'Gagal memulihkan data.', 'error');
    } finally {
      setPendingFile(null);
    }
  }

  async function doDeleteYear() {
    await deleteYear(year);
    setConfirmDeleteYear(false);
    show(`Data tahun ${year} dihapus.`);
  }

  async function doReset() {
    await resetAll();
    setConfirmReset(false);
    show('Semua data telah dihapus.');
  }

  return (
    <div className="animate-fade-in pb-4">
      <PageHeader title="Pengaturan" subtitle="Tampilan, data, & info" />

      {/* Appearance */}
      <section className="mb-5">
        <h2 className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          Tampilan
        </h2>
        <Card className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="text-sm font-semibold">Tema</p>
            <p className="text-xs text-muted-foreground">Terang, gelap, atau ikut sistem</p>
          </div>
          <Segmented<ThemePref>
            ariaLabel="Tema"
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: '', ariaLabel: 'Terang', icon: <Sun className="h-4 w-4" /> },
              { value: 'system', label: '', ariaLabel: 'Sistem', icon: <MonitorSmartphone className="h-4 w-4" /> },
              { value: 'dark', label: '', ariaLabel: 'Gelap', icon: <Moon className="h-4 w-4" /> },
            ]}
          />
        </Card>
      </section>

      {/* Install app */}
      <section className="mb-5">
        <h2 className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          Aplikasi
        </h2>
        <Card className="overflow-hidden p-0">
          <Row
            icon={<Download className="h-4 w-4" />}
            label={install.installed ? 'Aplikasi sudah terpasang' : 'Pasang ke layar utama'}
            desc={
              install.installed
                ? 'FinPlan terbuka sebagai aplikasi'
                : install.isIOS
                  ? 'iPhone/iPad: Bagikan → Add to Home Screen'
                  : install.canPrompt
                    ? 'Tambahkan FinPlan sebagai aplikasi'
                    : 'Buka di Chrome (Android) / Safari (iOS) di HP untuk memasang'
            }
            onClick={handleInstall}
          />
        </Card>
      </section>

      {/* Active year */}
      <section className="mb-5">
        <h2 className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          Tahun Aktif
        </h2>
        <Card className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="text-sm font-semibold">Tahun yang ditampilkan</p>
            <p className="text-xs text-muted-foreground">
              {years && years.length
                ? `Tahun tersimpan: ${years.map((y) => y.year).join(', ')}`
                : 'Belum ada tahun tersimpan'}
            </p>
          </div>
          <YearStepper year={year} onChange={setYear} />
        </Card>
      </section>

      {/* Manage year master data */}
      <section className="mb-5">
        <h2 className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          Kelola Tahun
        </h2>
        <Card className="overflow-hidden p-0">
          <Row
            icon={<SlidersHorizontal className="h-4 w-4" />}
            label="Atur sumber, cicilan & target"
            desc={`Kelola master data tahun ${year}`}
            onClick={() => navigate('/setup')}
          />
        </Card>
      </section>

      {/* Data */}
      <section className="mb-5">
        <h2 className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          Data
        </h2>
        <Card className="divide-y divide-border overflow-hidden p-0">
          <Row
            icon={<Download className="h-4 w-4" />}
            label="Backup (JSON)"
            desc="Unduh seluruh data sebagai file cadangan"
            onClick={handleBackup}
          />
          <Row
            icon={<Upload className="h-4 w-4" />}
            label="Pulihkan (JSON)"
            desc="Ganti semua data dari file backup"
            onClick={pickImport}
          />
          <Row
            icon={<FileSpreadsheet className="h-4 w-4" />}
            label="Ekspor Excel"
            desc={`Overview tahun ${year} ke .xlsx`}
            onClick={handleExportExcel}
          />
        </Card>
      </section>

      {/* Danger zone */}
      <section className="mb-5">
        <h2 className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          Zona Berbahaya
        </h2>
        <Card className="divide-y divide-border overflow-hidden p-0">
          <Row
            icon={<Trash2 className="h-4 w-4" />}
            label={`Hapus data tahun ${year}`}
            desc="Menghapus semua bulan & pengaturan tahun ini"
            tone="danger"
            onClick={() => setConfirmDeleteYear(true)}
          />
          <Row
            icon={<RotateCcw className="h-4 w-4" />}
            label="Reset aplikasi"
            desc="Hapus seluruh data di semua tahun"
            tone="danger"
            onClick={() => setConfirmReset(true)}
          />
        </Card>
      </section>

      {/* About */}
      <Card className="space-y-3 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck className="h-4 w-4 text-positive" />
          Privasi dulu
        </div>
        <p className="text-sm text-muted-foreground">
          Semua data disimpan di perangkat ini (IndexedDB). Tidak ada akun, tidak
          ada server, tidak ada data yang dikirim ke mana pun.
        </p>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          Dibuat dengan <Heart className="h-3 w-3 text-primary" /> untuk keuanganmu
        </p>
      </Card>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setPendingFile(f);
          e.target.value = '';
        }}
      />

      <ConfirmDialog
        open={!!pendingFile}
        onClose={() => setPendingFile(null)}
        onConfirm={applyImport}
        title="Pulihkan data?"
        description="Semua data saat ini akan diganti dengan isi file backup. Tindakan ini tidak bisa dibatalkan."
        confirmLabel="Ya, pulihkan"
        tone="primary"
      />
      <ConfirmDialog
        open={confirmDeleteYear}
        onClose={() => setConfirmDeleteYear(false)}
        onConfirm={doDeleteYear}
        title={`Hapus data tahun ${year}?`}
        description="Semua catatan bulanan & pengaturan untuk tahun ini akan dihapus permanen."
        confirmLabel="Hapus"
      />
      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={doReset}
        title="Reset seluruh aplikasi?"
        description="Semua data di semua tahun akan dihapus permanen dari perangkat ini."
        confirmLabel="Hapus semua"
      />

      <IosInstallModal open={installIosOpen} onClose={() => setInstallIosOpen(false)} />
    </div>
  );
}
