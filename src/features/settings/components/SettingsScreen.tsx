import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  ChevronDown,
  ChevronUp,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
} from 'lucide-react';
import { PWAInstallButton } from '../../../shared/pwa/PWAInstallButton';
import { clearCachedVisualsAndSw } from '../../../shared/storage/repository';
import {
  DailyFeedMeta,
  Discovery,
  PersistedUserState,
  TextSize,
  ThemeMode,
  UserPreferences,
} from '../../../shared/types/domain';
import { DailyFeedSettingsCard } from '../../dailyFeed';
import { ContentPackManager } from './ContentPackManager';

interface SettingsScreenProps {
  userState: PersistedUserState;
  totalDiscoveryCount: number;
  isSyncingDailyFeed: boolean;
  onBack: () => void;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onUpdateDailyFeedSettings: (patch: Partial<DailyFeedMeta>) => void;
  onCheckForNewDiscoveries: () => Promise<string>;
  onClearReadingHistory: () => void;
  onResetPersonalization: () => void;
  onReplayOnboarding: () => void;
  onImportDiscoveries: (discoveries: Discovery[]) => { added: number; updated: number };
  onClearImportedDiscoveries: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  userState,
  totalDiscoveryCount,
  isSyncingDailyFeed,
  onBack,
  onUpdatePreferences,
  onUpdateDailyFeedSettings,
  onCheckForNewDiscoveries,
  onClearReadingHistory,
  onResetPersonalization,
  onReplayOnboarding,
  onImportDiscoveries,
  onClearImportedDiscoveries,
}) => {
  const { preferences, personalization, dailyFeed } = userState;
  const dailyFeedCount = userState.importedDiscoveries.filter((d) => d.origin === 'daily-feed').length;
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [openSection, setOpenSection] = useState<'about' | 'privacy' | 'licenses' | 'release' | null>(null);

  const showNotice = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 4500);
  };

  const handleToggleReminder = async () => {
    const nextEnabled = !preferences.dailyReminderEnabled;
    if (nextEnabled && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        try {
          const permission = await Notification.requestPermission();
          if (permission !== 'granted') {
            onUpdatePreferences({ dailyReminderEnabled: false });
            showNotice('Browser notifications were not granted. Curiosity remains fully functional without reminders.');
            return;
          }
        } catch (error) {
          console.error('[settings:handleToggleReminder] Notification permission failed:', error);
        }
      } else if (Notification.permission === 'denied') {
        showNotice('Notifications are blocked in your browser settings. Preference saved locally.');
      }
    }
    onUpdatePreferences({ dailyReminderEnabled: nextEnabled });
    showNotice(
      nextEnabled
        ? `Daily discovery reminder enabled for ${preferences.reminderTime}.`
        : 'Daily reminders paused.',
    );
  };

  const handleClearCache = async () => {
    await clearCachedVisualsAndSw();
    showNotice('Offline cache cleared. Bookmarks, XP, quiz history, and core library remain intact.');
  };

  const toggleDisclosure = (key: 'about' | 'privacy' | 'licenses' | 'release') => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  return (
    <div className="max-w-3xl mx-auto space-y-7 pb-12">
      <header className="border-b border-[#E4DED2] dark:border-[#273140] pb-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Profile"
            className="min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center rounded-lg border border-[#E4DED2] dark:border-[#273140] text-[#57534E] dark:text-[#9CA3AF] hover:text-[#171614] dark:hover:text-[#F3F4F6] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              Settings
            </h1>
            <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] truncate">
              Appearance, reading comfort, content packs, and privacy
            </p>
          </div>
        </div>
        <PWAInstallButton compact />
      </header>

      {statusMessage && (
        <div
          role="status"
          className="px-4 py-3 rounded-lg border border-[#1D4ED8]/30 bg-[#1D4ED8]/10 text-sm font-medium text-[#1D4ED8] dark:text-[#93C5FD]"
        >
          {statusMessage}
        </div>
      )}

      {/* Appearance & Reading Comfort */}
      <section className="p-5 sm:p-6 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] space-y-6">
        <h2 className="font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
          Appearance & Reading
        </h2>

        <div>
          <p className="text-sm font-medium text-[#171614] dark:text-[#F3F4F6] mb-2.5">Theme</p>
          <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Color theme">
            {(
              [
                { id: 'light', label: 'Light', Icon: Sun },
                { id: 'dark', label: 'Dark', Icon: Moon },
                { id: 'system', label: 'System', Icon: Monitor },
              ] as { id: ThemeMode; label: string; Icon: React.FC<{ className?: string }> }[]
            ).map(({ id, label, Icon }) => {
              const active = preferences.theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onUpdatePreferences({ theme: id })}
                  className={`min-h-[46px] px-3 py-2.5 rounded-lg border text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                      : 'border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117] text-[#171614] dark:text-[#F3F4F6] hover:border-[#1D4ED8]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-[#E4DED2] dark:border-[#273140]">
          <p className="text-sm font-medium text-[#171614] dark:text-[#F3F4F6] mb-2.5">
            Article Text Size
          </p>
          <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Article text size">
            {(
              [
                { id: 'small', label: 'Small' },
                { id: 'medium', label: 'Medium' },
                { id: 'large', label: 'Large' },
              ] as { id: TextSize; label: string }[]
            ).map(({ id, label }) => {
              const active = preferences.textSize === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onUpdatePreferences({ textSize: id })}
                  className={`min-h-[44px] px-3 py-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-[#171614] dark:border-[#F3F4F6] bg-[#171614] dark:bg-[#F3F4F6] text-[#F8F6F1] dark:text-[#0D1117]'
                      : 'border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117] text-[#171614] dark:text-[#F3F4F6]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-[#E4DED2] dark:border-[#273140] flex flex-wrap items-center justify-between gap-4">
          <div>
            <label
              htmlFor="daily-goal-select"
              className="text-sm font-medium text-[#171614] dark:text-[#F3F4F6]"
            >
              Daily Reading Goal
            </label>
            <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
              Target discoveries per day on your Home progress meter.
            </p>
          </div>
          <select
            id="daily-goal-select"
            value={preferences.dailyGoalArticles}
            onChange={(e) => onUpdatePreferences({ dailyGoalArticles: Number(e.target.value) })}
            className="min-h-[44px] px-3 py-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117] text-sm font-mono tabular-nums text-[#171614] dark:text-[#F3F4F6]"
          >
            <option value={1}>1 article / day</option>
            <option value={2}>2 articles / day</option>
            <option value={3}>3 articles / day</option>
            <option value={5}>5 articles / day</option>
          </select>
        </div>
      </section>

      {/* Daily Reminders */}
      <section className="p-5 sm:p-6 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>Daily Discovery Reminder</span>
            </h2>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">
              Optional local reminder for today’s featured science article. Works without requiring permissions.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.dailyReminderEnabled}
            onClick={() => void handleToggleReminder()}
            className={`min-h-[44px] px-4 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              preferences.dailyReminderEnabled
                ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                : 'border border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117] text-[#171614] dark:text-[#F3F4F6]'
            }`}
          >
            {preferences.dailyReminderEnabled ? 'Enabled' : 'Off'}
          </button>
        </div>

        {preferences.dailyReminderEnabled && (
          <div className="pt-3 border-t border-[#E4DED2] dark:border-[#273140] flex items-center justify-between gap-4">
            <label htmlFor="reminder-time" className="text-sm text-[#171614] dark:text-[#F3F4F6]">
              Preferred reminder time
            </label>
            <input
              id="reminder-time"
              type="time"
              value={preferences.reminderTime}
              onChange={(e) => onUpdatePreferences({ reminderTime: e.target.value })}
              className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117] font-mono text-sm text-[#171614] dark:text-[#F3F4F6]"
            />
          </div>
        )}
      </section>

      {/* Daily Discovery Feed Auto-Sync */}
      <DailyFeedSettingsCard
        meta={dailyFeed}
        dailyFeedCount={dailyFeedCount}
        isSyncing={isSyncingDailyFeed}
        onToggleAutoSync={(enabled) => onUpdateDailyFeedSettings({ autoSyncEnabled: enabled })}
        onUpdateCustomFeedUrl={(customFeedUrl) => onUpdateDailyFeedSettings({ customFeedUrl })}
        onCheckNow={onCheckForNewDiscoveries}
        onStatusNotice={showNotice}
      />

      {/* Content Pack CMS & Storage Controls */}
      <section className="p-5 sm:p-6 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] space-y-5">
        <ContentPackManager
          importedDiscoveries={userState.importedDiscoveries}
          totalDiscoveryCount={totalDiscoveryCount}
          onCommitImport={onImportDiscoveries}
          onClearImported={onClearImportedDiscoveries}
          onStatusNotice={showNotice}
        />

        <div className="pt-5 border-t border-[#E4DED2] dark:border-[#273140] space-y-3">
          <p className="text-xs font-semibold text-[#57534E] dark:text-[#9CA3AF]">
            Personalization & Local Data Controls
          </p>
          <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
            Selected interests:{' '}
            <span className="font-mono text-[#171614] dark:text-[#F3F4F6]">
              {personalization.selectedInterests.length > 0
                ? personalization.selectedInterests.join(', ')
                : 'Balanced across all 8 fields'}
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onResetPersonalization();
                showNotice('Personalization signals reset. Bookmarks, collections, and XP remain intact.');
              }}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] text-xs font-medium text-[#171614] dark:text-[#F3F4F6] hover:border-[#1D4ED8] inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset Personalization</span>
            </button>

            <button
              type="button"
              onClick={onReplayOnboarding}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] text-xs font-medium text-[#171614] dark:text-[#F3F4F6] hover:border-[#1D4ED8] cursor-pointer"
            >
              Edit Science Interests
            </button>

            {!confirmClearHistory ? (
              <button
                type="button"
                onClick={() => setConfirmClearHistory(true)}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] text-xs font-medium text-[#171614] dark:text-[#F3F4F6] hover:border-rose-700 inline-flex items-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Clear Reading History</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-lg border border-rose-700/40 bg-rose-50 dark:bg-rose-950/30">
                <span className="text-xs text-rose-800 dark:text-rose-300 font-medium px-1">
                  Erase reading history? (Bookmarks & XP stay safe)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearReadingHistory();
                    setConfirmClearHistory(false);
                    showNotice('Reading history cleared. Bookmarks and XP preserved.');
                  }}
                  className="min-h-[38px] px-3 rounded-md bg-rose-700 text-white text-xs font-medium cursor-pointer"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearHistory(false)}
                  className="min-h-[38px] px-3 rounded-md text-xs font-medium text-[#171614] dark:text-[#F3F4F6] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleClearCache()}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] text-xs font-medium text-[#171614] dark:text-[#F3F4F6] hover:border-[#1D4ED8] cursor-pointer"
            >
              Clear Offline Cache
            </button>
          </div>
        </div>
      </section>

      {/* About, Privacy, Licenses, and Android Packaging Strategy */}
      <section className="rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] divide-y divide-[#E4DED2] dark:divide-[#273140]">
        {[
          {
            key: 'about' as const,
            title: 'About Curiosity',
            body: (
              <div className="space-y-2 text-xs text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">
                <p>
                  <strong className="text-[#171614] dark:text-[#F3F4F6]">Curiosity</strong> is an
                  offline-first daily science magazine and discovery library featuring 72 curated articles
                  and 360 original quiz questions—built to work without accounts, subscriptions, or trackers.
                </p>
                <p className="font-mono tabular-nums">
                  Version 2.0.0 (Build 200) · Package ID: app.curiosity.science
                </p>
              </div>
            ),
          },
          {
            key: 'privacy' as const,
            title: 'Privacy Policy & Data Safety',
            body: (
              <div className="space-y-2 text-xs text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">
                <p>
                  Curiosity stores bookmarks, reading progress, quiz history, collections, interests, and
                  preferences exclusively in local on-device storage.
                </p>
                <p>
                  No personal account is required. No advertising SDKs, behavioral analytics, or third-party
                  tracking beacons are included. External reference links open only when explicitly tapped.
                </p>
              </div>
            ),
          },
          {
            key: 'licenses' as const,
            title: 'Open-Source Licenses',
            body: (
              <ul className="space-y-1.5 text-xs text-[#57534E] dark:text-[#9CA3AF] list-disc pl-4">
                <li>React & React DOM — MIT License (Meta Platforms, Inc.)</li>
                <li>Tailwind CSS — MIT License (Tailwind Labs, Inc.)</li>
                <li>Lucide React Icons — ISC License (Lucide Contributors)</li>
                <li>Vite & vite-plugin-pwa (Workbox) — MIT / Apache-2.0 Licenses</li>
              </ul>
            ),
          },
          {
            key: 'release' as const,
            title: 'Android Packaging Strategy (TWA vs. Capacitor)',
            body: (
              <ul className="space-y-1.5 text-xs text-[#57534E] dark:text-[#9CA3AF] list-disc pl-4 leading-relaxed">
                <li>
                  <strong className="text-[#171614] dark:text-[#F3F4F6]">Recommended: Trusted Web Activity (TWA via Bubblewrap)</strong> — smallest AAB footprint (~1–2 MB), automatic web updates via Service Worker, full Chrome rendering performance, and zero native plugin overhead. Template provided in <code className="font-mono">android-twa/twa-manifest.template.json</code>.
                </li>
                <li>
                  <strong className="text-[#171614] dark:text-[#F3F4F6]">Alternative: Capacitor</strong> — choose if future releases add native Android widgets, WorkManager scheduled notifications, or Play Billing.
                </li>
                <li>
                  <strong className="text-[#171614] dark:text-[#F3F4F6]">Release steps before Google Play upload</strong>: deploy over HTTPS, publish <code className="font-mono">/.well-known/assetlinks.json</code> with signing SHA-256 fingerprint, build signed AAB targeting Android API 35+, and declare "No data collected" in Play Data Safety.
                </li>
              </ul>
            ),
          },
        ].map((item) => {
          const isOpen = openSection === item.key;
          return (
            <div key={item.key}>
              <button
                type="button"
                onClick={() => toggleDisclosure(item.key)}
                aria-expanded={isOpen}
                className="w-full min-h-[52px] px-5 sm:px-6 py-4 flex items-center justify-between text-left text-sm font-medium text-[#171614] dark:text-[#F3F4F6] hover:bg-[#F8F6F1]/70 dark:hover:bg-[#1C2430]/50 transition-colors cursor-pointer"
              >
                <span>{item.title}</span>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#57534E]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#57534E]" aria-hidden="true" />
                )}
              </button>
              {isOpen && <div className="px-5 sm:px-6 pb-5">{item.body}</div>}
            </div>
          );
        })}
      </section>
    </div>
  );
};
