import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { BUILT_IN_DISCOVERIES } from '../../shared/data/discoveries';
import { DailyFeedMeta, Discovery } from '../../shared/types/domain';
import { analyzeContentPack } from '../settings';
import {
  mergeDailyFeedDiscoveries,
  runDailyFeedSync,
  shouldRunAutoSync,
  SYNC_INTERVAL_MS,
  validateAndPrepareDailyFeed,
} from './index';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SEED_FEED_PATH = path.resolve(__dirname, '../../../public/feeds/daily-discoveries.json');

function makeValidFeedItem(overrides: Partial<Discovery> = {}): Discovery {
  const id = overrides.id ?? 'daily-20261227-test-item';
  return {
    id,
    title: 'Sample Valid Daily Science Dispatch',
    categoryId: 'physics-chemistry',
    hook: 'A concise editorial lead explaining an intriguing verified scientific finding.',
    body: [
      'A complete, readable science paragraph that easily exceeds forty characters and communicates clear mechanisms grounded in published research.',
    ],
    additionalDetails: [{ heading: 'Key Detail', detail: 'Supporting contextual note.' }],
    didYouKnow: 'An interesting factual takeaway.',
    imageCaption: 'Vector physics schematic',
    imageAttribution: 'Curiosity Test Feed',
    imageLicense: 'Curiosity Editorial SVG',
    readingTimeMinutes: 3,
    difficulty: 'Intermediate',
    tags: ['physics', 'daily'],
    sourceReferences: [
      {
        title: 'Reference Paper',
        publisher: 'APS Physics',
        url: 'https://physics.aps.org/',
        year: '2026',
      },
    ],
    relatedDiscoveryIds: [],
    popularityScore: 84,
    createdAt: '2026-12-27',
    origin: 'daily-feed',
    discoveredDate: '2026-12-27',
    sourceType: 'peer-reviewed',
    canonicalSourceHash: 'hash-sample-001',
    quizQuestions: [
      {
        id: `${id}-q1`,
        discoveryId: id,
        question: 'Which discipline does this sample belong to?',
        options: ['Physics & Chemistry', 'History', 'Botany', 'Astronomy'],
        correctAnswerIndex: 0,
        explanation: 'The sample belongs to physics-chemistry.',
      },
    ],
    ...overrides,
  };
}

test('seed public/feeds/daily-discoveries.json passes CMS validator with 1 agency and 1 preprint discovery', () => {
  const raw = JSON.parse(fs.readFileSync(SEED_FEED_PATH, 'utf8'));
  const analysis = analyzeContentPack(raw, BUILT_IN_DISCOVERIES, []);

  assert.equal(analysis.canCommit, true);
  assert.equal(analysis.errors.length, 0);
  assert.equal(analysis.newDiscoveries.length, 2);

  const sourceTypes = analysis.newDiscoveries.map((d) => d.sourceType).sort();
  assert.deepEqual(sourceTypes, ['agency', 'preprint']);

  for (const item of analysis.newDiscoveries) {
    assert.equal(item.origin, 'daily-feed');
    assert.equal(item.quizQuestions.length, 5);
    assert.ok(item.canonicalSourceHash && item.canonicalSourceHash.length >= 8);
    assert.ok(item.discoveredDate && /^\d{4}-\d{2}-\d{2}$/.test(item.discoveredDate));
  }
});

test('daily feed sync merges valid items, deduplicates by canonicalSourceHash, and never overwrites built-in or manual packs', () => {
  const manualPackItem: Discovery = makeValidFeedItem({
    id: 'pack-manual-protected',
    title: 'User Manual Content Pack Article',
    origin: 'manual-pack',
    sourceType: 'editorial',
    canonicalSourceHash: 'hash-manual-protected',
  });

  const existingDailyItem: Discovery = makeValidFeedItem({
    id: 'daily-existing-01',
    title: 'Already Synced Daily Dispatch',
    origin: 'daily-feed',
    canonicalSourceHash: 'hash-already-synced',
  });

  const incomingPayload = {
    packName: 'Curiosity Daily Feed',
    version: '2026-12-27',
    discoveries: [
      // Collides with built-in ID — must be skipped
      makeValidFeedItem({ id: 'sa-01', canonicalSourceHash: 'hash-builtin-collision' }),
      // Collides with manually imported pack ID — must NOT overwrite
      makeValidFeedItem({
        id: 'pack-manual-protected',
        title: 'Attempted Overwrite of Manual Pack',
        canonicalSourceHash: 'hash-overwrite-attempt',
      }),
      // Duplicate canonicalSourceHash with different ID — must be deduplicated
      makeValidFeedItem({
        id: 'daily-duplicate-source',
        title: 'Same Paper Under Different ID',
        canonicalSourceHash: 'hash-already-synced',
      }),
      // Brand new valid preprint discovery — must be accepted
      makeValidFeedItem({
        id: 'daily-new-preprint-01',
        title: 'Fresh Preprint Discovery',
        sourceType: 'preprint',
        canonicalSourceHash: 'hash-brand-new-preprint',
      }),
    ],
  };

  const result = mergeDailyFeedDiscoveries(
    BUILT_IN_DISCOVERIES,
    [manualPackItem, existingDailyItem],
    incomingPayload,
    '2026-12-27T12:00:00.000Z',
  );

  assert.equal(result.outcome, 'synced');
  assert.equal(result.addedCount, 1);
  assert.ok(result.mergedImportedDiscoveries);

  const mergedById = new Map(result.mergedImportedDiscoveries.map((d) => [d.id, d]));
  assert.equal(mergedById.has('sa-01'), false);
  assert.equal(mergedById.has('daily-duplicate-source'), false);
  assert.equal(mergedById.get('pack-manual-protected')?.title, 'User Manual Content Pack Article');
  assert.equal(mergedById.get('pack-manual-protected')?.origin, 'manual-pack');

  const added = mergedById.get('daily-new-preprint-01');
  assert.ok(added);
  assert.equal(added.origin, 'daily-feed');
  assert.equal(added.sourceType, 'preprint');
  assert.equal(added.discoveredDate, '2026-12-27');
  assert.equal(added.canonicalSourceHash, 'hash-brand-new-preprint');
});

