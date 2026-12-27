import React, { useState } from 'react';
import { Award, Calendar, CheckCircle2, Flame, RefreshCw, Settings as SettingsIcon } from 'lucide-react';
import {
  computeAchievementProgress,
  computeCategoryMastery,
  computeWeeklySummary,
  getLevelProgress,
  getNextReadingMilestone,
} from '../../../shared/gamification/engine';
import { PWAInstallButton } from '../../../shared/pwa/PWAInstallButton';
import { Discovery, PersistedUserState } from '../../../shared/types/domain';
import { computeCategoryQuizStats } from '../../quiz';

interface ProfileScreenProps {
  discoveries: Discovery[];
  todayKey: string;
  userState: PersistedUserState;
  isSyncingDailyFeed: boolean;
  onCheckForNewDiscoveries: () => Promise<string>;
  onOpenSettings: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  discoveries,
  todayKey,
  userState,
  isSyncingDailyFeed,
  onCheckForNewDiscoveries,
  onOpenSettings,
}) => {
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const levelInfo = getLevelProgress(userState.statistics.totalXp);
  const achievements = computeAchievementProgress(userState, discoveries);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const weekly = computeWeeklySummary(userState, todayKey);
  const mastery = computeCategoryMastery(discoveries, userState.statistics.completedArticleIds);
  const quizStats = computeCategoryQuizStats(discoveries, userState.quizAttempts);
  const completedCount = userState.statistics.completedArticleIds.length;
  const milestone = getNextReadingMilestone(completedCount);

  const handleCheckFeed = async () => {
    const message = await onCheckForNewDiscoveries();
    setSyncNotice(message);
    window.setTimeout(() => setSyncNotice(null), 4500);
  };

  return (
    <div className="space-y-9 pb-8">
      <header className="border-b border-[#E4DED2] dark:border-[#273140] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
            Local Learner Profile · No Account Required
          </p>
          <h1 className="mt-1 font-editorial text-3xl sm:text-4xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
            Level {levelInfo.level} — {levelInfo.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={() => void handleCheckFeed()}
            disabled={isSyncingDailyFeed}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-sm font-medium text-[#171614] dark:text-[#F3F4F6] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] disabled:opacity-60 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] ${isSyncingDailyFeed ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isSyncingDailyFeed ? 'Checking…' : 'Check for New Discoveries'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[44px] px-4 py-2 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-sm font-medium text-[#171614] dark:text-[#F3F4F6] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <SettingsIcon className="w-4 h-4" aria-hidden="true" />
            <span>Settings</span>
          </button>
        </div>
      </header>

      {syncNotice && (
        <div
          role="status"
          className="px-4 py-3 rounded-lg border border-[#1D4ED8]/30 bg-[#1D4ED8]/10 text-sm font-medium text-[#1D4ED8] dark:text-[#93C5FD]"
        >
          {syncNotice}
        </div>
      )}

      {/* Level Progression & Core Metrics */}
      <section className="p-5 sm:p-8 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              Experience Progression
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] mt-1">
              +10 XP per article · +15 XP per quiz · +10 XP perfect bonus · +20 XP daily challenge
            </p>
          </div>
          <p className="font-mono tabular-nums text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
            {levelInfo.currentLevelXp} / {levelInfo.xpRequiredForNext} XP to Level {levelInfo.level + 1}
          </p>
        </div>

        <div className="mt-4 h-2.5 w-full rounded-full bg-[#E4DED2] dark:bg-[#273140] overflow-hidden">
          <div
            className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-300"
            style={{ width: `${levelInfo.progressPercent}%` }}
          />
        </div>

        <div className="mt-7 pt-6 border-t border-[#E4DED2] dark:border-[#273140] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
          <div>
            <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Total XP</p>
            <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              {userState.statistics.totalXp}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Discoveries Read</p>
            <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              {completedCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Questions Answered</p>
            <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              {quizStats.totalQuestionsAnswered}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Quiz Accuracy</p>
            <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              {quizStats.overallAccuracy}%
            </p>
          </div>
          <div>
            <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Current Streak</p>
            <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6] inline-flex items-center gap-1">
              <Flame className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              {userState.statistics.currentStreak}d
            </p>
          </div>
          <div>
            <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Longest Streak</p>
            <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              {userState.statistics.longestStreak}d
            </p>
          </div>
        </div>
      </section>

      {/* Weekly Learning Summary & Reading Milestone */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 p-5 sm:p-6 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>Weekly Learning Summary</span>
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#57534E] dark:text-[#9CA3AF]">
              {weekly.activeDaysCount}/7 active days
            </span>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-2">
            {weekly.days.map((day) => (
              <div key={day.dateKey} className="flex flex-col items-center gap-1.5">
                <div
                  title={`${day.dateKey}: ${day.active ? 'Active' : 'Rest day'}`}
                  className={`w-full h-9 rounded-lg border transition-colors ${
                    day.active
                      ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] border-[#1D4ED8] dark:border-[#3B82F6]'
                      : 'bg-[#F8F6F1] dark:bg-[#0D1117] border-[#E4DED2] dark:border-[#273140]'
                  }`}
                />
                <span className="text-[11px] font-mono text-[#57534E] dark:text-[#9CA3AF]">
                  {day.shortLabel}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-[#E4DED2] dark:border-[#273140] grid grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-[#57534E] dark:text-[#9CA3AF]">Articles (7d)</p>
              <p className="mt-0.5 font-mono tabular-nums text-base font-semibold text-[#171614] dark:text-[#F3F4F6]">
                {weekly.articlesReadThisWeek}
              </p>
            </div>
            <div>
              <p className="text-[#57534E] dark:text-[#9CA3AF]">Quizzes (7d)</p>
              <p className="mt-0.5 font-mono tabular-nums text-base font-semibold text-[#171614] dark:text-[#F3F4F6]">
                {weekly.quizzesThisWeek}
              </p>
            </div>
            <div>
              <p className="text-[#57534E] dark:text-[#9CA3AF]">XP (7d)</p>
              <p className="mt-0.5 font-mono tabular-nums text-base font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                +{weekly.xpEarnedThisWeek}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 p-5 sm:p-6 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#F1EDE4]/70 dark:bg-[#151B24] flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
              Next Reading Milestone
            </p>
            <h2 className="mt-1 font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              {completedCount} of {milestone.nextTarget} Discoveries
            </h2>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#9CA3AF]">{milestone.label}</p>
            <div className="mt-4 h-2 w-full rounded-full bg-[#E4DED2] dark:bg-[#273140] overflow-hidden">
              <div
                className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.round((completedCount / milestone.nextTarget) * 100))}%`,
                }}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E4DED2] dark:border-[#273140] space-y-1.5 text-xs">
            <p className="text-[#57534E] dark:text-[#9CA3AF]">
              Strongest quiz subject:{' '}
              <span className="font-semibold text-[#171614] dark:text-[#F3F4F6]">
                {quizStats.strongestCategory
                  ? `${quizStats.strongestCategory.categoryName} (${quizStats.strongestCategory.accuracyPercent}%)`
                  : 'Take a quiz to unlock insights'}
              </span>
            </p>
            {quizStats.weakestCategory && (
              <p className="text-[#57534E] dark:text-[#9CA3AF]">
                Needs review:{' '}
                <span className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                  {quizStats.weakestCategory.categoryName} ({quizStats.weakestCategory.accuracyPercent}%)
                </span>
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 10 Achievements Grid */}
      <section aria-labelledby="achievements-heading">
        <div className="flex items-baseline justify-between mb-4">
          <h2
            id="achievements-heading"
            className="font-editorial text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]"
          >
            Achievements
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#57534E] dark:text-[#9CA3AF]">
            {unlockedCount}/{achievements.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {achievements.map((item) => {
            const pct = Math.min(100, Math.round((item.current / item.definition.target) * 100));
            return (
              <div
                key={item.definition.id}
                className={`p-5 rounded-xl border transition-colors ${
                  item.unlocked
                    ? 'border-[#1D4ED8]/40 dark:border-[#3B82F6]/40 bg-[#FFFFFF] dark:bg-[#151B24]'
                    : 'border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF]/70 dark:bg-[#151B24]/70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Award
                      className={`w-5 h-5 shrink-0 ${
                        item.unlocked
                          ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'text-[#57534E]/50 dark:text-[#9CA3AF]/40'
                      }`}
                      aria-hidden="true"
                    />
                    <h3 className="font-editorial text-base font-semibold text-[#171614] dark:text-[#F3F4F6]">
                      {item.definition.title}
                    </h3>
                  </div>
                  {item.unlocked && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Unlocked
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[#57534E] dark:text-[#9CA3AF]">
                  {item.definition.description}
                </p>

                <div className="mt-4">
                  <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#57534E] dark:text-[#9CA3AF] mb-1">
                    <span>Progress</span>
                    <span>
                      {item.current}/{item.definition.target}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#E4DED2] dark:bg-[#273140] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        item.unlocked ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-[#1D4ED8] dark:bg-[#3B82F6]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Discipline Mastery Breakdown */}
      <section aria-labelledby="discipline-stats-heading">
        <h2
          id="discipline-stats-heading"
          className="font-editorial text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6] mb-4"
        >
          Category Mastery by Discipline
        </h2>
        <div className="rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] divide-y divide-[#E4DED2] dark:divide-[#273140]">
          {mastery.map((cat) => (
            <div key={cat.categoryId} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="sm:w-60 shrink-0 flex items-baseline justify-between sm:block">
                <p className="text-sm font-medium text-[#171614] dark:text-[#F3F4F6]">
                  {cat.categoryName}
                </p>
                <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                  {cat.tier}
                </p>
              </div>
              <div className="flex-1 h-2 rounded-full bg-[#E4DED2] dark:bg-[#273140] overflow-hidden">
                <div
                  className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-300"
                  style={{ width: `${cat.percent}%` }}
                />
              </div>
              <div className="sm:w-24 text-left sm:text-right font-mono tabular-nums text-xs text-[#57534E] dark:text-[#9CA3AF]">
                {cat.completedCount}/{cat.totalCount} read
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
