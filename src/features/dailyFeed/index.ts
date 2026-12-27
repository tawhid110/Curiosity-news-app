export { fetchDailyFeedJson, runDailyFeedSync } from './api';
export type { FetchLike, RunDailyFeedSyncParams } from './api';
export { DailyFeedSettingsCard } from './components/DailyFeedSettingsCard';
export { PreprintBadge } from './components/PreprintBadge';
export { SyncBanner } from './components/SyncBanner';
export {
  DEFAULT_DAILY_FEED_URL,
  formatLastSynced,
  getFreshDailyFeedDiscoveries,
  mergeDailyFeedDiscoveries,
  resolveFeedUrl,
  shouldRunAutoSync,
  SYNC_INTERVAL_MS,
  validateAndPrepareDailyFeed,
} from './logic';
export type {
  DailyFeedFetchResult,
  DailyFeedSyncOutcome,
  DailyFeedSyncResult,
  DailyFeedValidationSummary,
} from './types';
