import { CATEGORIES } from '../data/categories';
import {
  AchievementDefinition,
  AchievementId,
  CategoryId,
  Discovery,
  PersistedUserState,
  QuizMode,
  UserStatistics,
} from '../types/domain';

export const XP_REWARDS = {
  ARTICLE_COMPLETE: 10,
  QUIZ_COMPLETE: 15,
  QUIZ_PERFECT_BONUS: 10,
  DAILY_CHALLENGE: 20,
} as const;

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    id: 'first-discovery',
    title: 'First Discovery',
    description: 'Complete your first scientific discovery article.',
    target: 1,
  },
  {
    id: 'curious-mind',
    title: 'Curious Mind',
    description: 'Complete 5 unique discovery articles.',
    target: 5,
  },
  {
    id: 'knowledge-seeker',
    title: 'Knowledge Seeker',
    description: 'Complete 12 unique discoveries across the library.',
    target: 12,
  },
  {
    id: 'master-scholar',
    title: 'Master Scholar',
    description: 'Complete 25 unique discoveries across the library.',
    target: 25,
  },
  {
    id: 'perfect-score',
    title: 'Perfect Score',
    description: 'Answer every question correctly on any quiz.',
    target: 1,
  },
  {
    id: 'quiz-ace',
    title: 'Quiz Ace',
    description: 'Complete 5 science quizzes across any mode.',
    target: 5,
  },
  {
    id: 'bookworm',
    title: 'Curated Library',
    description: 'Bookmark 5 favorite discoveries to your personal library.',
    target: 5,
  },
  {
    id: 'deep-diver',
    title: 'Discipline Deep Diver',
    description: 'Complete at least 3 articles inside any single scientific field.',
    target: 3,
  },
  {
    id: 'seven-day-streak',
    title: 'Seven-Day Streak',
    description: 'Learn on seven consecutive calendar days.',
    target: 7,
  },
  {
    id: 'science-explorer',
    title: 'Science Explorer',
    description: 'Complete at least one discovery in all 8 categories.',
    target: 8,
  },
];

const LEVEL_TITLES = [
  'Observer',
  'Field Note Taker',
  'Naturalist',
  'Lab Researcher',
  'Science Fellow',
  'Curator of Knowledge',
  'Polymath',
  'Distinguished Scholar',
];

export interface LevelProgress {
  level: number;
  title: string;
  currentLevelXp: number;
  xpRequiredForNext: number;
  progressPercent: number;
  totalXp: number;
}

export function xpNeededForLevelUp(level: number): number {
  return 50 + Math.max(0, level - 1) * 35;
}

export function getLevelProgress(totalXp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let remaining = safeXp;

  while (remaining >= xpNeededForLevelUp(level)) {
    remaining -= xpNeededForLevelUp(level);
    level += 1;
  }

  const xpRequiredForNext = xpNeededForLevelUp(level);
  const progressPercent = Math.min(100, Math.round((remaining / xpRequiredForNext) * 100));
  const title = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];

  return {
    level,
    title,
    currentLevelXp: remaining,
    xpRequiredForNext,
    progressPercent,
    totalXp: safeXp,
  };
}

export function calendarDaysBetween(earlierKey: string, laterKey: string): number {
  const [y1, m1, d1] = earlierKey.split('-').map(Number);
  const [y2, m2, d2] = laterKey.split('-').map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) {
    return 0;
  }
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / 86_400_000);
}

export function recordActivityDate(stats: UserStatistics, todayKey: string): UserStatistics {
  const existingDates = stats.activeDateKeys.includes(todayKey)
    ? stats.activeDateKeys
    : [...stats.activeDateKeys, todayKey].sort();

  if (!stats.lastActiveDateKey) {
    return {
      ...stats,
      currentStreak: 1,
      longestStreak: Math.max(stats.longestStreak, 1),
      lastActiveDateKey: todayKey,
      activeDateKeys: existingDates,
    };
  }

  const diff = calendarDaysBetween(stats.lastActiveDateKey, todayKey);
  if (diff <= 0) {
    return {
      ...stats,
      activeDateKeys: existingDates,
    };
  }

  if (diff === 1) {
    const nextStreak = stats.currentStreak + 1;
    return {
      ...stats,
      currentStreak: nextStreak,
      longestStreak: Math.max(stats.longestStreak, nextStreak),
      lastActiveDateKey: todayKey,
      activeDateKeys: existingDates,
    };
  }

  return {
    ...stats,
    currentStreak: 1,
    longestStreak: Math.max(stats.longestStreak, 1),
    lastActiveDateKey: todayKey,
    activeDateKeys: existingDates,
  };
}

