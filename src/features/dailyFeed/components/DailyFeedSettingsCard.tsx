import React, { useState } from 'react';
import { ChevronDown, ChevronUp, RefreshCw, Rss } from 'lucide-react';
import { DailyFeedMeta } from '../../../shared/types/domain';
import { DEFAULT_DAILY_FEED_URL, formatLastSynced } from '../logic';

interface DailyFeedSettingsCardProps {
  meta: DailyFeedMeta;
  dailyFeedCount: number;
  isSyncing: boolean;
  onToggleAutoSync: (enabled: boolean) => void;
  onUpdateCustomFeedUrl: (url?: string) => void;
  onCheckNow: () => Promise<string>;
  onStatusNotice: (message: string) => void;
}

export const DailyFeedSettingsCard: React.FC<DailyFeedSettingsCardProps> = ({
  meta,
  dailyFeedCount,
  isSyncing,
  onToggleAutoSync,
  onUpdateCustomFeedUrl,
  onCheckNow,
  onStatusNotice,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [urlDraft, setUrlDraft] = useState(meta.customFeedUrl ?? '');

  const handleCheck = async () => {
    const message = await onCheckNow();
    onStatusNotice(message);
  };

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      onUpdateCustomFeedUrl(undefined);
      onStatusNotice('Restored default Curiosity daily feed URL.');
      return;
    }
    const validRelative = trimmed.startsWith('/') && !trimmed.includes('..');
    let validHttps = false;
    try {
      validHttps = new URL(trimmed).protocol === 'https:';
    } catch {
      validHttps = false;
    }
    if (!validRelative && !validHttps) {
      onStatusNotice('Feed URL must be an https:// URL or root-relative path starting with /.');
      return;
    }
    onUpdateCustomFeedUrl(trimmed);
    onStatusNotice('Custom daily feed URL saved locally.');
  };

  return (
    <section className="p-5 sm:p-6 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6] flex items-center gap-2">
            <Rss className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
            <span>Auto-Sync Daily Discoveries</span>
          </h2>
          <p className="mt-1 text-xs text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">
            Checks Curiosity’s static JSON science feed at most once every 6 hours while online and
            saves verified discoveries for offline reading.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={meta.autoSyncEnabled}
          aria-label="Auto-Sync Daily Discoveries"
          onClick={() => {
            const next = !meta.autoSyncEnabled;
            onToggleAutoSync(next);
            onStatusNotice(
              next
                ? 'Auto-Sync Daily Discoveries enabled.'
                : 'Auto-Sync paused. You can still check manually anytime.',
            );
          }}
          className={`min-h-[44px] px-4 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            meta.autoSyncEnabled
              ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
              : 'border border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117] text-[#171614] dark:text-[#F3F4F6]'
          }`}
        >
          {meta.autoSyncEnabled ? 'Enabled' : 'Off'}
        </button>
      </div>

      <div className="pt-3.5 border-t border-[#E4DED2] dark:border-[#273140] flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#57534E] dark:text-[#9CA3AF] space-y-0.5">
          <p>
            Last synced:{' '}
            <span className="font-mono text-[#171614] dark:text-[#F3F4F6]">
              {formatLastSynced(meta.lastSyncedAt)}
            </span>
          </p>
          <p className="font-mono tabular-nums">
            {dailyFeedCount} daily-feed {dailyFeedCount === 1 ? 'article' : 'articles'} cached
            {meta.lastFeedVersion ? ` · v${meta.lastFeedVersion}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleCheck()}
          disabled={isSyncing}
          className="min-h-[44px] px-4 py-2 rounded-lg border border-[#1D4ED8]/40 bg-[#F8F6F1] dark:bg-[#0D1117] text-xs font-medium text-[#1D4ED8] dark:text-[#93C5FD] hover:bg-[#1D4ED8]/10 disabled:opacity-60 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{isSyncing ? 'Checking…' : 'Check Now'}</span>
        </button>
      </div>

      <div>
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          aria-expanded={showAdvanced}
          className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] dark:text-[#9CA3AF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] cursor-pointer"
        >
          <span>Custom Feed URL (Optional)</span>
          {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {showAdvanced && (
          <form onSubmit={handleSaveUrl} className="mt-2.5 flex flex-col sm:flex-row gap-2">
            <label htmlFor="custom-feed-url" className="sr-only">
              Custom static JSON feed URL
            </label>
            <input
              id="custom-feed-url"
              type="text"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder={DEFAULT_DAILY_FEED_URL}
              className="flex-1 min-h-[42px] px-3 py-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117] text-xs font-mono text-[#171614] dark:text-[#F3F4F6]"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 py-2 rounded-lg bg-[#171614] dark:bg-[#F3F4F6] text-[#F8F6F1] dark:text-[#0D1117] text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              Save URL
            </button>
          </form>
        )}
      </div>
    </section>
  );
};
