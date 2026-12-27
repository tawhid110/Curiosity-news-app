import React from 'react';
import { Sparkles, X } from 'lucide-react';

interface SyncBannerProps {
  addedCount: number;
  onDismiss: () => void;
  onJumpToFresh?: () => void;
}

export const SyncBanner: React.FC<SyncBannerProps> = ({
  addedCount,
  onDismiss,
  onJumpToFresh,
}) => {
  if (addedCount <= 0) return null;

  const label =
    addedCount === 1
      ? '1 new discovery added today'
      : `${addedCount} new discoveries added today`;

  return (
    <div
      role="status"
      className="flex items-center justify-between gap-3 rounded-xl border border-[#1D4ED8]/30 dark:border-[#3B82F6]/35 bg-[#FFFFFF] dark:bg-[#151B24] px-4 py-3 text-sm"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Sparkles
          className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
          aria-hidden="true"
        />
        <p className="text-xs sm:text-sm text-[#171614] dark:text-[#F3F4F6] truncate">
          <span className="font-semibold">{label}</span>
          <span className="hidden sm:inline text-[#57534E] dark:text-[#9CA3AF]">
            {' · '}Fresh science dispatches are ready to read offline.
          </span>
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onJumpToFresh && (
          <button
            type="button"
            onClick={onJumpToFresh}
            className="min-h-[36px] px-2.5 rounded-md text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap cursor-pointer"
          >
            View
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss new discoveries banner"
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-[#57534E] hover:text-[#171614] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6] cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
