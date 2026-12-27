import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Compass,
  HelpCircle,
  Home,
  Settings as SettingsIcon,
  User,
  X,
} from 'lucide-react';
import { ArticleScreen } from '../features/article';
import {
  DEFAULT_EXPLORE_FILTERS,
  ExploreFilters,
  ExploreScreen,
} from '../features/explore';
import { HomeScreen } from '../features/home';
import { LibraryScreen } from '../features/library';
import { OnboardingFlow } from '../features/onboarding';
import { ProfileScreen } from '../features/profile';
import {
  ActiveQuizSession,
  buildArticleQuiz,
  buildDailyChallengeQuiz,
  QuizScreen,
} from '../features/quiz';
import { SettingsScreen } from '../features/settings';
import { BrandMark } from '../shared/components/BrandMark';
import { OfflineIndicator } from '../shared/pwa/PWAInstallButton';
import { PWAUpdateBanner } from '../shared/pwa/PWAUpdateBanner';
import { CategoryId, Discovery, NavigationTab } from '../shared/types/domain';
import { useCuriosityState } from './useCuriosityState';

type ViewState =
  | { type: 'tab'; tab: NavigationTab }
  | { type: 'article'; discoveryId: string; returnTab: NavigationTab }
  | { type: 'settings'; returnTab: NavigationTab };

const NAV_ITEMS: { id: NavigationTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'explore', label: 'Explore', Icon: Compass },
  { id: 'quiz', label: 'Quiz', Icon: HelpCircle },
  { id: 'library', label: 'Library', Icon: BookOpen },
  { id: 'profile', label: 'Profile', Icon: User },
];

