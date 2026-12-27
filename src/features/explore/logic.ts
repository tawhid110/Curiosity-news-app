import { CATEGORY_MAP } from '../../shared/data/categories';
import {
  Bookmark,
  CategoryId,
  Difficulty,
  Discovery,
  ReadingProgress,
} from '../../shared/types/domain';

export type SortOption = 'popular' | 'recent' | 'shortest' | 'title';
export type ReadingTimeFilter = 'all' | 'quick' | 'medium' | 'deep';

export interface ExploreFilters {
  query: string;
  categoryId: CategoryId | 'all';
  difficulty: Difficulty | 'all';
  readingTime: ReadingTimeFilter;
  sortBy: SortOption;
}

export const DEFAULT_EXPLORE_FILTERS: ExploreFilters = {
  query: '',
  categoryId: 'all',
  difficulty: 'all',
  readingTime: 'all',
  sortBy: 'popular',
};

export const SEARCH_SUGGESTIONS: string[] = [
  'neutron star',
  'CRISPR',
  'aurora',
  'sleep',
  'superconductivity',
  'Marie Curie',
  'octopus',
  'lightning',
];

export function filterAndSortDiscoveries(
  discoveries: Discovery[],
  filters: ExploreFilters,
): Discovery[] {
  const normalizedQuery = filters.query.trim().toLowerCase();
  const terms = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];

  const filtered = discoveries.filter((d) => {
    if (filters.categoryId !== 'all' && d.categoryId !== filters.categoryId) {
      return false;
    }
    if (filters.difficulty !== 'all' && d.difficulty !== filters.difficulty) {
      return false;
    }
    if (filters.readingTime === 'quick' && d.readingTimeMinutes > 3) {
      return false;
    }
    if (filters.readingTime === 'medium' && (d.readingTimeMinutes < 4 || d.readingTimeMinutes > 4)) {
      return false;
    }
    if (filters.readingTime === 'deep' && d.readingTimeMinutes < 4) {
      return false;
    }

    if (terms.length > 0) {
      const categoryName = CATEGORY_MAP[d.categoryId]?.name.toLowerCase() ?? '';
      const haystack = [
        d.title,
        d.hook,
        d.body.join(' '),
        d.didYouKnow,
        d.tags.join(' '),
        categoryName,
      ]
        .join(' ')
        .toLowerCase();

      return terms.every((term) => haystack.includes(term));
    }

    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filters.sortBy) {
      case 'recent':
        return b.createdAt.localeCompare(a.createdAt);
      case 'shortest':
        return a.readingTimeMinutes - b.readingTimeMinutes || b.popularityScore - a.popularityScore;
      case 'title':
        return a.title.localeCompare(b.title);
      case 'popular':
      default:
        return b.popularityScore - a.popularityScore;
    }
  });

  return sorted;
}

export interface PersonalizationSignals {
  selectedInterests?: CategoryId[];
  exploredTopics?: string[];
  weakestCategoryId?: CategoryId | null;
}

/**
 * Offline recommendation engine scoring unread discoveries using:
 * 1. Explicit onboarding interest selections
 * 2. Category affinity from reading history & bookmarks
 * 3. Tag overlap with bookmarked, completed, or explored topics
 * 4. Gentle boost for weaker quiz categories to reinforce learning
 * 5. Local app popularity baseline
 */
