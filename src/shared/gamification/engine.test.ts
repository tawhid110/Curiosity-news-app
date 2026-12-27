import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACHIEVEMENT_DEFINITIONS,
  awardArticleCompletionXp,
  awardQuizCompletionXp,
  calendarDaysBetween,
  computeCategoryMastery,
  computeWeeklySummary,
  getLevelProgress,
  recordActivityDate,
  syncAchievements,
  XP_REWARDS,
} from './engine';
import { createInitialUserState } from '../storage/repository';
import { BUILT_IN_DISCOVERIES } from '../data/discoveries';

test('progressive level thresholds grow harder with each level', () => {
  const l1 = getLevelProgress(0);
  assert.equal(l1.level, 1);
  assert.equal(l1.xpRequiredForNext, 50);

  const l2 = getLevelProgress(50);
  assert.equal(l2.level, 2);
  assert.equal(l2.currentLevelXp, 0);
  assert.equal(l2.xpRequiredForNext, 85);

  const l3 = getLevelProgress(50 + 85);
  assert.equal(l3.level, 3);
  assert.equal(l3.xpRequiredForNext, 120);
});

test('article completion awards 10 XP once and prevents XP farming on repeat reads', () => {
  const initial = createInitialUserState().statistics;
  const first = awardArticleCompletionXp(initial, 'sa-01', '2026-04-01');
  assert.equal(first.xpAwarded, XP_REWARDS.ARTICLE_COMPLETE);
  assert.equal(first.nextStats.totalXp, 10);
  assert.equal(first.nextStats.currentStreak, 1);

  const repeat = awardArticleCompletionXp(first.nextStats, 'sa-01', '2026-04-01');
  assert.equal(repeat.xpAwarded, 0);
  assert.equal(repeat.nextStats.totalXp, 10);
});

test('quiz completion awards base XP, perfect bonus, daily challenge XP, and blocks repeat farming', () => {
  const initial = createInitialUserState().statistics;

  const regular = awardQuizCompletionXp(initial, {
    mode: 'category',
    signature: 'category:space-astronomy:2026-04-01',
    correctCount: 4,
    totalQuestions: 5,
    todayKey: '2026-04-01',
  });
  assert.equal(regular.xpAwarded, 15);

  const repeat = awardQuizCompletionXp(regular.nextStats, {
    mode: 'category',
    signature: 'category:space-astronomy:2026-04-01',
    correctCount: 5,
    totalQuestions: 5,
    todayKey: '2026-04-01',
  });
  assert.equal(repeat.xpAwarded, 0);
  assert.equal(repeat.isRepeatAttempt, true);

  const perfect = awardQuizCompletionXp(repeat.nextStats, {
    mode: 'random',
    signature: 'random:2026-04-01:batch1',
    correctCount: 5,
    totalQuestions: 5,
    todayKey: '2026-04-01',
  });
  assert.equal(perfect.xpAwarded, 25);

  const daily = awardQuizCompletionXp(perfect.nextStats, {
    mode: 'daily',
    signature: 'daily:2026-04-01',
    correctCount: 5,
    totalQuestions: 5,
    todayKey: '2026-04-01',
  });
  assert.equal(daily.xpAwarded, 30);

  const dailyRepeat = awardQuizCompletionXp(daily.nextStats, {
    mode: 'daily',
    signature: 'daily:2026-04-01',
    correctCount: 5,
    totalQuestions: 5,
    todayKey: '2026-04-01',
  });
  assert.equal(dailyRepeat.xpAwarded, 0);
});

test('calendar streak logic handles consecutive days, same day, timezone rewind, and missed days', () => {
  assert.equal(calendarDaysBetween('2026-03-31', '2026-04-01'), 1);

  let stats = createInitialUserState().statistics;
  stats = recordActivityDate(stats, '2026-04-01');
  assert.equal(stats.currentStreak, 1);

  stats = recordActivityDate(stats, '2026-04-01');
  assert.equal(stats.currentStreak, 1);

  stats = recordActivityDate(stats, '2026-04-02');
  stats = recordActivityDate(stats, '2026-04-03');
  assert.equal(stats.currentStreak, 3);
  assert.equal(stats.longestStreak, 3);

  stats = recordActivityDate(stats, '2026-04-02');
  assert.equal(stats.currentStreak, 3);

  stats = recordActivityDate(stats, '2026-04-05');
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.longestStreak, 3);
});

test('all 10 achievements sync cleanly including Phase 2 bookworm and deep-diver milestones', () => {
  assert.equal(ACHIEVEMENT_DEFINITIONS.length, 10);
  let state = createInitialUserState();
  state.statistics.completedArticleIds = ['hb-01'];

  const firstSync = syncAchievements(state, BUILT_IN_DISCOVERIES, '2026-04-01T10:00:00Z');
  assert.ok(firstSync.newlyUnlocked.some((a) => a.id === 'first-discovery'));

  state = firstSync.nextState;
  state.statistics.completedArticleIds = [
    'hb-01',
    'hb-02',
    'hb-03',
    'sa-01',
    'aw-01',
    'ne-01',
    'pc-01',
    'ti-01',
    'pb-01',
    'hs-01',
  ];
  for (const id of ['hb-01', 'hb-02', 'hb-03', 'sa-01', 'aw-01']) {
    state.bookmarks[id] = { discoveryId: id, savedAt: '2026-04-01T10:00:00Z', collectionIds: [] };
  }
  state.quizAttempts.push({
    id: 'q1',
    mode: 'random',
    dateKey: '2026-04-01',
    completedAt: '2026-04-01T10:05:00Z',
    totalQuestions: 5,
    correctCount: 5,
    accuracyPercent: 100,
    xpEarned: 25,
    answers: [],
  });

  const secondSync = syncAchievements(state, BUILT_IN_DISCOVERIES, '2026-04-01T10:06:00Z');
  const ids = secondSync.newlyUnlocked.map((a) => a.id);
  assert.ok(ids.includes('curious-mind'));
  assert.ok(ids.includes('science-explorer'));
  assert.ok(ids.includes('perfect-score'));
  assert.ok(ids.includes('bookworm'));
  assert.ok(ids.includes('deep-diver'));
});

test('weekly learning summary and category mastery compute accurate 7-day activity and tiers', () => {
  const state = createInitialUserState();
  state.statistics.activeDateKeys = ['2026-04-05', '2026-04-07'];
  state.readingProgress['sa-01'] = {
    discoveryId: 'sa-01',
    scrollPercent: 100,
    completed: true,
    xpAwarded: true,
    lastReadAt: '2026-04-07T09:00:00Z',
    completedAt: '2026-04-07T09:00:00Z',
  };

  const weekly = computeWeeklySummary(state, '2026-04-07');
  assert.equal(weekly.days.length, 7);
  assert.equal(weekly.activeDaysCount, 2);
  assert.equal(weekly.articlesReadThisWeek, 1);

  const mastery = computeCategoryMastery(BUILT_IN_DISCOVERIES, [
    'hb-01',
    'hb-02',
    'hb-03',
    'hb-04',
    'hb-05',
    'hb-06',
    'hb-07',
    'hb-08',
  ]);
  const hbMastery = mastery.find((m) => m.categoryId === 'human-body')!;
  assert.equal(hbMastery.tier, 'Master');
});