function shouldBypassOnboardingByQuery(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export const AppShell: React.FC = () => {
  const state = useCuriosityState();
  const [view, setView] = useState<ViewState>({ type: 'tab', tab: 'home' });
  const [exploreFilters, setExploreFilters] = useState<ExploreFilters>({
    ...DEFAULT_EXPLORE_FILTERS,
  });
  const [activeQuizSession, setActiveQuizSession] = useState<ActiveQuizSession | null>(null);
  const [editingInterests, setEditingInterests] = useState(false);
  const [onboardingDismissed, setOnboardingDismissed] = useState(() => shouldBypassOnboardingByQuery());

  const showOnboarding =
    editingInterests || (!state.userState.personalization.onboardingCompleted && !onboardingDismissed);

  const activeTab: NavigationTab =
    view.type === 'tab' ? view.tab : view.returnTab;

  // Support browser / Android hardware Back navigation cleanly
  useEffect(() => {
    const handlePopState = () => {
      setView((current) => {
        if (current.type === 'article' || current.type === 'settings') {
          return { type: 'tab', tab: current.returnTab };
        }
        return current;
      });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToTab = (tab: NavigationTab) => {
    setView({ type: 'tab', tab });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openArticle = (discoveryId: string) => {
    const target = state.allDiscoveries.find((d) => d.id === discoveryId);
    if (target) {
      state.recordExploredTopic(target.tags);
    }
    window.history.pushState({ article: discoveryId }, '');
    setView({ type: 'article', discoveryId, returnTab: activeTab });
  };

  const openSettings = () => {
    window.history.pushState({ settings: true }, '');
    setView({ type: 'settings', returnTab: activeTab });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const goBackFromDetail = () => {
    setView({ type: 'tab', tab: activeTab });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectCategory = (categoryId: CategoryId) => {
    setExploreFilters({
      ...DEFAULT_EXPLORE_FILTERS,
      categoryId,
    });
    navigateToTab('explore');
  };

  const handleStartDailyQuiz = () => {
    const session = buildDailyChallengeQuiz(state.allDiscoveries, state.todayKey, 6);
    setActiveQuizSession(session);
    navigateToTab('quiz');
  };

  const handleStartArticleQuiz = (discovery: Discovery) => {
    const session = buildArticleQuiz(discovery, state.todayKey);
    setActiveQuizSession(session);
    navigateToTab('quiz');
  };

  const currentArticle =
    view.type === 'article'
      ? state.allDiscoveries.find((d) => d.id === view.discoveryId) ?? state.dailyDiscovery
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F1] text-[#171614] dark:bg-[#0D1117] dark:text-[#F3F4F6] transition-colors duration-200 overflow-x-clip">
      {/* Desktop 3-Zone Editorial Top Bar (strictly hidden below md) */}
      <header className="hidden md:block sticky top-0 z-30 border-b border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1]/95 dark:bg-[#0D1117]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigateToTab('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-md"
          >
            <BrandMark className="w-7 h-7" />
            <span className="font-editorial text-xl font-bold tracking-tight text-[#171614] dark:text-[#F3F4F6]">
              Curiosity
            </span>
          </button>

          <nav aria-label="Primary navigation" className="flex items-center gap-7">
            {NAV_ITEMS.map(({ id, label }) => {
              const isCurrent = view.type === 'tab' && view.tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigateToTab(id)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
                    isCurrent
                      ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#171614] dark:text-[#F3F4F6]'
                      : 'border-transparent text-[#57534E] dark:text-[#9CA3AF] hover:text-[#171614] dark:hover:text-[#F3F4F6]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleStartDailyQuiz}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Daily Quiz
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Sticky Top Bar (52px) */}
      <header className="md:hidden sticky top-0 z-30 h-[52px] border-b border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1]/95 dark:bg-[#0D1117]/95 backdrop-blur-md px-4 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigateToTab('home')}
          className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BrandMark className="w-6 h-6" />
          <span className="font-editorial text-lg font-bold tracking-tight text-[#171614] dark:text-[#F3F4F6]">
            Curiosity
          </span>
        </button>

        <button
          type="button"
          onClick={openSettings}
          aria-label="Open Settings"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#57534E] dark:text-[#9CA3AF] hover:text-[#171614] dark:hover:text-[#F3F4F6] cursor-pointer"
        >
          <SettingsIcon className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24 md:pb-12">
        {view.type === 'article' && currentArticle && (
          <ArticleScreen
            discovery={currentArticle}
            allDiscoveries={state.allDiscoveries}
            userState={state.userState}
            onBack={goBackFromDetail}
            onOpenArticle={openArticle}
            onToggleBookmark={state.toggleBookmark}
            onAssignCollection={state.assignCollection}
            onMarkCompleted={state.markArticleCompleted}
            onUpdateScrollProgress={state.updateScrollProgress}
            onChangeTextSize={(size) => state.updatePreferences({ textSize: size })}
            onStartArticleQuiz={handleStartArticleQuiz}
          />
        )}

        {view.type === 'settings' && (
          <SettingsScreen
            userState={state.userState}
            totalDiscoveryCount={state.allDiscoveries.length}
            isSyncingDailyFeed={state.isSyncingDailyFeed}
            onBack={goBackFromDetail}
            onUpdatePreferences={state.updatePreferences}
            onUpdateDailyFeedSettings={state.updateDailyFeedSettings}
            onCheckForNewDiscoveries={state.checkForNewDiscoveries}
            onClearReadingHistory={state.clearReadingHistory}
            onResetPersonalization={state.resetPersonalization}
            onReplayOnboarding={() => setEditingInterests(true)}
            onImportDiscoveries={state.importDiscoveries}
            onClearImportedDiscoveries={state.clearImportedDiscoveries}
          />
        )}

        {view.type === 'tab' && view.tab === 'home' && (
          <HomeScreen
            discoveries={state.allDiscoveries}
            dailyDiscovery={state.dailyDiscovery}
            todayKey={state.todayKey}
            userState={state.userState}
            newlySyncedCount={state.newlySyncedCount}
            onDismissSyncBanner={state.dismissSyncBanner}
            onOpenArticle={openArticle}
            onToggleBookmark={state.toggleBookmark}
            onSelectCategory={handleSelectCategory}
            onStartDailyQuiz={handleStartDailyQuiz}
          />
        )}

        {view.type === 'tab' && view.tab === 'explore' && (
          <ExploreScreen
            discoveries={state.allDiscoveries}
            userState={state.userState}
            filters={exploreFilters}
            onChangeFilters={setExploreFilters}
            onOpenArticle={openArticle}
            onToggleBookmark={state.toggleBookmark}
          />
        )}

        {view.type === 'tab' && view.tab === 'quiz' && (
          <QuizScreen
            discoveries={state.allDiscoveries}
            todayKey={state.todayKey}
            userState={state.userState}
            activeSession={activeQuizSession}
            onStartSession={setActiveQuizSession}
            onClearSession={() => setActiveQuizSession(null)}
            onCompleteQuiz={state.completeQuiz}
          />
        )}

        {view.type === 'tab' && view.tab === 'library' && (
          <LibraryScreen
            discoveries={state.allDiscoveries}
            userState={state.userState}
            onOpenArticle={openArticle}
            onToggleBookmark={state.toggleBookmark}
            onCreateCollection={state.createCollection}
            onDeleteCollection={state.deleteCollection}
            onGoToExplore={() => navigateToTab('explore')}
          />
        )}

        {view.type === 'tab' && view.tab === 'profile' && (
          <ProfileScreen
            discoveries={state.allDiscoveries}
            todayKey={state.todayKey}
            userState={state.userState}
            isSyncingDailyFeed={state.isSyncingDailyFeed}
            onCheckForNewDiscoveries={state.checkForNewDiscoveries}
            onOpenSettings={openSettings}
          />
        )}
      </main>

      {/* Quiet Editorial Desktop Footer */}
      <footer className="hidden md:block border-t border-[#E4DED2] dark:border-[#273140] py-6">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-[#57534E] dark:text-[#9CA3AF]">
          <span>Curiosity · Daily Science & Knowledge Discovery</span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={openSettings}
              className="hover:text-[#171614] dark:hover:text-[#F3F4F6] cursor-pointer"
            >
              Privacy & Settings
            </button>
            <span className="font-mono tabular-nums">v2.0.0 · Offline-First</span>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed 5-Tab Bottom Navigation Bar (64px; combined sticky <= 14.5% on 800px height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF]/95 dark:bg-[#151B24]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isCurrent = activeTab === id && view.type !== 'settings';
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigateToTab(id)}
                aria-current={isCurrent ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                  isCurrent
                    ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                    : 'text-[#57534E] dark:text-[#9CA3AF]'
                }`}
              >
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2.5px] rounded-b-full bg-[#1D4ED8] dark:bg-[#60A5FA]"
                  />
                )}
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] font-medium leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* First-Launch Onboarding / Edit Science Interests */}
      {showOnboarding && (
        <OnboardingFlow
          initialInterests={state.userState.personalization.selectedInterests}
          initialStep={editingInterests ? 2 : 0}
          onComplete={(selectedInterests) => {
            state.completeOnboarding(selectedInterests);
            setEditingInterests(false);
            setOnboardingDismissed(true);
          }}
          onSkip={() => {
            state.completeOnboarding(state.userState.personalization.selectedInterests);
            setEditingInterests(false);
            setOnboardingDismissed(true);
          }}
        />
      )}

      {/* Achievement Unlocked Notification Toast */}
      {state.unlockedToast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm rounded-xl border border-[#1D4ED8]/40 bg-[#FFFFFF] dark:bg-[#151B24] p-4 shadow-lg flex items-start gap-3 animate-fade-in"
        >
          <Award className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
              Achievement Unlocked
            </p>
            <p className="font-editorial text-sm font-semibold text-[#171614] dark:text-[#F3F4F6] mt-0.5">
              {state.unlockedToast.title}
            </p>
            <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] mt-0.5">
              {state.unlockedToast.description}
            </p>
          </div>
          <button
            type="button"
            onClick={state.dismissUnlockedToast}
            aria-label="Dismiss achievement notification"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-[#57534E] hover:text-[#171614] dark:text-[#9CA3AF] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <PWAUpdateBanner />
      <OfflineIndicator />
    </div>
  );
};
