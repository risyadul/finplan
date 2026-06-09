import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

/** True when the app is already running as an installed PWA. */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mq = window.matchMedia?.('(display-mode: standalone)').matches === true;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return mq || iosStandalone;
}

/** True on iPhone/iPad (incl. iPadOS that masquerades as macOS). */
export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const iPhone = /iPhone|iPad|iPod/.test(ua);
  const iPadOS =
    /Macintosh/.test(ua) && typeof document !== 'undefined' && 'ontouchend' in document;
  return iPhone || iPadOS;
}

export interface InstallState {
  installed: boolean;
  /** Android/desktop Chrome native install prompt is ready. */
  canPrompt: boolean;
  /** iOS and not yet installed — needs the manual Add-to-Home-Screen flow. */
  isIOS: boolean;
  /** Whether to surface any install affordance. */
  canOffer: boolean;
  promptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

export function useInstallPrompt(): InstallState {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean>(isStandalone());

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const ios = isIOSDevice() && !installed;
  const canPrompt = !!deferred && !installed;

  async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
    if (!deferred) return 'unavailable';
    await deferred.prompt();
    const choice = await deferred.userChoice;
    setDeferred(null);
    return choice.outcome;
  }

  return {
    installed,
    canPrompt,
    isIOS: ios,
    canOffer: !installed && (canPrompt || ios),
    promptInstall,
  };
}
