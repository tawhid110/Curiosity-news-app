import { DailyFeedMeta, Discovery } from '../../shared/types/domain';
import {
  mergeDailyFeedDiscoveries,
  resolveFeedUrl,
  shouldRunAutoSync,
} from './logic';
import { DailyFeedFetchResult, DailyFeedSyncResult } from './types';

export type FetchLike = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

function detectBrowserOnline(): boolean {
  if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
    return navigator.onLine;
  }
  return true;
}

/**
 * Fetches the static daily discoveries JSON pack with `cache: 'no-store'`.
 * Fails silently when offline or unreachable so initial render is never blocked
 * and the browser console stays completely clean.
 */
export async function fetchDailyFeedJson(
  url: string,
  fetchImpl: FetchLike = fetch,
  isOnline: boolean = detectBrowserOnline(),
): Promise<DailyFeedFetchResult> {
  if (!isOnline) {
    return { ok: false, offline: true };
  }

  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      return { ok: false, offline: false, status: response.status };
    }

    const payload = (await response.json()) as unknown;
    return { ok: true, offline: false, status: response.status, payload };
  } catch {
    return { ok: false, offline: !detectBrowserOnline() };
  }
}

export interface RunDailyFeedSyncParams {
  meta: DailyFeedMeta;
  builtInDiscoveries: Discovery[];
  existingImported: Discovery[];
  manual?: boolean;
  nowMs?: number;
  isOnline?: boolean;
  fetchImpl?: FetchLike;
}

export async function runDailyFeedSync(
  params: RunDailyFeedSyncParams,
): Promise<DailyFeedSyncResult> {
  const {
    meta,
    builtInDiscoveries,
    existingImported,
    manual = false,
    nowMs = Date.now(),
    isOnline = detectBrowserOnline(),
    fetchImpl = fetch,
  } = params;

  if (!isOnline) {
    return {
      outcome: 'offline',
      addedCount: 0,
      updatedCount: 0,
      skippedInvalidCount: 0,
      feedVersion: meta.lastFeedVersion,
      syncedAt: meta.lastSyncedAt,
    };
  }

  if (!manual) {
    if (!meta.autoSyncEnabled) {
      return {
        outcome: 'skipped-disabled',
        addedCount: 0,
        updatedCount: 0,
        skippedInvalidCount: 0,
        feedVersion: meta.lastFeedVersion,
        syncedAt: meta.lastSyncedAt,
      };
    }
    if (!shouldRunAutoSync(meta, nowMs, isOnline)) {
      return {
        outcome: 'skipped-throttled',
        addedCount: 0,
        updatedCount: 0,
        skippedInvalidCount: 0,
        feedVersion: meta.lastFeedVersion,
        syncedAt: meta.lastSyncedAt,
      };
    }
  }

  const targetUrl = resolveFeedUrl(meta.customFeedUrl);
  const fetched = await fetchDailyFeedJson(targetUrl, fetchImpl, isOnline);

  if (!fetched.ok) {
    return {
      outcome: fetched.offline ? 'offline' : 'network-error',
      addedCount: 0,
      updatedCount: 0,
      skippedInvalidCount: 0,
      feedVersion: meta.lastFeedVersion,
      syncedAt: meta.lastSyncedAt,
    };
  }

  return mergeDailyFeedDiscoveries(
    builtInDiscoveries,
    existingImported,
    fetched.payload,
    new Date(nowMs).toISOString(),
  );
}
