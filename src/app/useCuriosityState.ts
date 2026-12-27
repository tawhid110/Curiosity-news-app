import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { runDailyFeedSync, shouldRunAutoSync } from '../features/dailyFeed';
import { ActiveQuizSession, summarizeQuizAnswers } from '../features/quiz';
import {
  BUILT_IN_DISCOVERIES,
  getLocalDateKey,
  selectDailyDiscovery,
} from '../shared/data/discoveries';
import {
  awardArticleCompletionXp,
  awardQuizCompletionXp,
  syncAchievements,
} from '../shared/gamification/engine';
import { loadUserState, saveUserState } from '../shared/storage/repository';
import {
  AchievementDefinition,
  CategoryId,
  DailyFeedMeta,
  Discovery,
  PersistedUserState,
  QuizAnswerRecord,
  UserPreferences,
} from '../shared/types/domain';

export function useCuriosityState() {
  const [userState, setUserState] = useState<PersistedUserState>(() => loadUserState());
  const [unlockedToast, setUnlockedToast] = useState<AchievementDefinition | null>(null);
  const [isSyncingDailyFeed, setIsSyncingDailyFeed] = useState(false);
  const [newlySyncedCount, setNewlySyncedCount] = useState(0);
  const userStateRef = useRef(userState);
  userStateRef.current = userState;
  const syncInFlightRef = useRef(false);
  const todayKey = useMemo(() => getLocalDateKey(), []);

  const allDiscoveries = useMemo(() => {
    const existingIds = new Set(BUILT_IN_DISCOVERIES.map((d) => d.id));
    const uniqueImported = userState.importedDiscoveries.filter((d) => !existingIds.has(d.id));
    return [...BUILT_IN_DISCOVERIES, ...uniqueImported];
  }, [userState.importedDiscoveries]);

  const dailyDiscovery = useMemo(
    () =>
      selectDailyDiscovery(
        allDiscoveries,
        todayKey,
        userState.statistics.completedArticleIds,
      ),
    [allDiscoveries, todayKey, userState.statistics.completedArticleIds],
  );

  // Persist every state change cleanly
  useEffect(() => {
    saveUserState(userState);
  }, [userState]);

  // Synchronize light / dark / system theme onto documentElement
  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const mode = userState.preferences.theme;
      const shouldBeDark = mode === 'dark' || (mode === 'system' && mediaQuery.matches);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    mediaQuery.addEventListener('change', applyTheme);
    return () => mediaQuery.removeEventListener('change', applyTheme);
  }, [userState.preferences.theme]);

  const executeDailyFeedSync = useCallback(async (manual: boolean): Promise<string> => {
    if (syncInFlightRef.current) {
      return 'Already checking for new discoveries…';
    }
    syncInFlightRef.current = true;
    setIsSyncingDailyFeed(true);
    try {
      const snapshot = userStateRef.current;
      const result = await runDailyFeedSync({
        meta: snapshot.dailyFeed,
        builtInDiscoveries: BUILT_IN_DISCOVERIES,
        existingImported: snapshot.importedDiscoveries,
        manual,
      });

      if (result.outcome === 'synced' || result.outcome === 'up-to-date') {
        setUserState((prev) => ({
          ...prev,
          importedDiscoveries: result.mergedImportedDiscoveries ?? prev.importedDiscoveries,
          dailyFeed: {
            ...prev.dailyFeed,
            lastSyncedAt: result.syncedAt ?? prev.dailyFeed.lastSyncedAt,
            lastFeedVersion: result.feedVersion ?? prev.dailyFeed.lastFeedVersion,
          },
        }));

        if (result.addedCount > 0) {
          setNewlySyncedCount((prev) => prev + result.addedCount);
          const plural = result.addedCount === 1 ? 'discovery' : 'discoveries';
          return `${result.addedCount} new ${plural} added to your library.`;
        }
        if (result.updatedCount > 0) {
          return `Updated ${result.updatedCount} daily discovery ${result.updatedCount === 1 ? 'entry' : 'entries'}.`;
        }
        return 'Your daily discoveries are already up to date.';
      }

      if (result.outcome === 'offline') {
        return 'You are offline. Cached discoveries remain available.';
      }
      if (result.outcome === 'invalid-feed') {
        return 'Daily feed format could not be validated. Existing library unchanged.';
      }
      if (result.outcome === 'network-error') {
        return 'Could not reach the daily feed right now. Try again when online.';
      }
      return 'Auto-sync check skipped.';
    } finally {
      syncInFlightRef.current = false;
      setIsSyncingDailyFeed(false);
    }
  }, []);

  // Non-blocking background auto-sync once per 6-hour window when online
  useEffect(() => {
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    if (!shouldRunAutoSync(userStateRef.current.dailyFeed, Date.now(), isOnline)) {
      return;
    }
    const timer = window.setTimeout(() => {
      void executeDailyFeedSync(false);
    }, 50);
    return () => window.clearTimeout(timer);
  }, [executeDailyFeedSync]);

  const commitWithAchievements = useCallback(
    (updater: (prev: PersistedUserState) => PersistedUserState) => {
      setUserState((prev) => {
        const updated = updater(prev);
        const synced = syncAchievements(updated, allDiscoveries);
        if (synced.newlyUnlocked.length > 0) {
          setUnlockedToast(synced.newlyUnlocked[0]);
          window.setTimeout(() => setUnlockedToast(null), 4500);
        }
        return synced.nextState;
      });
    },
    [allDiscoveries],
  );

  const toggleBookmark = useCallback(
    (discoveryId: string) => {
      commitWithAchievements((prev) => {
        const nextBookmarks = { ...prev.bookmarks };
        if (nextBookmarks[discoveryId]) {
          delete nextBookmarks[discoveryId];
        } else {
          nextBookmarks[discoveryId] = {
            discoveryId,
            savedAt: new Date().toISOString(),
            collectionIds: [],
          };
        }
        return { ...prev, bookmarks: nextBookmarks };
      });
    },
    [commitWithAchievements],
  );

  const assignCollection = useCallback((discoveryId: string, collectionId: string) => {
    setUserState((prev) => {
      const existing = prev.bookmarks[discoveryId];
      if (!existing) return prev;
      const has = existing.collectionIds.includes(collectionId);
      const nextIds = has
        ? existing.collectionIds.filter((id) => id !== collectionId)
        : [...existing.collectionIds, collectionId];
      return {
        ...prev,
        bookmarks: {
          ...prev.bookmarks,
          [discoveryId]: { ...existing, collectionIds: nextIds },
        },
      };
    });
  }, []);

  const createCollection = useCallback((name: string, description: string) => {
    setUserState((prev) => ({
      ...prev,
      collections: [
        ...prev.collections,
        {
          id: `col-${Date.now()}`,
          name,
          description,
          createdAt: getLocalDateKey(),
        },
      ],
    }));
  }, []);

  const deleteCollection = useCallback((collectionId: string) => {
    setUserState((prev) => {
      const nextBookmarks = { ...prev.bookmarks };
      for (const [key, bm] of Object.entries(nextBookmarks)) {
        if (bm.collectionIds.includes(collectionId)) {
          nextBookmarks[key] = {
            ...bm,
            collectionIds: bm.collectionIds.filter((id) => id !== collectionId),
          };
        }
      }
      return {
        ...prev,
        bookmarks: nextBookmarks,
        collections: prev.collections.filter((c) => c.id !== collectionId),
      };
    });
  }, []);

  const updateScrollProgress = useCallback((discoveryId: string, percent: number) => {
    setUserState((prev) => {
      const current = prev.readingProgress[discoveryId];
      const maxPct = Math.max(current?.scrollPercent ?? 0, percent);
      return {
        ...prev,
        readingProgress: {
          ...prev.readingProgress,
          [discoveryId]: {
            discoveryId,
            scrollPercent: current?.completed ? 100 : maxPct,
            completed: current?.completed ?? false,
            xpAwarded: current?.xpAwarded ?? false,
            lastReadAt: new Date().toISOString(),
            completedAt: current?.completedAt,
          },
        },
      };
    });
  }, []);

  const markArticleCompleted = useCallback(
    (discoveryId: string): { xpAwarded: number } => {
      const result = awardArticleCompletionXp(userState.statistics, discoveryId, todayKey);
      const nowIso = new Date().toISOString();

      commitWithAchievements((prev) => {
        const res = awardArticleCompletionXp(prev.statistics, discoveryId, todayKey);
        return {
          ...prev,
          statistics: res.nextStats,
          readingProgress: {
            ...prev.readingProgress,
            [discoveryId]: {
              discoveryId,
              scrollPercent: 100,
              completed: true,
              xpAwarded: true,
              lastReadAt: nowIso,
              completedAt: prev.readingProgress[discoveryId]?.completedAt ?? nowIso,
            },
          },
        };
      });

      return { xpAwarded: result.xpAwarded };
    },
    [commitWithAchievements, todayKey, userState.statistics],
  );

  const completeQuiz = useCallback(
    (
      session: ActiveQuizSession,
      answers: QuizAnswerRecord[],
    ): { xpAwarded: number; isRepeatAttempt: boolean } => {
      const summary = summarizeQuizAnswers(answers);
      const preview = awardQuizCompletionXp(userState.statistics, {
        mode: session.mode,
        signature: session.signature,
        correctCount: summary.correctCount,
        totalQuestions: summary.totalQuestions,
        todayKey,
      });

      commitWithAchievements((prev) => {
        const awarded = awardQuizCompletionXp(prev.statistics, {
          mode: session.mode,
          signature: session.signature,
          correctCount: summary.correctCount,
          totalQuestions: summary.totalQuestions,
          todayKey,
        });

        return {
          ...prev,
          statistics: awarded.nextStats,
          quizAttempts: [
            {
              id: `attempt-${Date.now()}`,
              mode: session.mode,
              categoryId: session.categoryId,
              discoveryId: session.discoveryId,
              dateKey: todayKey,
              completedAt: new Date().toISOString(),
              totalQuestions: summary.totalQuestions,
              correctCount: summary.correctCount,
              accuracyPercent: summary.accuracyPercent,
              xpEarned: awarded.xpAwarded,
              answers,
            },
            ...prev.quizAttempts,
          ],
        };
      });

      return {
        xpAwarded: preview.xpAwarded,
        isRepeatAttempt: preview.isRepeatAttempt,
      };
    },
    [commitWithAchievements, todayKey, userState.statistics],
  );

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setUserState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const completeOnboarding = useCallback((selectedInterests: CategoryId[]) => {
    setUserState((prev) => ({
      ...prev,
      personalization: {
        ...prev.personalization,
        onboardingCompleted: true,
        selectedInterests,
      },
    }));
  }, []);

  const recordExploredTopic = useCallback((tags: string[]) => {
    if (tags.length === 0) return;
    setUserState((prev) => {
      const existing = prev.personalization.exploredTopics;
      const merged = Array.from(new Set([...tags.slice(0, 3), ...existing])).slice(0, 24);
      return {
        ...prev,
        personalization: {
          ...prev.personalization,
          exploredTopics: merged,
        },
      };
    });
  }, []);

  const resetPersonalization = useCallback(() => {
    setUserState((prev) => ({
      ...prev,
      personalization: {
        onboardingCompleted: true,
        selectedInterests: [],
        exploredTopics: [],
      },
    }));
  }, []);

  const clearReadingHistory = useCallback(() => {
    setUserState((prev) => ({
      ...prev,
      readingProgress: {},
    }));
  }, []);

  const importDiscoveries = useCallback(
    (incoming: Discovery[]): { added: number; updated: number } => {
      const builtInIds = new Set(BUILT_IN_DISCOVERIES.map((d) => d.id));
      const existingImportedMap = new Map(userState.importedDiscoveries.map((d) => [d.id, d]));

      let added = 0;
      let updated = 0;
      for (const item of incoming) {
        if (builtInIds.has(item.id)) continue;
        if (existingImportedMap.has(item.id)) updated += 1;
        else added += 1;
      }

      setUserState((prev) => {
        const map = new Map(prev.importedDiscoveries.map((d) => [d.id, d]));
        for (const item of incoming) {
          if (builtInIds.has(item.id)) continue;
          map.set(item.id, {
            ...item,
            origin: item.origin === 'daily-feed' ? 'daily-feed' : 'manual-pack',
          });
        }
        return {
          ...prev,
          importedDiscoveries: Array.from(map.values()),
        };
      });

      return { added, updated };
    },
    [userState.importedDiscoveries],
  );

  const clearImportedDiscoveries = useCallback(() => {
    setUserState((prev) => ({
      ...prev,
      importedDiscoveries: prev.importedDiscoveries.filter((d) => d.origin === 'daily-feed'),
    }));
  }, []);

  const updateDailyFeedSettings = useCallback((patch: Partial<DailyFeedMeta>) => {
    setUserState((prev) => {
      const nextDailyFeed: DailyFeedMeta = {
        ...prev.dailyFeed,
        ...patch,
      };
      if (!nextDailyFeed.customFeedUrl) {
        delete nextDailyFeed.customFeedUrl;
      }
      return {
        ...prev,
        dailyFeed: nextDailyFeed,
      };
    });
  }, []);

  const checkForNewDiscoveries = useCallback(
    () => executeDailyFeedSync(true),
    [executeDailyFeedSync],
  );

  return {
    userState,
    allDiscoveries,
    dailyDiscovery,
    todayKey,
    unlockedToast,
    dismissUnlockedToast: () => setUnlockedToast(null),
    isSyncingDailyFeed,
    newlySyncedCount,
    dismissSyncBanner: () => setNewlySyncedCount(0),
    checkForNewDiscoveries,
    updateDailyFeedSettings,
    toggleBookmark,
    assignCollection,
    createCollection,
    deleteCollection,
    updateScrollProgress,
    markArticleCompleted,
    completeQuiz,
    updatePreferences,
    completeOnboarding,
    recordExploredTopic,
    resetPersonalization,
    clearReadingHistory,
    importDiscoveries,
    clearImportedDiscoveries,
  };
}
