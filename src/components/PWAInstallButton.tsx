import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'full' }> = ({
  variant = 'compact',
}) => {
  const { t } = useApp();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'full'
            ? 'w-full h-10 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity'
            : 'h-9 px-3 rounded-lg border border-[#10B981]/50 bg-[#059669]/10 text-[#059669] dark:text-[#10B981] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#059669]/20 transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-3.5 h-3.5" />
        <span>{t.pwa.installApp}</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={
          variant === 'full'
            ? 'w-full h-10 rounded-lg border border-[#DDE5E0] dark:border-white/12 text-[#0B1310] dark:text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:border-[#10B981] transition-colors'
            : 'h-9 px-3 rounded-lg border border-[#DDE5E0] dark:border-white/12 text-[#0B1310] dark:text-white text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#10B981] transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Smartphone className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
        <span>{isIOS ? t.pwa.installIos : t.pwa.installApp}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#059669] dark:text-[#10B981]">
                <Smartphone className="w-5 h-5" />
                <h3 className="font-display text-base font-bold text-[#0B1310] dark:text-white">
                  {t.pwa.guideTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={t.product.cancel}
                className="p-1.5 rounded-lg text-[#52605A] dark:text-[#9CA3AF] hover:text-[#0B1310] dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-sm text-[#3A4641] dark:text-[#D1D5DB] space-y-2.5 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-bold text-[#10B981] mt-0.5">01</span>
                  <span className="inline-flex flex-wrap items-center gap-1">
                    {t.pwa.iosStep1} <Share className="w-3.5 h-3.5 text-[#10B981] inline" />
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-bold text-[#10B981] mt-0.5">02</span>
                  <span>{t.pwa.iosStep2}</span>
                </li>
              </ol>
            ) : (
              <ol className="text-sm text-[#3A4641] dark:text-[#D1D5DB] space-y-2.5 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-bold text-[#10B981] mt-0.5">01</span>
                  <span>{t.pwa.browserStep1}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-bold text-[#10B981] mt-0.5">02</span>
                  <span>{t.pwa.browserStep2}</span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full h-10 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useApp();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#FACC15] text-[#080D0B] px-3.5 py-2 text-xs font-semibold shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>{t.pwa.offlineBanner}</span>
    </div>
  );
};
