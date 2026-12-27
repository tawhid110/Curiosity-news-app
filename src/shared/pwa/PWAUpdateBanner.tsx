import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';

/**
 * Registers the Workbox service worker in prompt mode and surfaces a calm,
 * non-intrusive refresh banner when an updated version of Curiosity is ready.
 * Never wipes localStorage user data during update reloads.
 */
export const PWAUpdateBanner: React.FC = () => {
  const [updateReady, setUpdateReady] = useState(false);
  const updateSwRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    try {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          setUpdateReady(true);
        },
        onRegisterError(error) {
          console.error('[pwa:PWAUpdateBanner] Service worker registration error:', error);
        },
      });
      updateSwRef.current = updateSW;
    } catch (error) {
      console.error('[pwa:PWAUpdateBanner] registerSW unavailable:', error);
    }
  }, []);

  if (!updateReady) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-4 right-4 sm:right-auto z-50 max-w-md rounded-xl border border-[#1D4ED8]/40 bg-[#FFFFFF] dark:bg-[#151B24] p-4 shadow-lg flex items-center justify-between gap-3"
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
          Update Ready
        </p>
        <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] mt-0.5">
          A newer edition of Curiosity is cached. Refresh safely—your progress stays intact.
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => void updateSwRef.current?.(true)}
          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
        <button
          type="button"
          onClick={() => setUpdateReady(false)}
          aria-label="Dismiss update notification"
          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-[#57534E] dark:text-[#9CA3AF] cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
