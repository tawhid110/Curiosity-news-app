import { Discovery } from '../../shared/types/domain';

export type DailyFeedSyncOutcome =
  | 'synced'
  | 'up-to-date'
  | 'offline'
  | 'skipped-throttled'
  | 'skipped-disabled'
  | 'invalid-feed'
  | 'network-error';

export interface DailyFeedValidationSummary {
  packName: string;
  feedVersion: string | null;
  totalSubmitted: number;
  validAdded: Discovery[];
  validUpdated: Discovery[];
  skippedInvalidCount: number;
  skippedProtectedCount: number;
  skippedDuplicateHashCount: number;
}

export interface DailyFeedSyncResult {
  outcome: DailyFeedSyncOutcome;
  addedCount: number;
  updatedCount: number;
  skippedInvalidCount: number;
  feedVersion: string | null;
  syncedAt: string | null;
  mergedImportedDiscoveries?: Discovery[];
}

export interface DailyFeedFetchResult {
  ok: boolean;
  offline: boolean;
  status?: number;
  payload?: unknown;
}