export function awardArticleCompletionXp(
  stats: UserStatistics,
  discoveryId: string,
  todayKey: string,
): { nextStats: UserStatistics; xpAwarded: number } {
  const withDate = recordActivityDate(stats, todayKey);
  if (withDate.completedArticleIds.includes(discoveryId)) {
    return { nextStats: withDate, xpAwarded: 0 };
  }

  return {
    xpAwarded: XP_REWARDS.ARTICLE_COMPLETE,
    nextStats: {
      ...withDate,
      totalXp: withDate.totalXp + XP_REWARDS.ARTICLE_COMPLETE,
      completedArticleIds: [...withDate.completedArticleIds, discoveryId],
    },
  };
}

export function awardQuizCompletionXp(
  stats: UserStatistics,
  params: {
    mode: QuizMode;
    signature: string;
    correctCount: number;
    totalQuestions: number;
    todayKey: string;
  },
): { nextStats: UserStatistics; xpAwarded: number; isRepeatAttempt: boolean } {
  const withDate = recordActivityDate(stats, params.todayKey);
  const isPerfect = params.totalQuestions > 0 && params.correctCount === params.totalQuestions;

  if (params.mode === 'daily') {
    if (withDate.completedDailyChallengeDates.includes(params.todayKey)) {
      return { nextStats: withDate, xpAwarded: 0, isRepeatAttempt: true };
    }
    const earned = XP_REWARDS.DAILY_CHALLENGE + (isPerfect ? XP_REWARDS.QUIZ_PERFECT_BONUS : 0);
    return {
      xpAwarded: earned,
      isRepeatAttempt: false,
      nextStats: {
        ...withDate,
        totalXp: withDate.totalXp + earned,
        completedDailyChallengeDates: [...withDate.completedDailyChallengeDates, params.todayKey],
      },
    };
  }

  if (withDate.awardedQuizSignatures.includes(params.signature)) {
    return { nextStats: withDate, xpAwarded: 0, isRepeatAttempt: true };
  }

  if (params.correctCount === 0) {
    return { nextStats: withDate, xpAwarded: 0, isRepeatAttempt: false };
  }

  const earned = XP_REWARDS.QUIZ_COMPLETE + (isPerfect ? XP_REWARDS.QUIZ_PERFECT_BONUS : 0);
  return {
    xpAwarded: earned,
    isRepeatAttempt: false,
    nextStats: {
      ...withDate,
      totalXp: withDate.totalXp + earned,
      awardedQuizSignatures: [...withDate.awardedQuizSignatures, params.signature],
    },
  };
}

export interface AchievementProgressItem {
  definition: AchievementDefinition;
  current: number;
  unlocked: boolean;
  unlockedAt?: string;
}

export function computeAchievementProgress(
  state: PersistedUserState,
  discoveries: Discovery[],
): AchievementProgressItem[] {
  const completedSet = new Set(state.statistics.completedArticleIds);
  const completedCount = completedSet.size;

  const discoveryCategoryMap = new Map<string, CategoryId>();
  for (const d of discoveries) {
    discoveryCategoryMap.set(d.id, d.categoryId);
  }

  const exploredCategories = new Set<CategoryId>();
  const countPerCategory = new Map<CategoryId, number>();
  for (const id of completedSet) {
    const cat = discoveryCategoryMap.get(id);
    if (cat) {
      exploredCategories.add(cat);
      countPerCategory.set(cat, (countPerCategory.get(cat) ?? 0) + 1);
    }
  }

  const maxInSingleCategory = Array.from(countPerCategory.values()).reduce(
    (max, val) => (val > max ? val : max),
    0,
  );

  const hasPerfectQuiz = state.quizAttempts.some(
    (attempt) => attempt.totalQuestions > 0 && attempt.correctCount === attempt.totalQuestions,
  );

  const bookmarkCount = Object.keys(state.bookmarks).length;

  const progressMap: Record<AchievementId, number> = {
    'first-discovery': Math.min(1, completedCount),
    'curious-mind': Math.min(5, completedCount),
    'knowledge-seeker': Math.min(12, completedCount),
    'master-scholar': Math.min(25, completedCount),
    'perfect-score': hasPerfectQuiz ? 1 : 0,
    'quiz-ace': Math.min(5, state.quizAttempts.length),
    bookworm: Math.min(5, bookmarkCount),
    'deep-diver': Math.min(3, maxInSingleCategory),
    'seven-day-streak': Math.min(7, state.statistics.longestStreak),
    'science-explorer': Math.min(8, exploredCategories.size),
  };

  return ACHIEVEMENT_DEFINITIONS.map((def) => {
    const current = progressMap[def.id];
    const unlockedRecord = state.achievements[def.id];
    const unlocked = Boolean(unlockedRecord) || current >= def.target;
    return {
      definition: def,
      current,
      unlocked,
      unlockedAt: unlockedRecord?.unlockedAt,
    };
  });
}

