import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILT_IN_DISCOVERIES,
  selectDailyDiscovery,
  validateContentPack,
} from '../data/discoveries';
import { createInitialUserState, migrateState } from './repository';

test('daily discovery rotates by date and skips already-completed discoveries when unread exist', () => {
  const firstPick = selectDailyDiscovery(BUILT_IN_DISCOVERIES, '2026-05-10', []);
  const secondPick = selectDailyDiscovery(BUILT_IN_DISCOVERIES, '2026-05-10', [firstPick.id]);
  assert.notEqual(firstPick.id, secondPick.id);

  const nextDayPick = selectDailyDiscovery(BUILT_IN_DISCOVERIES, '2026-05-11', []);
  assert.notEqual(firstPick.id, nextDayPick.id);
});

test('repository state migration preserves valid v1 fields and upgrades safely to schema v3', () => {
  const migrated = migrateState({
    schemaVersion: 1,
    bookmarks: {
      'sa-01': { discoveryId: 'sa-01', savedAt: '2026-03-01T10:00:00Z', collectionIds: ['favorites'] },
    },
    statistics: { totalXp: 120, currentStreak: 4 },
    preferences: { theme: 'dark' },
  });
  assert.equal(migrated.schemaVersion, 3);
  assert.equal(migrated.statistics.totalXp, 120);
  assert.equal(migrated.statistics.currentStreak, 4);
  assert.equal(migrated.preferences.theme, 'dark');
  assert.equal(migrated.preferences.textSize, 'medium');
  assert.ok(migrated.bookmarks['sa-01']);
  assert.equal(migrated.personalization.onboardingCompleted, true);
  assert.ok(migrated.collections.length >= 2);
  assert.equal(migrated.dailyFeed.autoSyncEnabled, true);
  assert.equal(migrated.dailyFeed.lastSyncedAt, null);

  const fallback = migrateState(null);
  assert.deepEqual(fallback.statistics, createInitialUserState().statistics);
  assert.equal(fallback.personalization.onboardingCompleted, false);
  assert.equal(fallback.schemaVersion, 3);
});

test('repository v2 -> v3 migration preserves bookmarks, collections, reading history, XP, streaks, achievements, onboarding, and manual CMS packs', () => {
  const v2State = {
    schemaVersion: 2,
    bookmarks: {
      'hb-01': { discoveryId: 'hb-01', savedAt: '2026-05-01T08:00:00Z', collectionIds: ['col-custom'] },
    },
    readingProgress: {
      'hb-01': {
        discoveryId: 'hb-01',
        scrollPercent: 100,
        completed: true,
        xpAwarded: true,
        lastReadAt: '2026-05-01T08:15:00Z',
        completedAt: '2026-05-01T08:15:00Z',
      },
    },
    quizAttempts: [
      {
        id: 'attempt-1',
        mode: 'article',
        discoveryId: 'hb-01',
        dateKey: '2026-05-01',
        completedAt: '2026-05-01T08:20:00Z',
        totalQuestions: 5,
        correctCount: 5,
        accuracyPercent: 100,
        xpEarned: 25,
        answers: [],
      },
    ],
    collections: [
      {
        id: 'col-custom',
        name: 'Biology Notes',
        description: 'Custom saved collection',
        createdAt: '2026-05-01',
      },
    ],
    achievements: {
      'first-discovery': { id: 'first-discovery', unlockedAt: '2026-05-01T08:15:00Z' },
    },
    statistics: {
      totalXp: 350,
      currentStreak: 6,
      longestStreak: 9,
      lastActiveDateKey: '2026-05-01',
      activeDateKeys: ['2026-05-01'],
      completedArticleIds: ['hb-01'],
      completedDailyChallengeDates: ['2026-05-01'],
      awardedQuizSignatures: ['article:hb-01'],
    },
    preferences: {
      theme: 'dark',
      textSize: 'large',
      dailyReminderEnabled: true,
      reminderTime: '07:00',
      dailyGoalArticles: 3,
    },
    personalization: {
      onboardingCompleted: true,
      selectedInterests: ['human-body', 'space-astronomy'],
      exploredTopics: ['neurons', 'europa'],
    },
    importedDiscoveries: [
      {
        id: 'pack-manual-01',
        title: 'Manually Imported Astronomy Note',
        categoryId: 'space-astronomy',
        hook: 'A custom manually imported article from v2.',
        body: ['This article was manually imported in schema v2 and must remain intact after upgrading.'],
        additionalDetails: [],
        didYouKnow: 'Manual packs survive migrations cleanly.',
        imageCaption: 'Manual pack diagram',
        imageAttribution: 'User Pack',
        imageLicense: 'CC BY 4.0',
        readingTimeMinutes: 2,
        difficulty: 'Beginner',
        tags: ['custom'],
        sourceReferences: [{ title: 'NASA', publisher: 'NASA', url: 'https://www.nasa.gov/' }],
        relatedDiscoveryIds: [],
        popularityScore: 80,
        createdAt: '2026-05-01',
        quizQuestions: [],
      },
    ],
  };

  const migrated = migrateState(v2State);
  assert.equal(migrated.schemaVersion, 3);
  assert.equal(migrated.bookmarks['hb-01']?.collectionIds[0], 'col-custom');
  assert.equal(migrated.readingProgress['hb-01']?.completed, true);
  assert.equal(migrated.quizAttempts.length, 1);
  assert.equal(migrated.collections[0].id, 'col-custom');
  assert.ok(migrated.achievements['first-discovery']);
  assert.equal(migrated.statistics.totalXp, 350);
  assert.equal(migrated.statistics.currentStreak, 6);
  assert.equal(migrated.statistics.longestStreak, 9);
  assert.equal(migrated.preferences.textSize, 'large');
  assert.equal(migrated.personalization.onboardingCompleted, true);
  assert.deepEqual(migrated.personalization.selectedInterests, ['human-body', 'space-astronomy']);
  assert.equal(migrated.importedDiscoveries.length, 1);
  assert.equal(migrated.importedDiscoveries[0].id, 'pack-manual-01');
  assert.equal(migrated.importedDiscoveries[0].origin, 'manual-pack');
  assert.equal(migrated.dailyFeed.autoSyncEnabled, true);
  assert.equal(migrated.dailyFeed.lastSyncedAt, null);
  assert.equal(migrated.dailyFeed.lastFeedVersion, null);
});

test('content pack validator accepts well-formed discoveries and rejects incomplete payloads', () => {
  const bad = validateContentPack({ discoveries: [{ id: 'x', title: 'Missing fields' }] });
  assert.equal(bad.valid, false);
  assert.ok(bad.error);

  const good = validateContentPack({
    packName: 'Astronomy Add-On',
    version: '1.0.0',
    discoveries: [
      {
        id: 'custom-01',
        title: 'How Rogue Planets Drift Without a Star',
        categoryId: 'space-astronomy',
        hook: 'Billions of planetary-mass worlds wander interstellar space untethered to any sun.',
        body: ['Rogue planets form either inside chaotic protoplanetary disks before gravitational scattering ejects them, or collapse directly from small gas clouds.'],
        sourceReferences: [
          {
            title: 'Nancy Grace Roman Space Telescope Rogue Planets',
            publisher: 'NASA',
            url: 'https://roman.gsfc.nasa.gov/',
          },
        ],
      },
    ],
  });
  assert.equal(good.valid, true);
  assert.equal(good.discoveries.length, 1);
  assert.equal(good.discoveries[0].id, 'custom-01');
});
