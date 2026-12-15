import { useEffect, useState } from 'react';
import { Check, Copy, Download, Share2, Smartphone, WifiOff, X } from 'lucide-react';
import { downloadDataUrl } from '../utils/calendarAndShare';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        title="Instalar Tenkai Radar como app"
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#9333EA]/50 bg-[#7C3AED]/15 text-xs font-semibold text-[#E9D5FF] transition-colors hover:bg-[#7C3AED] hover:text-white whitespace-nowrap ${
          compact ? 'h-9 px-2.5' : 'min-h-[42px] px-3.5'
        }`}
      >
        <Smartphone className="h-3.5 w-3.5 shrink-0" />
        <span>Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="Instalar en iPhone o iPad"
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#27272A] bg-[#141519] text-xs font-semibold text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white whitespace-nowrap ${
            compact ? 'h-9 px-2.5' : 'min-h-[42px] px-3.5'
          }`}
        >
          <Smartphone className="h-3.5 w-3.5 shrink-0 text-[#C084FC]" />
          <span>Instalar iOS</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Instalar Tenkai Radar en iOS"
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[#27272A] bg-[#141519] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-base font-bold text-white">
                  Instalar en iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar instrucciones"
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-[#23252B] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-xs sm:text-sm text-zinc-300">
                <li>1. Toca el botón <strong>Compartir</strong> en la barra inferior de Safari.</li>
                <li>2. Desliza y elige <strong>Añadir a pantalla de inicio</strong>.</li>
                <li>3. Usa Tenkai Radar offline con tus listas y caché guardados.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[42px] rounded-xl bg-[#7C3AED] text-xs font-semibold text-white hover:bg-[#9333EA]"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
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
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-[#141519]/95 px-3.5 py-2 text-xs font-semibold text-amber-300 shadow-xl backdrop-blur-md"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
      <span>Modo sin conexión · Usando datos en caché</span>
    </div>
  );
}

interface SharePreviewModalProps {
  isOpen: boolean;
  title: string;
  imageDataUrl: string | null;
  filename: string;
  shareUrl?: string;
  shareText?: string;
  onClose: () => void;
}

export function SharePreviewModal({
  isOpen,
  title,
  imageDataUrl,
  filename,
  shareUrl,
  shareText,
  onClose,
}: SharePreviewModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen || !imageDataUrl) return null;

  const handleCopyLink = async () => {
    const url = shareUrl || window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) {
      downloadDataUrl(imageDataUrl, filename);
      return;
    }
    try {
      const res = await fetch(imageDataUrl);
      const blob = await res.blob();
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title,
          text: shareText || title,
          files: [file],
        });
      } else {
        await navigator.share({
          title,
          text: shareText || title,
          url: shareUrl || window.location.href,
        });
      }
    } catch {
      // Cancelled share
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-[#27272A] bg-[#141519] p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-base sm:text-lg font-bold text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista previa"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-[#23252B] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#08080A]">
          <img
            src={imageDataUrl}
            alt={title}
            className="max-h-[58vh] w-full object-contain"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#27272A] bg-[#08080A] px-4 text-xs font-semibold text-zinc-200 hover:border-[#9333EA] hover:text-white"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Enlace copiado' : 'Copiar enlace'}</span>
          </button>

          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#27272A] bg-[#23252B] px-4 text-xs font-semibold text-white hover:bg-[#2c2f37]"
            >
              <Share2 className="h-4 w-4 text-[#C084FC]" />
              <span>Compartir</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => downloadDataUrl(imageDataUrl, filename)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#7C3AED] px-5 text-xs font-semibold text-white hover:bg-[#9333EA]"
          >
            <Download className="h-4 w-4" />
            <span>Descargar imagen PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
}
