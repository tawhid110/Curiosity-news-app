import {
  DailyFeedMeta,
  Discovery,
  PersistedUserState,
  UserPreferences,
} from '../types/domain';

export const STORAGE_KEY = 'curiosity_app_state_v1';
export const CURRENT_SCHEMA_VERSION = 3;

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  textSize: 'medium',
  dailyReminderEnabled: false,
  reminderTime: '08:30',
  dailyGoalArticles: 2,
};

export const DEFAULT_DAILY_FEED_META: DailyFeedMeta = {
  lastSyncedAt: null,
  lastFeedVersion: null,
  autoSyncEnabled: true,
};

export function createInitialUserState(): PersistedUserState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    bookmarks: {},
    readingProgress: {},
    quizAttempts: [],
    collections: [
      {
        id: 'col-favorites',
        name: 'Weekend Reading',
        description: 'Longer discoveries saved for focused reading.',
        createdAt: '2026-01-01',
      },
      {
        id: 'col-cosmos',
        name: 'Cosmos & Physics',
        description: 'Astrophysics, relativity, and quantum notes.',
        createdAt: '2026-01-01',
      },
    ],
    achievements: {},
    statistics: {
      totalXp: 0,
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDateKey: null,
      activeDateKeys: [],
      completedArticleIds: [],
      completedDailyChallengeDates: [],
      awardedQuizSignatures: [],
    },
    preferences: { ...DEFAULT_PREFERENCES },
    personalization: {
      onboardingCompleted: false,
      selectedInterests: [],
      exploredTopics: [],
    },
    importedDiscoveries: [],
    dailyFeed: { ...DEFAULT_DAILY_FEED_META },
  };
}

function normalizeMigratedDiscoveries(items: unknown): Discovery[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item): item is Discovery => Boolean(item && typeof item === 'object' && typeof (item as Discovery).id === 'string'))
    .map((item) => ({
      ...item,
      origin:
        item.origin === 'daily-feed' || item.origin === 'manual-pack' || item.origin === 'builtin'
          ? item.origin
          : 'manual-pack',
    }));
}

function normalizeDailyFeedMeta(rawMeta: unknown): DailyFeedMeta {
  if (!rawMeta || typeof rawMeta !== 'object') {
    return { ...DEFAULT_DAILY_FEED_META };
  }
  const meta = rawMeta as Partial<DailyFeedMeta>;
  const customUrl =
    typeof meta.customFeedUrl === 'string' && meta.customFeedUrl.trim()
      ? meta.customFeedUrl.trim()
      : undefined;

  return {
    lastSyncedAt: typeof meta.lastSyncedAt === 'string' && meta.lastSyncedAt.trim() ? meta.lastSyncedAt : null,
    lastFeedVersion:
      typeof meta.lastFeedVersion === 'string' && meta.lastFeedVersion.trim() ? meta.lastFeedVersion : null,
    autoSyncEnabled: typeof meta.autoSyncEnabled === 'boolean' ? meta.autoSyncEnabled : true,
    ...(customUrl ? { customFeedUrl: customUrl } : {}),
  };
}

export function migrateState(raw: unknown): PersistedUserState {
  const initial = createInitialUserState();
  if (!raw || typeof raw !== 'object') {
    return initial;
  }
  const parsed = raw as Partial<PersistedUserState>;
  const hasPriorActivity =
    (parsed.statistics?.totalXp ?? 0) > 0 ||
    Object.keys(parsed.bookmarks ?? {}).length > 0 ||
    Object.keys(parsed.readingProgress ?? {}).length > 0 ||
    (parsed.quizAttempts?.length ?? 0) > 0;

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    bookmarks: parsed.bookmarks && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : initial.bookmarks,
    readingProgress:
      parsed.readingProgress && typeof parsed.readingProgress === 'object'
        ? parsed.readingProgress
        : initial.readingProgress,
    quizAttempts: Array.isArray(parsed.quizAttempts) ? parsed.quizAttempts : initial.quizAttempts,
    collections: Array.isArray(parsed.collections) && parsed.collections.length > 0
      ? parsed.collections
      : initial.collections,
    achievements:
      parsed.achievements && typeof parsed.achievements === 'object' ? parsed.achievements : initial.achievements,
    statistics: {
      ...initial.statistics,
      ...(parsed.statistics && typeof parsed.statistics === 'object' ? parsed.statistics : {}),
    },
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...(parsed.preferences && typeof parsed.preferences === 'object' ? parsed.preferences : {}),
    },
    personalization: {
      onboardingCompleted:
        typeof parsed.personalization?.onboardingCompleted === 'boolean'
          ? parsed.personalization.onboardingCompleted
          : hasPriorActivity,
      selectedInterests: Array.isArray(parsed.personalization?.selectedInterests)
        ? parsed.personalization.selectedInterests
        : [],
      exploredTopics: Array.isArray(parsed.personalization?.exploredTopics)
        ? parsed.personalization.exploredTopics
        : [],
    },
    importedDiscoveries: normalizeMigratedDiscoveries(parsed.importedDiscoveries),
    dailyFeed: normalizeDailyFeedMeta(parsed.dailyFeed),
  };
}

export function loadUserState(): PersistedUserState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createInitialUserState();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialUserState();
    }
    return migrateState(JSON.parse(raw));
  } catch (error) {
    console.error('[storage:loadUserState] Failed to read persisted state:', error);
    return createInitialUserState();
  }
}

export function saveUserState(state: PersistedUserState): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.error('[storage:saveUserState] Failed to persist state:', error);
    return false;
  }
}

export function clearCachedVisualsAndSw(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return Promise.resolve();
  }
  return window.caches
    .keys()
    .then((keys) => Promise.all(keys.map((key) => window.caches.delete(key))))
    .then(() => undefined)
    .catch((error) => {
      console.error('[storage:clearCachedVisualsAndSw] Cache clear failed:', error);
    });
}
