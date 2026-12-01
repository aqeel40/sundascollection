import { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Smartphone, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const SHARED_APP_URL = 'https://ais-pre-qr7myqofm4sb5p6a36lkyw-750899299673.europe-west2.run.app';

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  const isIOS =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(window as unknown as { MSStream?: unknown }).MSStream;

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const promptInstall = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      setIsInstalled(true);
    }
    return outcome;
  };

  return {
    canNativeInstall: Boolean(deferredPrompt) && !isInstalled,
    isInstalled,
    isIOS,
    promptInstall,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-4 z-50 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#7A352A] text-white text-xs font-medium shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline mode — browsing cached catalog</span>
    </div>
  );
}

interface PWAInstallButtonProps {
  onOpenMobileGuide: () => void;
  variant?: 'header' | 'card';
}

export function PWAInstallButton({
  onOpenMobileGuide,
  variant = 'header',
}: PWAInstallButtonProps) {
  const { canNativeInstall, isInstalled, promptInstall } = usePWAInstall();

  const handleClick = async () => {
    if (canNativeInstall) {
      const outcome = await promptInstall();
      if (outcome === 'unavailable') {
        onOpenMobileGuide();
      }
      return;
    }
    onOpenMobileGuide();
  };

  if (variant === 'header') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label="Mobile App & Install"
        title={isInstalled ? 'Installed as Mobile App' : 'Install Mobile App or get Android APK guide'}
        className="hidden lg:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#FAF9F7] border border-[#ECE7DF] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Smartphone className="w-3.5 h-3.5 text-[#9A7445]" />
        <span>{isInstalled ? 'App Ready' : 'Get App'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] transition-colors whitespace-nowrap cursor-pointer"
    >
      <Download className="w-3.5 h-3.5" />
      <span>{canNativeInstall ? 'Install App Now' : 'Mobile Install & APK Guide'}</span>
    </button>
  );
}

interface AndroidApkModalProps {
  open: boolean;
  onClose: () => void;
}

export function AndroidApkModal({ open, onClose }: AndroidApkModalProps) {
  const { canNativeInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const liveUrl =
    typeof window !== 'undefined' && !window.location.hostname.includes('localhost')
      ? window.location.origin
      : SHARED_APP_URL;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(SHARED_APP_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile App & Android APK Guide"
    >
      <div className="bg-white rounded-3xl border border-[#EFEAE2] max-w-lg w-full p-6 space-y-5 shadow-xl max-h-[88vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
              MOBILE &amp; ANDROID APK
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#1C1917]">
              Run Sundas Collection .com on Mobile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close mobile app modal"
            className="w-9 h-9 rounded-full bg-[#FAF7F2] flex items-center justify-center text-[#1C1917] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EFEAE2] space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-[#1C1917]">
              1. Install Directly on Phone (PWA)
            </span>
            {isInstalled && (
              <span className="text-[11px] font-medium text-[#2E6A47]">Installed</span>
            )}
          </div>
          <p className="text-xs text-[#5C564F] leading-relaxed">
            This storefront is a configured Progressive Web App with offline caching and standalone
            full-screen launch.
          </p>
          {canNativeInstall ? (
            <button
              type="button"
              onClick={() => {
                void promptInstall();
              }}
              className="w-full h-10 rounded-full bg-[#1C1917] text-white text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install App to Device</span>
            </button>
          ) : (
            <p className="text-xs text-[#6B655E]">
              {isIOS
                ? 'On iPhone/iPad Safari: tap Share → Add to Home Screen.'
                : 'On Android Chrome: open the Shared App URL below and tap ⋮ → Install App / Add to Home Screen.'}
            </p>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EFEAE2] space-y-3">
          <p className="text-sm font-medium text-[#1C1917]">
            2. Generate an Android .APK File
          </p>
          <p className="text-xs text-[#5C564F] leading-relaxed">
            Because this cloud workspace builds web bundles rather than native Gradle binaries, you
            can wrap your live PWA URL into a signed Android <code className="font-mono">.apk</code>{' '}
            in under 2 minutes:
          </p>
          <ol className="text-xs text-[#5C564F] space-y-1.5 list-decimal pl-4">
            <li>Copy your Shared App URL below (publicly hosted HTTPS URL).</li>
            <li>
              Paste it into <strong>pwabuilder.com</strong> → select <strong>Package for Stores</strong> →{' '}
              <strong>Android (Trusted Web Activity)</strong> to download the <code className="font-mono">.apk</code>.
            </li>
            <li>
              Or bundle locally with Capacitor (<code className="font-mono">npx cap add android</code>{' '}
              after <code className="font-mono">npm run build</code>).
            </li>
          </ol>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              readOnly
              value={SHARED_APP_URL}
              aria-label="Shared App URL for APK packaging"
              className="flex-1 h-9 px-3 rounded-xl bg-white border border-[#E5DDD1] text-[11px] text-[#1C1917] font-mono"
            />
            <button
              type="button"
              onClick={handleCopyUrl}
              className="h-9 px-3 rounded-xl bg-[#1C1917] text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#78716C] pt-1">
            <span>Manifest: {liveUrl}/manifest.webmanifest</span>
            <a
              href="https://www.pwabuilder.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#9A7445] hover:underline"
            >
              <span>Open PWABuilder</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