export function getRecommendedDiscoveries(
  discoveries: Discovery[],
  readingProgress: Record<string, ReadingProgress>,
  bookmarks: Record<string, Bookmark>,
  excludeIds: string[] = [],
  limit = 4,
  signals?: PersonalizationSignals,
): Discovery[] {
  const excluded = new Set(excludeIds);
  const categoryWeights = new Map<CategoryId, number>();
  const tagWeights = new Map<string, number>();

  const discoveryById = new Map<string, Discovery>();
  for (const d of discoveries) {
    discoveryById.set(d.id, d);
  }

  for (const interest of signals?.selectedInterests ?? []) {
    categoryWeights.set(interest, (categoryWeights.get(interest) ?? 0) + 4.5);
  }

  if (signals?.weakestCategoryId) {
    categoryWeights.set(
      signals.weakestCategoryId,
      (categoryWeights.get(signals.weakestCategoryId) ?? 0) + 3,
    );
  }

  for (const topic of signals?.exploredTopics ?? []) {
    tagWeights.set(topic.toLowerCase(), (tagWeights.get(topic.toLowerCase()) ?? 0) + 2);
  }

  for (const progress of Object.values(readingProgress)) {
    const d = discoveryById.get(progress.discoveryId);
    if (!d) continue;
    const boost = progress.completed ? 4 : 2;
    categoryWeights.set(d.categoryId, (categoryWeights.get(d.categoryId) ?? 0) + boost);
    for (const tag of d.tags) {
      tagWeights.set(tag.toLowerCase(), (tagWeights.get(tag.toLowerCase()) ?? 0) + 1.5);
    }
  }

  for (const bm of Object.values(bookmarks)) {
    const d = discoveryById.get(bm.discoveryId);
    if (!d) continue;
    categoryWeights.set(d.categoryId, (categoryWeights.get(d.categoryId) ?? 0) + 5);
    for (const tag of d.tags) {
      tagWeights.set(tag.toLowerCase(), (tagWeights.get(tag.toLowerCase()) ?? 0) + 2.5);
    }
  }

  const scored = discoveries
    .filter((d) => !excluded.has(d.id))
    .map((d) => {
      const progress = readingProgress[d.id];
      const alreadyCompletedPenalty = progress?.completed ? -35 : 0;
      const catScore = (categoryWeights.get(d.categoryId) ?? 0) * 3;
      const tagScore = d.tags.reduce((sum, tag) => sum + (tagWeights.get(tag.toLowerCase()) ?? 0), 0);
      const popularityBaseline = d.popularityScore * 0.25;
      return {
        discovery: d,
        score: catScore + tagScore + popularityBaseline + alreadyCompletedPenalty,
      };
    });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((item) => item.discovery);
}

/**
 * Surfaces unread discoveries from under-explored categories to prevent filter bubbles
 * and keep daily curiosity varied across all 8 disciplines.
 */
export function getExploreSomethingNew(
  discoveries: Discovery[],
  readingProgress: Record<string, ReadingProgress>,
  selectedInterests: CategoryId[] = [],
  excludeIds: string[] = [],
  limit = 3,
): Discovery[] {
  const excluded = new Set(excludeIds);
  const readCatCounts = new Map<CategoryId, number>();
  const interestSet = new Set(selectedInterests);

  const byId = new Map<string, Discovery>();
  for (const d of discoveries) byId.set(d.id, d);

  for (const rp of Object.values(readingProgress)) {
    const d = byId.get(rp.discoveryId);
    if (d) {
      readCatCounts.set(d.categoryId, (readCatCounts.get(d.categoryId) ?? 0) + 1);
    }
  }

  const unreadCandidates = discoveries
    .filter((d) => !excluded.has(d.id) && !readingProgress[d.id]?.completed)
    .map((d) => {
      const familiarity = (readCatCounts.get(d.categoryId) ?? 0) * 10 + (interestSet.has(d.categoryId) ? 6 : 0);
      return { discovery: d, noveltyScore: 100 - familiarity + d.popularityScore * 0.15 };
    })
    .sort((a, b) => b.noveltyScore - a.noveltyScore);

  const picked: Discovery[] = [];
  const usedCategories = new Set<CategoryId>();
  for (const entry of unreadCandidates) {
    if (picked.length >= limit) break;
    if (!usedCategories.has(entry.discovery.categoryId)) {
      picked.push(entry.discovery);
      usedCategories.add(entry.discovery.categoryId);
    }
  }
  return picked;
}

export function getRelatedDiscoveries(
  target: Discovery,
  allDiscoveries: Discovery[],
  limit = 3,
): Discovery[] {
  const explicitSet = new Set(target.relatedDiscoveryIds);
  const targetTags = new Set(target.tags);

  const candidates = allDiscoveries
    .filter((d) => d.id !== target.id)
    .map((d) => {
      let score = 0;
      if (explicitSet.has(d.id)) score += 10;
      if (d.categoryId === target.categoryId) score += 4;
      for (const tag of d.tags) {
        if (targetTags.has(tag)) score += 2;
      }
      return { discovery: d, score };
    });

  candidates.sort((a, b) => b.score - a.score || b.discovery.popularityScore - a.discovery.popularityScore);
  return candidates.slice(0, limit).map((c) => c.discovery);
}
