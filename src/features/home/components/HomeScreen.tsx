import React from 'react';
import { ArrowRight, Bookmark as BookmarkIcon, CheckCircle2, Flame } from 'lucide-react';
import { DiscoveryArtwork } from '../../../shared/components/DiscoveryArtwork';
import { CATEGORIES, getCategoryById } from '../../../shared/data/categories';
import {
  CategoryId,
  Discovery,
  PersistedUserState,
} from '../../../shared/types/domain';
import {
  getFreshDailyFeedDiscoveries,
  PreprintBadge,
  SyncBanner,
} from '../../dailyFeed';
import { getExploreSomethingNew, getRecommendedDiscoveries } from '../../explore';
import { computeCategoryQuizStats } from '../../quiz';
import {
  formatEditorialDate,
  getContinueReadingDiscoveries,
  getTimeGreeting,
  getTodayCompletedCount,
} from '../logic';

interface HomeScreenProps {
  discoveries: Discovery[];
  dailyDiscovery: Discovery;
  todayKey: string;
  userState: PersistedUserState;
  newlySyncedCount: number;
  onDismissSyncBanner: () => void;
  onOpenArticle: (discoveryId: string) => void;
  onToggleBookmark: (discoveryId: string) => void;
  onSelectCategory: (categoryId: CategoryId) => void;
  onStartDailyQuiz: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  discoveries,
  dailyDiscovery,
  todayKey,
  userState,
  newlySyncedCount,
  onDismissSyncBanner,
  onOpenArticle,
  onToggleBookmark,
  onSelectCategory,
  onStartDailyQuiz,
}) => {
  const greeting = getTimeGreeting();
  const formattedDate = formatEditorialDate();
  const dailyGoal = userState.preferences.dailyGoalArticles;
  const completedToday = getTodayCompletedCount(userState.readingProgress, todayKey);
  const dailyProgressPct = Math.min(100, Math.round((completedToday / dailyGoal) * 100));

  const freshDiscoveries = getFreshDailyFeedDiscoveries(discoveries, 4);

  const continueReading = getContinueReadingDiscoveries(discoveries, userState.readingProgress, 3);

  // Pick a distinct featured deep dive with bright visual artwork
  const featuredDiscovery =
    discoveries.find(
      (d) =>
        d.id !== dailyDiscovery.id &&
        Boolean(d.imageUrl) &&
        d.id !== 'sa-01',
    ) ??
    discoveries.find((d) => d.id !== dailyDiscovery.id && Boolean(d.imageUrl)) ??
    discoveries.find((d) => d.id !== dailyDiscovery.id) ??
    dailyDiscovery;

  const freshIds = freshDiscoveries.map((d) => d.id);

  const trendingDiscoveries = [...discoveries]
    .filter((d) => d.id !== dailyDiscovery.id && d.id !== featuredDiscovery.id && !freshIds.includes(d.id))
    .sort((a, b) => b.popularityScore - a.popularityScore)
    .slice(0, 4);

  const quizStats = computeCategoryQuizStats(discoveries, userState.quizAttempts);

  const recommendedDiscoveries = getRecommendedDiscoveries(
    discoveries,
    userState.readingProgress,
    userState.bookmarks,
    [dailyDiscovery.id, featuredDiscovery.id, ...freshIds],
    4,
    {
      selectedInterests: userState.personalization.selectedInterests,
      exploredTopics: userState.personalization.exploredTopics,
      weakestCategoryId: quizStats.weakestCategory?.categoryId ?? null,
    },
  );

  const exploreSomethingNew = getExploreSomethingNew(
    discoveries,
    userState.readingProgress,
    userState.personalization.selectedInterests,
    [
      dailyDiscovery.id,
      featuredDiscovery.id,
      ...freshIds,
      ...recommendedDiscoveries.map((d) => d.id),
    ],
    3,
  );

  const dailyCategory = getCategoryById(dailyDiscovery.categoryId);
  const isDailyBookmarked = Boolean(userState.bookmarks[dailyDiscovery.id]);
  const isDailyCompleted = Boolean(userState.readingProgress[dailyDiscovery.id]?.completed);
  const dailyChallengeDone = userState.statistics.completedDailyChallengeDates.includes(todayKey);

  return (
    <div className="space-y-10 sm:space-y-12 pb-8">
      {/* Masthead Greeting & Daily Learning Progress */}
      <section className="border-b border-[#E4DED2] dark:border-[#273140] pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#57534E] dark:text-[#9CA3AF]">
              {formattedDate} · {discoveries.length} verified discoveries
            </p>
            <h1 className="mt-1.5 font-editorial text-2xl sm:text-4xl font-semibold tracking-tight text-[#171614] dark:text-[#F3F4F6] headline-balance">
              {greeting}. Ready for today’s discovery?
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-5 sm:gap-7 text-sm">
            <div className="min-w-[150px] flex-1 sm:flex-initial">
              <div className="flex items-center justify-between text-xs text-[#57534E] dark:text-[#9CA3AF] mb-1.5">
                <span>Daily reading goal</span>
                <span className="font-mono tabular-nums text-[#171614] dark:text-[#F3F4F6] font-medium">
                  {completedToday}/{dailyGoal}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#E4DED2] dark:bg-[#273140] overflow-hidden">
                <div
                  className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-300"
                  style={{ width: `${dailyProgressPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-5 border-l border-[#E4DED2] dark:border-[#273140] pl-5 shrink-0">
              <div>
                <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Streak</p>
                <p className="font-mono tabular-nums text-base font-semibold text-[#171614] dark:text-[#F3F4F6] flex items-center gap-1">
                  <Flame className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                  {userState.statistics.currentStreak}d
                </p>
              </div>
              <div>
                <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Total XP</p>
                <p className="font-mono tabular-nums text-base font-semibold text-[#171614] dark:text-[#F3F4F6]">
                  {userState.statistics.totalXp}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dismissible Daily Feed Sync Notification */}
      {newlySyncedCount > 0 && (
        <SyncBanner
          addedCount={newlySyncedCount}
          onDismiss={onDismissSyncBanner}
          onJumpToFresh={
            freshDiscoveries.length > 0
              ? () => {
                  const target = document.getElementById('fresh-from-lab-heading');
                  target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              : undefined
          }
        />
      )}

      {/* Tier 1: Daily Discovery Lead Feature */}
      <section aria-labelledby="daily-discovery-heading">
        <div className="flex items-baseline justify-between mb-4">
          <h2
            id="daily-discovery-heading"
            className="text-sm font-semibold tracking-tight text-[#1D4ED8] dark:text-[#60A5FA]"
          >
            Daily Discovery
          </h2>
          <span className="text-xs text-[#57534E] dark:text-[#9CA3AF] font-mono tabular-nums">
            Edition · {todayKey}
          </span>
        </div>

        <article className="group grid grid-cols-1 lg:grid-cols-12 gap-0 rounded-xl overflow-hidden border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]">
          <div className="lg:col-span-7">
            <button
              type="button"
              onClick={() => onOpenArticle(dailyDiscovery.id)}
              className="block w-full h-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] cursor-pointer"
              aria-label={`Read Daily Discovery: ${dailyDiscovery.title}`}
            >
              <DiscoveryArtwork
                discovery={dailyDiscovery}
                aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[380px]"
                priority
                showCredit
              />
            </button>
          </div>

          <div className="lg:col-span-5 p-5 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57534E] dark:text-[#9CA3AF]">
                <span className="font-medium text-[#1D4ED8] dark:text-[#60A5FA] whitespace-nowrap">
                  {dailyCategory.shortName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums whitespace-nowrap">{dailyDiscovery.readingTimeMinutes} min read</span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">{dailyDiscovery.difficulty}</span>
                {isDailyCompleted && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium whitespace-nowrap">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Completed
                    </span>
                  </>
                )}
              </div>

              <h3 className="mt-3 font-editorial text-2xl sm:text-3xl font-semibold leading-snug text-[#171614] dark:text-[#F3F4F6] headline-balance">
                <button
                  type="button"
                  onClick={() => onOpenArticle(dailyDiscovery.id)}
                  className="text-left hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                >
                  {dailyDiscovery.title}
                </button>
              </h3>

              <p className="mt-3.5 text-sm sm:text-base leading-relaxed text-[#57534E] dark:text-[#9CA3AF]">
                {dailyDiscovery.hook}
              </p>
            </div>

            <div className="mt-7 pt-5 border-t border-[#E4DED2] dark:border-[#273140] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onOpenArticle(dailyDiscovery.id)}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Read Discovery</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onToggleBookmark(dailyDiscovery.id)}
                aria-label={
                  isDailyBookmarked
                    ? `Remove '${dailyDiscovery.title}' from saved`
                    : `Save '${dailyDiscovery.title}'`
                }
                aria-pressed={isDailyBookmarked}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#E4DED2] dark:border-[#273140] text-[#57534E] dark:text-[#9CA3AF] hover:text-[#171614] dark:hover:text-[#F3F4F6] hover:border-[#1D4ED8] transition-colors cursor-pointer"
              >
                <BookmarkIcon
                  className={`w-4 h-4 ${isDailyBookmarked ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </article>
      </section>

      {/* Fresh From the Lab (Automated Daily Discovery Feed) */}
      {freshDiscoveries.length > 0 && (
        <section aria-labelledby="fresh-from-lab-heading" className="pt-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2
                id="fresh-from-lab-heading"
                className="scroll-mt-24 font-editorial text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]"
              >
                Fresh From the Lab
              </h2>
              <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] mt-0.5">
                Recent research & agency dispatches synced for offline reading
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
              {freshDiscoveries.length} new {freshDiscoveries.length === 1 ? 'dispatch' : 'dispatches'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {freshDiscoveries.map((item) => {
              const cat = getCategoryById(item.categoryId);
              const saved = Boolean(userState.bookmarks[item.id]);
              const completed = Boolean(userState.readingProgress[item.id]?.completed);
              return (
                <article
                  key={item.id}
                  className="group flex flex-col rounded-xl overflow-hidden border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]"
                >
                  <button
                    type="button"
                    onClick={() => onOpenArticle(item.id)}
                    className="block w-full text-left cursor-pointer"
                    aria-label={`Read fresh discovery: ${item.title}`}
                  >
                    <DiscoveryArtwork discovery={item} aspectClass="aspect-[16/9]" />
                  </button>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#9CA3AF]">
                        <span className="font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                          {cat.shortName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.readingTimeMinutes} min read</span>
                        {item.discoveredDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{item.discoveredDate}</span>
                          </>
                        )}
                      </div>

                      {item.sourceType === 'preprint' && (
                        <div className="mt-2">
                          <PreprintBadge variant="card" />
                        </div>
                      )}

                      <h3 className="mt-2 font-editorial text-xl font-semibold leading-snug text-[#171614] dark:text-[#F3F4F6]">
                        <button
                          type="button"
                          onClick={() => onOpenArticle(item.id)}
                          className="text-left hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                        >
                          {item.title}
                        </button>
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#57534E] dark:text-[#9CA3AF] line-clamp-2">
                        {item.hook}
                      </p>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-[#E4DED2] dark:border-[#273140] flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(item.id)}
                        className="inline-flex items-center gap-1.5 font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        <span>{completed ? 'Read again' : 'Read dispatch'}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <div className="flex items-center gap-2">
                        <span className="text-[#57534E] dark:text-[#9CA3AF] tabular-nums">
                          {item.quizQuestions.length}Q quiz
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(item.id)}
                          aria-label={saved ? `Remove '${item.title}' from saved` : `Save '${item.title}'`}
                          aria-pressed={saved}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-md text-[#57534E] dark:text-[#9CA3AF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] cursor-pointer"
                        >
                          <BookmarkIcon
                            className={`w-4 h-4 ${saved ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Continue Reading */}
      {continueReading.length > 0 && (
        <section aria-labelledby="continue-reading-heading">
          <div className="flex items-baseline justify-between mb-4">
            <h2
              id="continue-reading-heading"
              className="font-editorial text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]"
            >
              Continue Reading
            </h2>
            <span className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
              Pick up where you paused
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {continueReading.map(({ discovery, progress }) => {
              const cat = getCategoryById(discovery.categoryId);
              return (
                <button
                  key={discovery.id}
                  type="button"
                  onClick={() => onOpenArticle(discovery.id)}
                  className="text-left p-5 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer"
                >
                  <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                    {cat.shortName} · {discovery.readingTimeMinutes} min
                  </p>
                  <h3 className="mt-1.5 font-editorial text-lg font-semibold text-[#171614] dark:text-[#F3F4F6] line-clamp-2">
                    {discovery.title}
                  </h3>
                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-[#57534E] dark:text-[#9CA3AF] mb-1">
                      <span>Reading progress</span>
                      <span className="font-mono tabular-nums">{progress.scrollPercent}%</span>
                    </div>
                    <div className="h-1 w-full rounded-full bg-[#E4DED2] dark:bg-[#273140] overflow-hidden">
                      <div
                        className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6]"
                        style={{ width: `${Math.max(10, progress.scrollPercent)}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Tier 2: Featured Deep Dive + Ranked Trending Discoveries */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pt-2">
        <div className="lg:col-span-7 flex flex-col">
          <h2 className="font-editorial text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6] mb-4">
            Featured Deep Dive
          </h2>

          <article className="group flex-1 flex flex-col rounded-xl overflow-hidden border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]">
            <button
              type="button"
              onClick={() => onOpenArticle(featuredDiscovery.id)}
              className="block w-full text-left cursor-pointer"
              aria-label={`Read featured article: ${featuredDiscovery.title}`}
            >
              <DiscoveryArtwork
                discovery={featuredDiscovery}
                aspectClass="aspect-[16/9]"
                priority
                showCredit
              />
            </button>
            <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                  <span className="font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                    {getCategoryById(featuredDiscovery.categoryId).name}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">{featuredDiscovery.readingTimeMinutes} min read</span>
                  <span aria-hidden="true"> · </span>
                  <span>{featuredDiscovery.difficulty}</span>
                </p>
                <h3 className="mt-2 font-editorial text-xl sm:text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6] headline-balance">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(featuredDiscovery.id)}
                    className="text-left hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                  >
                    {featuredDiscovery.title}
                  </button>
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#57534E] dark:text-[#9CA3AF]">
                  {featuredDiscovery.hook}
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-[#E4DED2] dark:border-[#273140] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenArticle(featuredDiscovery.id)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  <span>Open article</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                  {featuredDiscovery.quizQuestions.length} quiz questions
                </span>
              </div>
            </div>
          </article>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6] mb-4">
              Trending Discoveries
            </h2>
            <ol className="divide-y divide-[#E4DED2] dark:divide-[#273140] border-t border-b border-[#E4DED2] dark:border-[#273140]">
              {trendingDiscoveries.map((item, index) => {
                const cat = getCategoryById(item.categoryId);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onOpenArticle(item.id)}
                      className="w-full py-4 flex items-start gap-4 text-left group cursor-pointer"
                    >
                      <span className="font-mono tabular-nums text-sm font-medium text-[#57534E] dark:text-[#9CA3AF] pt-0.5 shrink-0">
                        0{index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                          {cat.shortName} · {item.readingTimeMinutes} min · {item.difficulty}
                        </p>
                        <h3 className="mt-1 font-editorial text-base font-semibold text-[#171614] dark:text-[#F3F4F6] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors leading-snug">
                          {item.title}
                        </h3>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="mt-6 p-5 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#F1EDE4] dark:bg-[#1C2430]">
            <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
              Daily Science Challenge · +20 XP
            </p>
            <p className="mt-1 font-editorial text-lg font-semibold text-[#171614] dark:text-[#F3F4F6]">
              {dailyChallengeDone
                ? 'Today’s challenge is complete.'
                : 'Test your instincts on six curated science questions.'}
            </p>
            <button
              type="button"
              onClick={onStartDailyQuiz}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#171614] dark:text-[#F3F4F6] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] min-h-[44px] cursor-pointer"
            >
              <span>{dailyChallengeDone ? 'Review or practice again' : 'Start Daily Challenge'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Recommended For You */}
      <section aria-labelledby="recommended-heading" className="pt-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <h2
            id="recommended-heading"
            className="font-editorial text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]"
          >
            Recommended For You
          </h2>
          <span className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
            Tailored offline from your interests, reading, and quizzes
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {recommendedDiscoveries.map((item) => {
            const cat = getCategoryById(item.categoryId);
            const saved = Boolean(userState.bookmarks[item.id]);
            return (
              <article
                key={item.id}
                className="group flex flex-col rounded-xl overflow-hidden border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]"
              >
                <button
                  type="button"
                  onClick={() => onOpenArticle(item.id)}
                  className="block w-full text-left cursor-pointer"
                  aria-label={`Read ${item.title}`}
                >
                  <DiscoveryArtwork discovery={item} aspectClass="aspect-[4/3]" />
                </button>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                      {cat.shortName} · {item.readingTimeMinutes} min
                    </p>
                    {item.sourceType === 'preprint' && (
                      <div className="mt-1.5">
                        <PreprintBadge variant="card" />
                      </div>
                    )}
                    <h3 className="mt-1.5 font-editorial text-base font-semibold leading-snug text-[#171614] dark:text-[#F3F4F6]">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(item.id)}
                        className="text-left hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                      >
                        {item.title}
                      </button>
                    </h3>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E4DED2] dark:border-[#273140] flex items-center justify-between text-xs">
                    <span className="text-[#57534E] dark:text-[#9CA3AF]">{item.difficulty}</span>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(item.id)}
                      aria-label={saved ? `Unsave '${item.title}'` : `Save '${item.title}'`}
                      className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-md text-[#57534E] dark:text-[#9CA3AF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] cursor-pointer"
                    >
                      <BookmarkIcon
                        className={`w-4 h-4 ${saved ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Explore Something New (Variety & Serendipity Section) */}
      {exploreSomethingNew.length > 0 && (
        <section aria-labelledby="explore-new-heading" className="pt-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
            <h2
              id="explore-new-heading"
              className="font-editorial text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]"
            >
              Explore Something New
            </h2>
            <span className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
              Fresh perspectives from less-visited disciplines
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {exploreSomethingNew.map((item) => {
              const cat = getCategoryById(item.categoryId);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenArticle(item.id)}
                  className="text-left p-5 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#F1EDE4]/60 dark:bg-[#151B24] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                      {cat.name} · {item.readingTimeMinutes} min
                    </p>
                    <h3 className="mt-2 font-editorial text-lg font-semibold leading-snug text-[#171614] dark:text-[#F3F4F6] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#57534E] dark:text-[#9CA3AF] line-clamp-2">
                      {item.hook}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#171614] dark:text-[#F3F4F6] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA]">
                    <span>Step outside your usual topics</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Explore Categories Directory */}
      <section aria-labelledby="categories-heading" className="pt-2">
        <div className="flex items-baseline justify-between mb-5">
          <h2
            id="categories-heading"
            className="font-editorial text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]"
          >
            Explore Categories
          </h2>
          <span className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
            8 scientific disciplines
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CATEGORIES.map((category) => {
            const count = discoveries.filter((d) => d.categoryId === category.id).length;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelectCategory(category.id)}
                className="text-left p-5 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer group"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                    {category.editorialLead}
                  </span>
                  <span className="font-mono tabular-nums text-xs text-[#57534E] dark:text-[#9CA3AF]">
                    {count}
                  </span>
                </div>
                <h3 className="mt-2 font-editorial text-lg font-semibold text-[#171614] dark:text-[#F3F4F6] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">
                  {category.name}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#57534E] dark:text-[#9CA3AF] line-clamp-2">
                  {category.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