test('partial-invalid feed pack skips only invalid entries and saves valid discoveries', () => {
  const mixedPack = {
    packName: 'Mixed Daily Feed',
    version: '2026-12-27',
    discoveries: [
      {
        id: 'daily-broken-entry',
        title: 'Bad', // too short, missing body & sources
        categoryId: 'not-a-category',
        hook: 'short',
        body: [],
        sourceReferences: [],
      },
      makeValidFeedItem({
        id: 'daily-valid-survivor',
        title: 'Valid Discovery Surviving Partial Pack Error',
        sourceType: 'preprint',
        canonicalSourceHash: 'hash-valid-survivor',
      }),
    ],
  };

  const summary = validateAndPrepareDailyFeed(mixedPack, BUILT_IN_DISCOVERIES, []);
  assert.equal(summary.totalSubmitted, 2);
  assert.equal(summary.validAdded.length, 1);
  assert.equal(summary.skippedInvalidCount, 1);
  assert.equal(summary.validAdded[0].id, 'daily-valid-survivor');
  assert.equal(summary.validAdded[0].sourceType, 'preprint');
});

test('offline sync and network errors fail silently with zero throws and respect 6-hour throttle', async () => {
  const meta: DailyFeedMeta = {
    lastSyncedAt: null,
    lastFeedVersion: null,
    autoSyncEnabled: true,
  };

  // Offline check never calls fetch
  let fetchCalled = false;
  const offlineRes = await runDailyFeedSync({
    meta,
    builtInDiscoveries: BUILT_IN_DISCOVERIES,
    existingImported: [],
    isOnline: false,
    fetchImpl: async () => {
      fetchCalled = true;
      throw new Error('Should not be called offline');
    },
  });
  assert.equal(fetchCalled, false);
  assert.equal(offlineRes.outcome, 'offline');
  assert.equal(offlineRes.addedCount, 0);

  // Network rejection fails silently without throwing
  const errorRes = await runDailyFeedSync({
    meta,
    builtInDiscoveries: BUILT_IN_DISCOVERIES,
    existingImported: [],
    isOnline: true,
    fetchImpl: async () => {
      throw new TypeError('Failed to fetch');
    },
  });
  assert.equal(errorRes.outcome, 'network-error');
  assert.equal(errorRes.addedCount, 0);

  // 6-hour throttle window
  const nowMs = Date.parse('2026-12-27T12:00:00.000Z');
  const recentMeta: DailyFeedMeta = {
    lastSyncedAt: new Date(nowMs - SYNC_INTERVAL_MS + 60_000).toISOString(),
    lastFeedVersion: '2026-12-27',
    autoSyncEnabled: true,
  };
  assert.equal(shouldRunAutoSync(recentMeta, nowMs, true), false);

  const staleMeta: DailyFeedMeta = {
    lastSyncedAt: new Date(nowMs - SYNC_INTERVAL_MS - 1_000).toISOString(),
    lastFeedVersion: '2026-12-26',
    autoSyncEnabled: true,
  };
  assert.equal(shouldRunAutoSync(staleMeta, nowMs, true), true);

  // Manual check bypasses 6-hour throttle
  const manualRes = await runDailyFeedSync({
    meta: recentMeta,
    builtInDiscoveries: BUILT_IN_DISCOVERIES,
    existingImported: [],
    manual: true,
    nowMs,
    isOnline: true,
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          packName: 'Curiosity Daily Feed',
          version: '2026-12-27',
          discoveries: [makeValidFeedItem({ id: 'daily-manual-check-01', canonicalSourceHash: 'hash-manual-1' })],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
  });
  assert.equal(manualRes.outcome, 'synced');
  assert.equal(manualRes.addedCount, 1);
});
