import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  RotateCcw,
  Shuffle,
  Target,
  Trophy,
  XCircle,
} from 'lucide-react';
import { CATEGORIES, getCategoryById } from '../../../shared/data/categories';
import {
  CategoryId,
  Discovery,
  PersistedUserState,
  QuizAnswerRecord,
} from '../../../shared/types/domain';
import {
  ActiveQuizSession,
  buildCategoryQuiz,
  buildDailyChallengeQuiz,
  buildRandomQuiz,
  buildReviewMissedQuiz,
  computeCategoryQuizStats,
  evaluateQuizAnswer,
  getMissedQuestionIds,
  summarizeQuizAnswers,
} from '../logic';

interface QuizScreenProps {
  discoveries: Discovery[];
  todayKey: string;
  userState: PersistedUserState;
  activeSession: ActiveQuizSession | null;
  onStartSession: (session: ActiveQuizSession) => void;
  onClearSession: () => void;
  onCompleteQuiz: (
    session: ActiveQuizSession,
    answers: QuizAnswerRecord[],
  ) => { xpAwarded: number; isRepeatAttempt: boolean };
}

export const QuizScreen: React.FC<QuizScreenProps> = ({
  discoveries,
  todayKey,
  userState,
  activeSession,
  onStartSession,
  onClearSession,
  onCompleteQuiz,
}) => {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<QuizAnswerRecord | null>(null);
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>([]);
  const [finishedResult, setFinishedResult] = useState<{
    session: ActiveQuizSession;
    answers: QuizAnswerRecord[];
    xpAwarded: number;
    isRepeatAttempt: boolean;
  } | null>(null);
  const [showReview, setShowReview] = useState(false);
  const completingRef = useRef(false);

  const resetPlayState = () => {
    setQuestionIndex(0);
    setSelectedOption(null);
    setSubmittedRecord(null);
    setAnswers([]);
    setFinishedResult(null);
    setShowReview(false);
    completingRef.current = false;
  };

  const launchSession = (session: ActiveQuizSession) => {
    resetPlayState();
    onStartSession(session);
  };

  const handleSubmitAnswer = () => {
    if (!activeSession || selectedOption === null || submittedRecord) return;
    const question = activeSession.questions[questionIndex];
    const record = evaluateQuizAnswer(question, selectedOption);
    setSubmittedRecord(record);
  };

  const handleNextQuestion = () => {
    if (!activeSession || !submittedRecord) return;
    const updatedAnswers = [...answers, submittedRecord];

    if (questionIndex + 1 < activeSession.questions.length) {
      setAnswers(updatedAnswers);
      setQuestionIndex(questionIndex + 1);
      setSelectedOption(null);
      setSubmittedRecord(null);
    } else {
      // Guard against rapid double-click completion
      if (completingRef.current) return;
      completingRef.current = true;
      const outcome = onCompleteQuiz(activeSession, updatedAnswers);
      setAnswers(updatedAnswers);
      setFinishedResult({
        session: activeSession,
        answers: updatedAnswers,
        xpAwarded: outcome.xpAwarded,
        isRepeatAttempt: outcome.isRepeatAttempt,
      });
    }
  };

  const handleRetry = () => {
    if (!finishedResult) return;
    const prev = finishedResult.session;
    if (prev.mode === 'random') {
      launchSession(buildRandomQuiz(discoveries, todayKey, prev.questions.length, Date.now()));
    } else if (prev.mode === 'category' && prev.categoryId) {
      const cat = getCategoryById(prev.categoryId);
      launchSession(
        buildCategoryQuiz(discoveries, prev.categoryId, cat.name, todayKey, prev.questions.length, Date.now() % 1000),
      );
    } else if (prev.mode === 'review-missed') {
      const nextReview = buildReviewMissedQuiz(discoveries, userState.quizAttempts, todayKey, 6);
      if (nextReview) {
        launchSession(nextReview);
      } else {
        resetPlayState();
        onClearSession();
      }
    } else {
      launchSession({ ...prev });
    }
  };

  // RESULTS VIEW
  if (finishedResult) {
    const summary = summarizeQuizAnswers(finishedResult.answers);
    return (
      <div className="max-w-3xl mx-auto space-y-8 pb-10">
        <div className="flex items-center justify-between gap-3 border-b border-[#E4DED2] dark:border-[#273140] pb-4">
          <button
            type="button"
            onClick={() => {
              resetPlayState();
              onClearSession();
            }}
            className="inline-flex items-center gap-2 min-h-[44px] text-sm font-medium text-[#57534E] dark:text-[#9CA3AF] hover:text-[#171614] dark:hover:text-[#F3F4F6] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Quiz Hub</span>
          </button>
          <span className="text-xs text-[#57534E] dark:text-[#9CA3AF] truncate">
            {finishedResult.session.title}
          </span>
        </div>

        <section className="p-6 sm:p-8 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold tracking-tight text-[#1D4ED8] dark:text-[#60A5FA]">
                Quiz Complete
              </p>
              <h1 className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
                {summary.isPerfect
                  ? 'Perfect score.'
                  : summary.accuracyPercent >= 70
                    ? 'Strong scientific recall.'
                    : 'Good practice—review the explanations below.'}
              </h1>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">XP Earned</p>
              <p className="font-mono tabular-nums text-2xl font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                +{finishedResult.xpAwarded} XP
              </p>
              {finishedResult.isRepeatAttempt && (
                <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] mt-0.5">
                  Practice repeat (XP already claimed)
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-[#E4DED2] dark:border-[#273140] grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Score</p>
              <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
                {summary.correctCount}/{summary.totalQuestions}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Accuracy</p>
              <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
                {summary.accuracyPercent}%
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Correct</p>
              <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-emerald-700 dark:text-emerald-400">
                {summary.correctCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Incorrect</p>
              <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-rose-700 dark:text-rose-400">
                {summary.incorrectCount}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleRetry}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Retry Quiz</span>
            </button>

            <button
              type="button"
              onClick={() => setShowReview((v) => !v)}
              aria-expanded={showReview}
              className="min-h-[44px] px-5 py-2.5 rounded-lg border border-[#E4DED2] dark:border-[#273140] text-sm font-medium text-[#171614] dark:text-[#F3F4F6] hover:border-[#1D4ED8] inline-flex items-center gap-2 cursor-pointer"
            >
              <Eye className="w-4 h-4" aria-hidden="true" />
              <span>{showReview ? 'Hide Answer Review' : 'Review Answers'}</span>
            </button>
          </div>
        </section>

        {showReview && (
          <section aria-label="Answer explanations" className="space-y-4">
            <h2 className="font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              Answer Review & Explanations
            </h2>
            {finishedResult.session.questions.map((q, idx) => {
              const rec = finishedResult.answers[idx];
              return (
                <div
                  key={q.id}
                  className="p-5 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium text-sm text-[#171614] dark:text-[#F3F4F6]">
                      <span className="font-mono tabular-nums text-[#57534E] dark:text-[#9CA3AF] mr-2">
                        Q{idx + 1}.
                      </span>
                      {q.question}
                    </p>
                    <span
                      className={`text-xs font-medium inline-flex items-center gap-1 shrink-0 ${
                        rec?.isCorrect
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {rec?.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          Correct
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" aria-hidden="true" />
                          Incorrect
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                    Your answer:{' '}
                    <span className="font-medium text-[#171614] dark:text-[#F3F4F6]">
                      {q.options[rec?.selectedIndex ?? 0]}
                    </span>
                    {!rec?.isCorrect && (
                      <>
                        {' · '}Correct answer:{' '}
                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                          {q.options[q.correctAnswerIndex]}
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-sm text-[#57534E] dark:text-[#D1D5DB] leading-relaxed">
                    {q.explanation}
                  </p>
                </div>
              );
            })}
          </section>
        )}
      </div>
    );
  }

  // ACTIVE QUESTION VIEW
  if (activeSession) {
    const currentQuestion = activeSession.questions[questionIndex];
    const total = activeSession.questions.length;
    const progressPct = Math.round(((questionIndex + (submittedRecord ? 1 : 0)) / total) * 100);

    return (
      <div className="max-w-2xl mx-auto space-y-6 pb-10">
        <div className="flex items-center justify-between gap-4 border-b border-[#E4DED2] dark:border-[#273140] pb-4">
          <button
            type="button"
            onClick={() => {
              resetPlayState();
              onClearSession();
            }}
            className="inline-flex items-center gap-2 min-h-[44px] text-sm font-medium text-[#57534E] dark:text-[#9CA3AF] hover:text-[#171614] dark:hover:text-[#F3F4F6] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Exit Quiz</span>
          </button>

          <div className="text-right min-w-0">
            <p className="text-xs font-medium text-[#171614] dark:text-[#F3F4F6] truncate">
              {activeSession.title}
            </p>
            <p className="text-xs font-mono tabular-nums text-[#57534E] dark:text-[#9CA3AF]">
              Question {questionIndex + 1} of {total}
            </p>
          </div>
        </div>

        <div className="h-1.5 w-full rounded-full bg-[#E4DED2] dark:bg-[#273140] overflow-hidden">
          <div
            className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <section className="p-5 sm:p-8 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24]">
          <h1 className="font-editorial text-xl sm:text-2xl font-semibold leading-snug text-[#171614] dark:text-[#F3F4F6]">
            {currentQuestion.question}
          </h1>

          <div role="radiogroup" aria-label="Answer choices" className="mt-6 space-y-3">
            {currentQuestion.options.map((option, idx) => {
              const isSelected = selectedOption === idx;
              const isRevealed = Boolean(submittedRecord);
              const isCorrectOption = isRevealed && idx === currentQuestion.correctAnswerIndex;
              const isWrongSelection = isRevealed && isSelected && !submittedRecord?.isCorrect;

              let borderClass =
                'border-[#E4DED2] dark:border-[#273140] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6]';
              let bgClass = 'bg-[#F8F6F1] dark:bg-[#0D1117]';

              if (!isRevealed && isSelected) {
                borderClass = 'border-[#1D4ED8] dark:border-[#3B82F6] ring-1 ring-[#1D4ED8] dark:ring-[#3B82F6]';
                bgClass = 'bg-[#1D4ED8]/5 dark:bg-[#3B82F6]/10';
              } else if (isCorrectOption) {
                borderClass = 'border-emerald-700 dark:border-emerald-400';
                bgClass = 'bg-emerald-50 dark:bg-emerald-950/30';
              } else if (isWrongSelection) {
                borderClass = 'border-rose-700 dark:border-rose-400';
                bgClass = 'bg-rose-50 dark:bg-rose-950/30';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isRevealed}
                  onClick={() => setSelectedOption(idx)}
                  className={`w-full min-h-[52px] px-4 py-3.5 rounded-lg border text-left text-sm transition-colors flex items-center justify-between gap-3 ${borderClass} ${bgClass} ${
                    isRevealed ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <span className="flex items-start gap-3">
                    <span className="font-mono text-xs font-semibold text-[#57534E] dark:text-[#9CA3AF] pt-0.5">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span className="text-[#171614] dark:text-[#F3F4F6] font-medium">
                      {option}
                    </span>
                  </span>

                  {isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      Correct
                    </span>
                  )}
                  {isWrongSelection && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-400 shrink-0">
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      Selected
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {submittedRecord && (
            <div
              role="status"
              className="mt-6 p-4 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#F1EDE4] dark:bg-[#1C2430]"
            >
              <p
                className={`text-xs font-semibold tracking-tight ${
                  submittedRecord.isCorrect
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {submittedRecord.isCorrect ? 'Correct Answer' : 'Not Quite'}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#171614] dark:text-[#E5E7EB]">
                {currentQuestion.explanation}
              </p>
            </div>
          )}

          <div className="mt-6 flex justify-end">
            {!submittedRecord ? (
              <button
                type="button"
                disabled={selectedOption === null}
                onClick={handleSubmitAnswer}
                className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] text-white text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer"
              >
                Submit Answer
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextQuestion}
                className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#171614] dark:bg-[#F3F4F6] text-[#F8F6F1] dark:text-[#0D1117] text-sm font-medium inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span>{questionIndex + 1 < total ? 'Next Question' : 'View Results'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      </div>
    );
  }

  // QUIZ HUB VIEW
  const totalAttempts = userState.quizAttempts.length;
  const analytics = computeCategoryQuizStats(discoveries, userState.quizAttempts);
  const missedIds = getMissedQuestionIds(userState.quizAttempts);
  const dailyDone = userState.statistics.completedDailyChallengeDates.includes(todayKey);

  return (
    <div className="space-y-9 pb-8">
      <header className="border-b border-[#E4DED2] dark:border-[#273140] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
            Science Quizzes
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#57534E] dark:text-[#9CA3AF] max-w-2xl">
            Reinforce what you read across {discoveries.reduce((sum, d) => sum + d.quizQuestions.length, 0)}{' '}
            original questions—every answer paired with a clear scientific explanation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 sm:gap-6 text-sm shrink-0">
          <div>
            <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Quizzes</p>
            <p className="font-mono tabular-nums text-xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              {totalAttempts}
            </p>
          </div>
          <div className="border-l border-[#E4DED2] dark:border-[#273140] pl-5">
            <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Questions</p>
            <p className="font-mono tabular-nums text-xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              {analytics.totalQuestionsAnswered}
            </p>
          </div>
          <div className="border-l border-[#E4DED2] dark:border-[#273140] pl-5">
            <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">Accuracy</p>
            <p className="font-mono tabular-nums text-xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              {analytics.overallAccuracy}%
            </p>
          </div>
        </div>
      </header>

      {/* Primary Quiz Modes: Daily Challenge, Random Mix, Review Missed */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-6 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                Daily Challenge · +20 XP
              </span>
              <span className="font-mono tabular-nums text-[#57534E] dark:text-[#9CA3AF]">
                {todayKey}
              </span>
            </div>
            <h2 className="mt-2 font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              Today’s Six-Question Set
            </h2>
            <p className="mt-2 text-sm text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">
              A fresh cross-disciplinary set for today’s date. Score 100% for an extra +10 XP bonus.
            </p>
          </div>
          <div className="mt-5">
            <button
              type="button"
              onClick={() => launchSession(buildDailyChallengeQuiz(discoveries, todayKey, 6))}
              className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trophy className="w-4 h-4" aria-hidden="true" />
              <span>{dailyDone ? 'Replay Daily Challenge' : 'Start Daily Challenge'}</span>
            </button>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-[#57534E] dark:text-[#9CA3AF]">
              Random Mix · +15 XP
            </p>
            <h2 className="mt-2 font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              Cross-Discipline Mix
            </h2>
            <p className="mt-2 text-sm text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">
              Six randomized questions spanning space, biology, physics, history, and technology.
            </p>
          </div>
          <div className="mt-5">
            <button
              type="button"
              onClick={() => launchSession(buildRandomQuiz(discoveries, todayKey, 6, Date.now()))}
              className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117] hover:border-[#1D4ED8] text-sm font-medium text-[#171614] dark:text-[#F3F4F6] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Shuffle className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>Start Random Quiz</span>
            </button>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
              Targeted Review · {missedIds.length} waiting
            </p>
            <h2 className="mt-2 font-editorial text-xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
              Review Missed Questions
            </h2>
            <p className="mt-2 text-sm text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">
              {missedIds.length > 0
                ? 'Practice concepts you missed previously. Answering correctly clears them from your queue.'
                : 'No missed questions right now. Any question you miss in a quiz appears here for spaced review.'}
            </p>
          </div>
          <div className="mt-5">
            <button
              type="button"
              disabled={missedIds.length === 0}
              onClick={() => {
                const session = buildReviewMissedQuiz(discoveries, userState.quizAttempts, todayKey, 6);
                if (session) launchSession(session);
              }}
              className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-lg border border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117] hover:border-[#1D4ED8] disabled:opacity-45 disabled:cursor-not-allowed text-sm font-medium text-[#171614] dark:text-[#F3F4F6] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Target className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>{missedIds.length > 0 ? `Review ${Math.min(6, missedIds.length)} Missed` : 'All Caught Up'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Strongest & Weakest Category Learning Insights */}
      {analytics.strongestCategory && (
        <section className="p-5 sm:p-6 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#F1EDE4]/70 dark:bg-[#151B24] grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <p className="text-xs font-medium text-[#57534E] dark:text-[#9CA3AF]">
              Strongest Discipline
            </p>
            <p className="mt-1 font-editorial text-lg font-semibold text-[#171614] dark:text-[#F3F4F6]">
              {analytics.strongestCategory.categoryName}
            </p>
            <p className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
              {analytics.strongestCategory.accuracyPercent}% accuracy ({analytics.strongestCategory.correct}/
              {analytics.strongestCategory.answered})
            </p>
          </div>

          {analytics.weakestCategory && (
            <div className="md:border-l md:border-[#E4DED2] dark:md:border-[#273140] md:pl-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#57534E] dark:text-[#9CA3AF]">
                  Suggested Review Topic
                </p>
                <p className="mt-1 font-editorial text-lg font-semibold text-[#171614] dark:text-[#F3F4F6]">
                  {analytics.weakestCategory.categoryName}
                </p>
                <p className="text-xs font-mono tabular-nums text-[#57534E] dark:text-[#9CA3AF] mt-0.5">
                  {analytics.weakestCategory.accuracyPercent}% accuracy ({analytics.weakestCategory.correct}/
                  {analytics.weakestCategory.answered})
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const cat = getCategoryById(analytics.weakestCategory!.categoryId);
                  launchSession(
                    buildCategoryQuiz(discoveries, cat.id, cat.name, todayKey, 6, Date.now() % 500),
                  );
                }}
                className="min-h-[42px] px-4 py-2 rounded-lg border border-[#1D4ED8] text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#1D4ED8]/10 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Practice Topic
              </button>
            </div>
          )}
        </section>
      )}

      {/* Category Quizzes */}
      <section aria-labelledby="category-quizzes-heading">
        <h2
          id="category-quizzes-heading"
          className="font-editorial text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6] mb-4"
        >
          Category Quizzes
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CATEGORIES.map((cat) => {
            const qCount = discoveries
              .filter((d) => d.categoryId === cat.id)
              .reduce((sum, d) => sum + d.quizQuestions.length, 0);
            const stat = analytics.perCategory.find((s) => s.categoryId === cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  launchSession(
                    buildCategoryQuiz(discoveries, cat.id as CategoryId, cat.name, todayKey, 6, Date.now() % 100),
                  )
                }
                className="text-left p-5 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer group"
              >
                <div className="flex items-baseline justify-between gap-2 text-xs font-mono tabular-nums text-[#57534E] dark:text-[#9CA3AF]">
                  <span>{qCount} questions</span>
                  {stat && <span>{stat.accuracyPercent}% acc</span>}
                </div>
                <h3 className="mt-1.5 font-editorial text-lg font-semibold text-[#171614] dark:text-[#F3F4F6] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">
                  {cat.name}
                </h3>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                  <span>Start 6-question quiz</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quiz History */}
      <section aria-labelledby="quiz-history-heading">
        <h2
          id="quiz-history-heading"
          className="font-editorial text-2xl font-semibold text-[#171614] dark:text-[#F3F4F6] mb-4"
        >
          Recent Quiz History
        </h2>
        {userState.quizAttempts.length === 0 ? (
          <div className="p-8 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] text-center text-sm text-[#57534E] dark:text-[#9CA3AF]">
            No completed quizzes yet. Start the Daily Challenge or pick any science category above.
          </div>
        ) : (
          <div className="rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] divide-y divide-[#E4DED2] dark:divide-[#273140]">
            {userState.quizAttempts.slice(0, 8).map((attempt) => {
              const label =
                attempt.mode === 'daily'
                  ? 'Daily Science Challenge'
                  : attempt.mode === 'review-missed'
                    ? 'Review Missed Questions'
                    : attempt.mode === 'category' && attempt.categoryId
                      ? `${getCategoryById(attempt.categoryId).name} Quiz`
                      : attempt.mode === 'article'
                        ? 'Article Check'
                        : 'Random Science Mix';
              return (
                <div
                  key={attempt.id}
                  className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-[#171614] dark:text-[#F3F4F6]">{label}</p>
                    <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] font-mono tabular-nums">
                      {attempt.dateKey}
                    </p>
                  </div>
                  <div className="flex items-center gap-5 font-mono tabular-nums text-xs">
                    <span className="text-[#171614] dark:text-[#F3F4F6] font-semibold">
                      {attempt.correctCount}/{attempt.totalQuestions} ({attempt.accuracyPercent}%)
                    </span>
                    <span className="text-[#1D4ED8] dark:text-[#60A5FA] font-medium">
                      +{attempt.xpEarned} XP
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
