import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from './usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-white dark:bg-[#151B24] text-[#171614] dark:text-[#F3F4F6] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Smartphone className="w-4 h-4" aria-hidden="true" />
        <span>{isIOS ? 'Install on iOS' : 'Install on Android'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <h3
                id="install-guide-title"
                className="font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6]"
              >
                {isIOS ? 'Install Curiosity on iOS' : 'Install Curiosity on Android'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#57534E] dark:text-[#9CA3AF] hover:bg-[#F1EDE4] dark:hover:bg-[#1C2430] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <ol className="mt-4 space-y-2.5 text-sm text-[#57534E] dark:text-[#9CA3AF] list-decimal pl-5 leading-relaxed">
              {isIOS ? (
                <>
                  <li>Open Curiosity in Safari on your iPhone or iPad.</li>
                  <li>Tap the Share icon at the bottom of the toolbar.</li>
                  <li>Choose Add to Home Screen for full offline reading.</li>
                </>
              ) : (
                <>
                  <li>Open this URL in Chrome on your Android phone.</li>
                  <li>Tap the browser menu (three dots) in the top-right corner.</li>
                  <li>Tap Install app or Add to Home screen to launch Curiosity standalone offline.</li>
                </>
              )}
            </ol>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-lg bg-[#171614] dark:bg-[#F3F4F6] text-[#F8F6F1] dark:text-[#0D1117] text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-6 left-4 z-40 flex items-center gap-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#171614] dark:bg-[#1C2430] px-3.5 py-2 text-xs font-medium text-[#F8F6F1] shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#60A5FA]" aria-hidden="true" />
      <span>Offline mode — local library ready</span>
    </div>
  );
};
