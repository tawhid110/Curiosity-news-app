import { getLocalDateKey } from '../../shared/data/discoveries';
import { DailyFeedMeta, Discovery } from '../../shared/types/domain';
import { analyzeContentPack } from '../settings';
import { DailyFeedSyncResult, DailyFeedValidationSummary } from './types';

export const DEFAULT_DAILY_FEED_URL = `${import.meta.env?.BASE_URL ?? '/'}feeds/daily-discoveries.json`;
export const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours

export function resolveFeedUrl(customFeedUrl?: string): string {
  const trimmed = typeof customFeedUrl === 'string' ? customFeedUrl.trim() : '';
  if (!trimmed) return DEFAULT_DAILY_FEED_URL;
  if (trimmed.startsWith('/') && !trimmed.includes('..')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // Fall back to bundled static feed URL when custom URL is malformed
  }
  return DEFAULT_DAILY_FEED_URL;
}

export function shouldRunAutoSync(
  meta: DailyFeedMeta,
  nowMs: number = Date.now(),
  isOnline: boolean = typeof navigator !== 'undefined' ? navigator.onLine : true,
): boolean {
  if (!meta.autoSyncEnabled || !isOnline) {
    return false;
  }
  if (!meta.lastSyncedAt) {
    return true;
  }
  const lastMs = Date.parse(meta.lastSyncedAt);
  if (Number.isNaN(lastMs)) {
    return true;
  }
  return nowMs - lastMs >= SYNC_INTERVAL_MS;
}

/**
 * Validates a fetched daily discovery JSON pack using Curiosity's existing CMS validator.
 * Unlike manual pack imports, invalid individual entries are skipped rather than rejecting
 * the whole feed, and built-in + manually imported packs are strictly protected.
 */
export function validateAndPrepareDailyFeed(
  rawPayload: unknown,
  builtInDiscoveries: Discovery[],
  existingImported: Discovery[],
): DailyFeedValidationSummary {
  const analysis = analyzeContentPack(rawPayload, builtInDiscoveries, existingImported);

  const builtInIds = new Set(builtInDiscoveries.map((d) => d.id));
  const existingById = new Map(existingImported.map((d) => [d.id, d]));

  const existingSourceHashes = new Set<string>();
  for (const item of builtInDiscoveries) {
    if (item.canonicalSourceHash) existingSourceHashes.add(item.canonicalSourceHash);
  }
  for (const item of existingImported) {
    if (item.canonicalSourceHash) existingSourceHashes.add(item.canonicalSourceHash);
  }

  const candidates = [...analysis.newDiscoveries, ...analysis.updatedDiscoveries];
  const invalidEntryCount = Math.max(0, analysis.totalSubmitted - candidates.length);

  const validAdded: Discovery[] = [];
  const validUpdated: Discovery[] = [];
  const acceptedHashes = new Set<string>();
  let skippedProtectedCount = analysis.skippedBuiltInIds.length;
  let skippedDuplicateHashCount = 0;

  for (const item of candidates) {
    if (builtInIds.has(item.id)) {
      skippedProtectedCount += 1;
      continue;
    }

    const existing = existingById.get(item.id);
    if (existing && existing.origin !== 'daily-feed') {
      // Never overwrite manually imported content packs
      skippedProtectedCount += 1;
      continue;
    }

    const hash = item.canonicalSourceHash?.trim();
    if (hash) {
      const sameIdHashMatch = existing?.canonicalSourceHash === hash;
      if ((!sameIdHashMatch && existingSourceHashes.has(hash)) || acceptedHashes.has(hash)) {
        skippedDuplicateHashCount += 1;
        continue;
      }
      acceptedHashes.add(hash);
    }

    const stamped: Discovery = {
      ...item,
      origin: 'daily-feed',
      discoveredDate: item.discoveredDate ?? item.createdAt ?? getLocalDateKey(),
      sourceType: item.sourceType ?? 'editorial',
    };

    if (existing) {
      validUpdated.push(stamped);
    } else {
      validAdded.push(stamped);
    }
  }

  const rootFailed = analysis.totalSubmitted === 0;
  return {
    packName: analysis.packName,
    feedVersion: rootFailed ? null : analysis.version,
    totalSubmitted: analysis.totalSubmitted,
    validAdded,
    validUpdated,
    skippedInvalidCount: Math.max(0, invalidEntryCount - analysis.skippedBuiltInIds.length),
    skippedProtectedCount,
    skippedDuplicateHashCount,
  };
}

/**
 * Safely merges validated daily-feed discoveries into existing imported discoveries
 * without ever mutating built-in IDs or manually imported packs.
 */
export function mergeDailyFeedDiscoveries(
  builtInDiscoveries: Discovery[],
  existingImported: Discovery[],
  rawPayload: unknown,
  nowIso: string = new Date().toISOString(),
): DailyFeedSyncResult {
  const summary = validateAndPrepareDailyFeed(rawPayload, builtInDiscoveries, existingImported);

  if (summary.totalSubmitted === 0) {
    return {
      outcome: 'invalid-feed',
      addedCount: 0,
      updatedCount: 0,
      skippedInvalidCount: 0,
      feedVersion: null,
      syncedAt: null,
    };
  }

  const map = new Map(existingImported.map((d) => [d.id, d]));
  let realUpdatedCount = 0;

  for (const item of summary.validUpdated) {
    const prev = map.get(item.id);
    if (prev && JSON.stringify(prev) !== JSON.stringify(item)) {
      realUpdatedCount += 1;
    }
    map.set(item.id, item);
  }

  // Place newly discovered feed articles ahead of older daily-feed entries
  const existingValues = Array.from(map.values());
  const merged = [...summary.validAdded, ...existingValues];

  return {
    outcome: summary.validAdded.length > 0 || realUpdatedCount > 0 ? 'synced' : 'up-to-date',
    addedCount: summary.validAdded.length,
    updatedCount: realUpdatedCount,
    skippedInvalidCount: summary.skippedInvalidCount,
    feedVersion: summary.feedVersion,
    syncedAt: nowIso,
    mergedImportedDiscoveries: merged,
  };
}

export function getFreshDailyFeedDiscoveries(
  discoveries: Discovery[],
  limit = 4,
): Discovery[] {
  return discoveries
    .filter((d) => d.origin === 'daily-feed')
    .sort((a, b) => {
      const dateA = a.discoveredDate ?? a.createdAt;
      const dateB = b.discoveredDate ?? b.createdAt;
      return dateB.localeCompare(dateA);
    })
    .slice(0, limit);
}

export function formatLastSynced(iso: string | null): string {
  if (!iso) return 'Not synced yet';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Not synced yet';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsed);
}
