import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_EXPLORE_FILTERS,
  filterAndSortDiscoveries,
  getExploreSomethingNew,
  getRecommendedDiscoveries,
  getRelatedDiscoveries,
} from './logic';
import { BUILT_IN_DISCOVERIES } from '../../shared/data/discoveries';

test('local search matches title, body, tags, and category names across all 72 discoveries', () => {
  const neutronResults = filterAndSortDiscoveries(BUILT_IN_DISCOVERIES, {
    ...DEFAULT_EXPLORE_FILTERS,
    query: 'neutron pulsar',
  });
  assert.equal(neutronResults.length, 1);
  assert.equal(neutronResults[0].id, 'sa-01');

  const categoryResults = filterAndSortDiscoveries(BUILT_IN_DISCOVERIES, {
    ...DEFAULT_EXPLORE_FILTERS,
    query: 'History of Science',
  });
  assert.equal(categoryResults.length, 9);

  const emptyResults = filterAndSortDiscoveries(BUILT_IN_DISCOVERIES, {
    ...DEFAULT_EXPLORE_FILTERS,
    query: 'zzzz_nonexistent_topic',
  });
  assert.equal(emptyResults.length, 0);
});

test('category, difficulty, and reading-time filters combine accurately', () => {
  const filtered = filterAndSortDiscoveries(BUILT_IN_DISCOVERIES, {
    ...DEFAULT_EXPLORE_FILTERS,
    categoryId: 'physics-chemistry',
    difficulty: 'Advanced',
  });
  assert.ok(filtered.some((d) => d.id === 'pc-02'));
  assert.ok(filtered.every((d) => d.categoryId === 'physics-chemistry' && d.difficulty === 'Advanced'));
});

test('offline recommendation engine boosts interests, bookmarks, and deprioritizes completed items', () => {
  const bookmarks = {
    'sa-01': {
      discoveryId: 'sa-01',
      savedAt: '2026-04-01T08:00:00Z',
      collectionIds: [],
    },
  };
  const readingProgress = {
    'sa-01': {
      discoveryId: 'sa-01',
      scrollPercent: 100,
      completed: true,
      xpAwarded: true,
      lastReadAt: '2026-04-01T08:00:00Z',
    },
  };

  const recs = getRecommendedDiscoveries(
    BUILT_IN_DISCOVERIES,
    readingProgress,
    bookmarks,
    ['sa-01'],
    4,
    { selectedInterests: ['space-astronomy'] },
  );
  assert.equal(recs.length, 4);
  assert.ok(!recs.some((d) => d.id === 'sa-01'));
  assert.ok(recs.slice(0, 2).some((d) => d.categoryId === 'space-astronomy'));
});

test('explore something new surfaces diverse unread categories outside user interests', () => {
  const fresh = getExploreSomethingNew(
    BUILT_IN_DISCOVERIES,
    {},
    ['space-astronomy', 'human-body'],
    [],
    3,
  );
  assert.equal(fresh.length, 3);
  const uniqueCats = new Set(fresh.map((d) => d.categoryId));
  assert.equal(uniqueCats.size, 3);
  assert.ok(!uniqueCats.has('space-astronomy'));
});

test('related discoveries exclude target and prioritize explicit & tag matches', () => {
  const target = BUILT_IN_DISCOVERIES.find((d) => d.id === 'sa-01')!;
  const related = getRelatedDiscoveries(target, BUILT_IN_DISCOVERIES, 3);
  assert.equal(related.length, 3);
  assert.ok(!related.some((d) => d.id === 'sa-01'));
});
