import { useState } from 'react';
import { Download, Share, SquarePlus, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Dialog';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';

const DISMISS_KEY = 'finplan-install-dismissed';

export function IosInstallModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const steps = [
    <>
      Tap tombol <b>Bagikan</b> <Share className="inline h-4 w-4 align-text-bottom" /> di
      bar bawah Safari.
    </>,
    <>
      Pilih <b>Add to Home Screen</b> / <b>Tambahkan ke Layar Utama</b>{' '}
      <SquarePlus className="inline h-4 w-4 align-text-bottom" />.
    </>,
    <>
      Tap <b>Add</b> — ikon FinPlan muncul di layar utama.
    </>,
  ];
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pasang FinPlan di iPhone/iPad"
      description="Lewat Safari, 3 langkah singkat:"
    >
      <ol className="mt-4 space-y-3">
        {steps.map((s, i) => (
          <li key={i} className="flex items-start gap-3 text-sm">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {i + 1}
            </span>
            <span className="pt-0.5">{s}</span>
          </li>
        ))}
      </ol>
      <Button className="mt-6 w-full" onClick={onClose}>
        Mengerti
      </Button>
    </Modal>
  );
}

/** Dismissible install banner — render near the top of the Dashboard. */
export function InstallBanner() {
  const { canOffer, canPrompt, isIOS, promptInstall } = useInstallPrompt();
  const [dismissed, setDismissed] = useState(
    () => typeof localStorage !== 'undefined' && localStorage.getItem(DISMISS_KEY) === '1',
  );
  const [iosOpen, setIosOpen] = useState(false);

  if (!canOffer || dismissed) return null;

  function dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* ignore */
    }
    setDismissed(true);
  }

  async function onInstall() {
    if (canPrompt) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') dismiss();
    } else if (isIOS) {
      setIosOpen(true);
    }
  }

  return (
    <>
      <div className="mb-4 flex animate-fade-in items-center gap-3 rounded-2xl border border-primary/25 bg-primary/8 p-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Download className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Pasang FinPlan</p>
          <p className="text-xs text-muted-foreground">
            Buka cepat dari layar utama, jalan offline.
          </p>
        </div>
        <Button size="sm" onClick={onInstall}>
          {isIOS ? 'Cara pasang' : 'Pasang'}
        </Button>
        <button
          type="button"
          aria-label="Tutup"
          onClick={dismiss}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <IosInstallModal open={iosOpen} onClose={() => setIosOpen(false)} />
    </>
  );
}