export function syncAchievements(
  state: PersistedUserState,
  discoveries: Discovery[],
  nowIso: string = new Date().toISOString(),
): { nextState: PersistedUserState; newlyUnlocked: AchievementDefinition[] } {
  const items = computeAchievementProgress(state, discoveries);
  const nextAchievements = { ...state.achievements };
  const newlyUnlocked: AchievementDefinition[] = [];

  for (const item of items) {
    if (item.current >= item.definition.target && !nextAchievements[item.definition.id]) {
      nextAchievements[item.definition.id] = {
        id: item.definition.id,
        unlockedAt: nowIso,
      };
      newlyUnlocked.push(item.definition);
    }
  }

  if (newlyUnlocked.length === 0) {
    return { nextState: state, newlyUnlocked: [] };
  }

  return {
    newlyUnlocked,
    nextState: {
      ...state,
      achievements: nextAchievements,
    },
  };
}

export interface WeeklyLearningSummary {
  days: { dateKey: string; shortLabel: string; active: boolean }[];
  activeDaysCount: number;
  articlesReadThisWeek: number;
  quizzesThisWeek: number;
  xpEarnedThisWeek: number;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function computeWeeklySummary(
  state: PersistedUserState,
  todayKey: string,
): WeeklyLearningSummary {
  const [y, m, d] = todayKey.split('-').map(Number);
  const activeSet = new Set(state.statistics.activeDateKeys);
  const days: { dateKey: string; shortLabel: string; active: boolean }[] = [];
  const windowKeys = new Set<string>();

  for (let offset = 6; offset >= 0; offset--) {
    const date = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) - offset));
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(
      date.getUTCDate(),
    ).padStart(2, '0')}`;
    windowKeys.add(key);
    days.push({
      dateKey: key,
      shortLabel: WEEKDAY_SHORT[date.getUTCDay()],
      active: activeSet.has(key),
    });
  }

  const articlesReadThisWeek = Object.values(state.readingProgress).filter((rp) => {
    if (!rp.completed || !rp.completedAt) return false;
    return windowKeys.has(rp.completedAt.slice(0, 10));
  }).length;

  const recentQuizzes = state.quizAttempts.filter((a) => windowKeys.has(a.dateKey));
  const quizXpThisWeek = recentQuizzes.reduce((sum, a) => sum + a.xpEarned, 0);

  return {
    days,
    activeDaysCount: days.filter((day) => day.active).length,
    articlesReadThisWeek,
    quizzesThisWeek: recentQuizzes.length,
    xpEarnedThisWeek: quizXpThisWeek + articlesReadThisWeek * XP_REWARDS.ARTICLE_COMPLETE,
  };
}

export type MasteryTier = 'Novice' | 'Apprentice' | 'Researcher' | 'Master';

export interface CategoryMasteryItem {
  categoryId: CategoryId;
  categoryName: string;
  completedCount: number;
  totalCount: number;
  percent: number;
  tier: MasteryTier;
}

export function computeCategoryMastery(
  discoveries: Discovery[],
  completedArticleIds: string[],
): CategoryMasteryItem[] {
  const completedSet = new Set(completedArticleIds);
  return CATEGORIES.map((cat) => {
    const items = discoveries.filter((d) => d.categoryId === cat.id);
    const completedCount = items.filter((d) => completedSet.has(d.id)).length;
    const totalCount = items.length;
    const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    let tier: MasteryTier = 'Novice';
    if (percent >= 80 && completedCount >= 5) tier = 'Master';
    else if (percent >= 45 || completedCount >= 4) tier = 'Researcher';
    else if (completedCount >= 1) tier = 'Apprentice';

    return {
      categoryId: cat.id,
      categoryName: cat.name,
      completedCount,
      totalCount,
      percent,
      tier,
    };
  });
}

export function getNextReadingMilestone(completedCount: number): {
  current: number;
  nextTarget: number;
  label: string;
} {
  const milestones = [1, 5, 12, 25, 45, 72];
  for (const target of milestones) {
    if (completedCount < target) {
      return {
        current: completedCount,
        nextTarget: target,
        label: `${target - completedCount} more to reach ${target} discoveries`,
      };
    }
  }
  return {
    current: completedCount,
    nextTarget: Math.max(72, completedCount),
    label: 'Full built-in library milestone reached',
  };
}
