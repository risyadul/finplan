import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ChevronRight, 
  Download, 
  Upload, 
  FileSpreadsheet, 
  Trash2, 
  RefreshCw, 
  ShieldCheck,
  Sun,
  Moon,
  Laptop
} from 'lucide-react';
import { useAppStore } from '../../stores/app-store';
import { deleteYearData, resetAllDatabase } from '../../db/dbHelpers';
import { exportDbToJson, importDbFromJson, exportYearToExcel } from '../../lib/export';

const Settings: React.FC = () => {
  const navigate = useNavigate();
  const { currentYear, theme, setTheme } = useAppStore();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'deleteYear' | 'resetAll' | null>(null);
  const [confirmText, setConfirmText] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Live query configured years list

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleExportJson = async () => {
    try {
      await exportDbToJson();
      showToast('Data backup JSON berhasil diunduh');
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunduh data';
      showToast(`Gagal: ${errorMsg}`);
    }
  };

  const handleImportJsonClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result;
      if (typeof text === 'string') {
        setActionLoading(true);
        const res = await importDbFromJson(text);
        setActionLoading(false);
        showToast(res.message);
        if (res.success) {
          setTimeout(() => {
            navigate('/');
            // Reload page to re-initialize DB states in memory
            window.location.reload();
          }, 1000);
        }
      }
    };
    reader.readAsText(file);
    // Reset file input so same file can be selected again
    e.target.value = '';
  };

  const handleExportExcel = async () => {
    try {
      await exportYearToExcel(currentYear);
      showToast(`Overview tahun ${currentYear} berhasil diunduh (.xlsx)`);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Gagal mengekspor ke Excel';
      showToast(`Kesalahan: ${errorMsg}`);
    }
  };

  const executeDeleteYear = async () => {
    if (confirmText !== String(currentYear)) {
      showToast('Konfirmasi tahun tidak cocok');
      return;
    }
    setActionLoading(true);
    try {
      await deleteYearData(currentYear);
      showToast(`Data tahun ${currentYear} berhasil dihapus.`);
      setConfirmAction(null);
      setConfirmText('');
      setTimeout(() => {
        navigate('/');
        window.location.reload();
      }, 1000);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Gagal menghapus data';
      showToast(`Gagal: ${errorMsg}`);
    } finally {
      setActionLoading(false);
    }
  };

  const executeResetDatabase = async () => {
    if (confirmText.toUpperCase() !== 'RESET') {
      showToast('Konfirmasi kata kunci tidak cocok');
      return;
    }
    setActionLoading(true);
    try {
      await resetAllDatabase();
      showToast('Seluruh database berhasil di-reset.');
      setConfirmAction(null);
      setConfirmText('');
      setTimeout(() => {
        navigate('/');
        window.location.reload();
      }, 1000);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Gagal mereset database';
      showToast(`Gagal: ${errorMsg}`);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col cnt relative pb-16">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-fg text-bg px-5 py-2.5 rounded-lg text-xs font-bold z-[200] shadow-md transition-all text-center">
          {toastMessage}
        </div>
      )}

      {/* Hidden file input for import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".json"
        className="hidden"
      />

      {/* Tampilan */}
      <section className="sec mt-2">
        <div className="sec-label">Tampilan</div>
        <div className="sec-card theme-transition p-3.5">
          <div className="seg bg-border/40 p-1 flex rounded-lg">
            <button
              onClick={() => setTheme('light')}
              className={`flex-1 py-2 flex items-center justify-center gap-1.5 rounded-md text-xs font-bold transition-all ${
                theme === 'light' ? 'bg-surface text-fg shadow-sm' : 'text-fg2 hover:text-fg'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Terang
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`flex-1 py-2 flex items-center justify-center gap-1.5 rounded-md text-xs font-bold transition-all ${
                theme === 'dark' ? 'bg-surface text-fg shadow-sm' : 'text-fg2 hover:text-fg'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Gelap
            </button>
            <button
              onClick={() => setTheme('system')}
              className={`flex-1 py-2 flex items-center justify-center gap-1.5 rounded-md text-xs font-bold transition-all ${
                theme === 'system' ? 'bg-surface text-fg shadow-sm' : 'text-fg2 hover:text-fg'
              }`}
            >
              <Laptop className="w-3.5 h-3.5" />
              Sistem
            </button>
          </div>
        </div>
      </section>

      {/* Data & Backup */}
      <section className="sec">
        <div className="sec-label">Data &amp; Backup</div>
        <div className="sec-card theme-transition">
          {/* Export JSON */}
          <div 
            onClick={handleExportJson}
            className="srow flex items-center p-3.5 gap-3 cursor-pointer hover:bg-surface-alt border-b border-border transition-all"
          >
            <div className="srow-ico i-blue w-9 h-9 rounded-lg bg-blue-bg text-blue flex items-center justify-center flex-shrink-0">
              <Download className="w-4.5 h-4.5" />
            </div>
            <div className="srow-body flex-1">
              <div className="srow-title text-sm font-bold text-fg">Ekspor Data (JSON)</div>
              <div className="srow-desc text-[10px] text-fg3 leading-tight mt-0.5">Backup seluruh data keuangan ke file JSON</div>
            </div>
            <ChevronRight className="w-4 h-4 text-fg3" />
          </div>

          {/* Import JSON */}
          <div 
            onClick={handleImportJsonClick}
            className="srow flex items-center p-3.5 gap-3 cursor-pointer hover:bg-surface-alt border-b border-border transition-all"
          >
            <div className="srow-ico i-green w-9 h-9 rounded-lg bg-green-bg text-green flex items-center justify-center flex-shrink-0">
              <Upload className="w-4.5 h-4.5" />
            </div>
            <div className="srow-body flex-1">
              <div className="srow-title text-sm font-bold text-fg">Impor Data (JSON)</div>
              <div className="srow-desc text-[10px] text-fg3 leading-tight mt-0.5">Restore data keuangan dari file backup JSON</div>
            </div>
            <ChevronRight className="w-4 h-4 text-fg3" />
          </div>

          {/* Export Excel */}
          <div 
            onClick={handleExportExcel}
            className="srow flex items-center p-3.5 gap-3 cursor-pointer hover:bg-surface-alt transition-all"
          >
            <div className="srow-ico i-orange w-9 h-9 rounded-lg bg-orange-bg text-orange flex items-center justify-center flex-shrink-0">
              <FileSpreadsheet className="w-4.5 h-4.5" />
            </div>
            <div className="srow-body flex-1">
              <div className="srow-title text-sm font-bold text-fg">Ekspor ke Excel (.xlsx)</div>
              <div className="srow-desc text-[10px] text-fg3 leading-tight mt-0.5">Unduh rekap setahun penuh sebagai file spreadsheet Excel</div>
            </div>
            <ChevronRight className="w-4 h-4 text-fg3" />
          </div>
        </div>
      </section>

      {/* Kelola Data */}
      <section className="sec">
        <div className="sec-label">Kelola Data</div>
        <div className="sec-card theme-transition">
          {/* Delete Year Data */}
          <div 
            onClick={() => setConfirmAction('deleteYear')}
            className="srow flex items-center p-3.5 gap-3 cursor-pointer hover:bg-surface-alt border-b border-border transition-all"
          >
            <div className="srow-ico i-red w-9 h-9 rounded-lg bg-red-bg text-red flex items-center justify-center flex-shrink-0">
              <Trash2 className="w-4.5 h-4.5" />
            </div>
            <div className="srow-body flex-1">
              <div className="srow-title t-red text-sm font-bold text-red">Hapus Data Tahun {currentYear}</div>
              <div className="srow-desc text-[10px] text-fg3 leading-tight mt-0.5">Hapus permanen semua data setup dan rekap tahun {currentYear}</div>
            </div>
            <ChevronRight className="w-4 h-4 text-fg3" />
          </div>

          {/* Reset Application */}
          <div 
            onClick={() => setConfirmAction('resetAll')}
            className="srow flex items-center p-3.5 gap-3 cursor-pointer hover:bg-surface-alt transition-all"
          >
            <div className="srow-ico i-red w-9 h-9 rounded-lg bg-red-bg text-red flex items-center justify-center flex-shrink-0">
              <RefreshCw className="w-4.5 h-4.5" />
            </div>
            <div className="srow-body flex-1">
              <div className="srow-title t-red text-sm font-bold text-red">Reset Seluruh Aplikasi</div>
              <div className="srow-desc text-[10px] text-fg3 leading-tight mt-0.5">Hapus total semua data dari awal, mengosongkan database</div>
            </div>
            <ChevronRight className="w-4 h-4 text-fg3" />
          </div>
        </div>
      </section>

      {/* Tentang / Privacy Assurance Card */}
      <section className="sec">
        <div className="sec-label">Tentang</div>
        <div className="priv-card bg-green-bg border border-green/15 rounded-lg p-4 flex gap-3 transition-all">
          <div className="w-7 h-7 bg-green rounded-lg flex items-center justify-center text-white flex-shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="flex-1">
            <h4 className="text-xs font-bold text-fg">Keamanan &amp; Privasi Terjamin</h4>
            <p className="text-[10px] text-fg2 leading-relaxed mt-1">
              Semua data disimpan secara lokal di perangkat Anda (offline IndexedDB). FinPlan tidak mengirimkan data keuangan Anda ke server mana pun.
            </p>
          </div>
        </div>
        <div className="text-center text-[10px] text-fg3 font-semibold mt-6 leading-relaxed">
          FinPlan v1.0.0<br />
          Berdasarkan Template Keuangan Rumah Ramai
        </div>
      </section>

      {/* Custom Confirmation Drawer / Modal Overlay */}
      {confirmAction && (
        <div className="fixed inset-0 bg-black/60 z-[150] flex items-end justify-center transition-all">
          <div className="sheet w-full max-w-[430px] bg-surface rounded-t-2xl p-5 flex flex-col gap-4 animate-[sheetUp_0.3s_ease] pb-safe shadow-md border-t border-border theme-transition">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-red-bg text-red flex items-center justify-center flex-shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-extrabold text-fg">
                  {confirmAction === 'deleteYear' ? `Hapus Data Tahun ${currentYear}?` : 'Reset Seluruh Aplikasi?'}
                </h3>
                <p className="text-xs text-fg2 mt-1 leading-relaxed">
                  {confirmAction === 'deleteYear'
                    ? `Seluruh konfigurasi pendapatan, cicilan, dan rekap keuangan bulanan untuk tahun ${currentYear} akan dihapus secara permanen. Tindakan ini tidak bisa dibatalkan.`
                    : 'Semua tahun yang dikonfigurasi, pendapatan, cicilan, dan seluruh catatan rekap keuangan bulanan akan dihapus total. Aplikasi akan kembali bersih seperti baru dipasang.'}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 mt-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-fg3">
                {confirmAction === 'deleteYear'
                  ? `Ketik "${currentYear}" untuk konfirmasi`
                  : 'Ketik "RESET" untuk konfirmasi'}
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 border border-border rounded-md text-sm font-bold bg-surface text-fg focus:outline-none focus:ring-2 focus:ring-red/10 focus:border-red"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder={confirmAction === 'deleteYear' ? String(currentYear) : 'RESET'}
                disabled={actionLoading}
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5 mt-3">
              <button
                onClick={() => {
                  setConfirmAction(null);
                  setConfirmText('');
                }}
                disabled={actionLoading}
                className="py-3.5 border border-border rounded-lg text-xs font-bold text-fg2 hover:bg-surface-alt active:scale-99 transition-all"
              >
                Batal
              </button>
              <button
                onClick={confirmAction === 'deleteYear' ? executeDeleteYear : executeResetDatabase}
                disabled={
                  actionLoading || 
                  (confirmAction === 'deleteYear' && confirmText !== String(currentYear)) ||
                  (confirmAction === 'resetAll' && confirmText.toUpperCase() !== 'RESET')
                }
                className="py-3.5 bg-red text-white rounded-lg text-xs font-bold hover:brightness-105 active:scale-99 transition-all disabled:opacity-50"
              >
                {actionLoading ? 'Memproses...' : confirmAction === 'deleteYear' ? 'Hapus Permanen' : 'Reset Aplikasi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
