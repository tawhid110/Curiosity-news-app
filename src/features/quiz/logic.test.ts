import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildArticleQuiz,
  buildCategoryQuiz,
  buildDailyChallengeQuiz,
  buildRandomQuiz,
  buildReviewMissedQuiz,
  computeCategoryQuizStats,
  evaluateQuizAnswer,
  getMissedQuestionIds,
  shuffleQuestionOptions,
  summarizeQuizAnswers,
} from './logic';
import { BUILT_IN_DISCOVERIES } from '../../shared/data/discoveries';
import { QuizAttempt } from '../../shared/types/domain';

test('daily challenge quiz is deterministic for the same calendar date and changes on another date', () => {
  const day1a = buildDailyChallengeQuiz(BUILT_IN_DISCOVERIES, '2026-04-01', 6);
  const day1b = buildDailyChallengeQuiz(BUILT_IN_DISCOVERIES, '2026-04-01', 6);
  const day2 = buildDailyChallengeQuiz(BUILT_IN_DISCOVERIES, '2026-04-02', 6);

  assert.equal(day1a.questions.length, 6);
  assert.deepEqual(
    day1a.questions.map((q) => q.id),
    day1b.questions.map((q) => q.id),
  );
  assert.notDeepEqual(
    day1a.questions.map((q) => q.id),
    day2.questions.map((q) => q.id),
  );
});

test('category quiz only draws questions from the selected category', () => {
  const session = buildCategoryQuiz(
    BUILT_IN_DISCOVERIES,
    'human-body',
    'Human Body',
    '2026-04-01',
    6,
  );
  assert.equal(session.questions.length, 6);
  const humanBodyIds = new Set(
    BUILT_IN_DISCOVERIES.filter((d) => d.categoryId === 'human-body').map((d) => d.id),
  );
  for (const q of session.questions) {
    assert.ok(humanBodyIds.has(q.discoveryId));
  }
});

test('article quiz contains 5 questions and scoring summarizes accuracy accurately', () => {
  const discovery = BUILT_IN_DISCOVERIES[0];
  const session = buildArticleQuiz(discovery, '2026-04-01');
  assert.equal(session.questions.length, 5);

  const records = session.questions.map((q, idx) =>
    evaluateQuizAnswer(q, idx < 4 ? q.correctAnswerIndex : (q.correctAnswerIndex + 1) % 4),
  );
  const summary = summarizeQuizAnswers(records);
  assert.equal(summary.totalQuestions, 5);
  assert.equal(summary.correctCount, 4);
  assert.equal(summary.incorrectCount, 1);
  assert.equal(summary.accuracyPercent, 80);
  assert.equal(summary.isPerfect, false);
});

test('random quiz draws requested question count and option shuffling preserves exact correct text', () => {
  const session = buildRandomQuiz(BUILT_IN_DISCOVERIES, '2026-04-01', 8, 12345);
  assert.equal(session.questions.length, 8);

  const original = BUILT_IN_DISCOVERIES[0].quizQuestions[0];
  const expectedText = original.options[original.correctAnswerIndex];
  const shuffled = shuffleQuestionOptions(original, 98765);
  assert.equal(shuffled.options[shuffled.correctAnswerIndex], expectedText);
});

test('review missed questions collects incorrect answers and clears them once answered right', () => {
  const q1 = BUILT_IN_DISCOVERIES.find((d) => d.id === 'hb-01')!.quizQuestions[0];
  const q2 = BUILT_IN_DISCOVERIES.find((d) => d.id === 'sa-01')!.quizQuestions[0];

  const attempt1: QuizAttempt = {
    id: 'a1',
    mode: 'random',
    dateKey: '2026-04-01',
    completedAt: '2026-04-01T10:00:00Z',
    totalQuestions: 2,
    correctCount: 1,
    accuracyPercent: 50,
    xpEarned: 15,
    answers: [
      { questionId: q1.id, selectedIndex: 3, correctIndex: q1.correctAnswerIndex, isCorrect: false },
      { questionId: q2.id, selectedIndex: q2.correctAnswerIndex, correctIndex: q2.correctAnswerIndex, isCorrect: true },
    ],
  };

  assert.deepEqual(getMissedQuestionIds([attempt1]), [q1.id]);
  const reviewSession = buildReviewMissedQuiz(BUILT_IN_DISCOVERIES, [attempt1], '2026-04-02');
  assert.ok(reviewSession);
  assert.equal(reviewSession.mode, 'review-missed');
  assert.equal(reviewSession.questions[0].id, q1.id);

  // Newer attempt fixes q1 -> missed queue becomes empty
  const attempt2: QuizAttempt = {
    id: 'a2',
    mode: 'review-missed',
    dateKey: '2026-04-02',
    completedAt: '2026-04-02T10:00:00Z',
    totalQuestions: 1,
    correctCount: 1,
    accuracyPercent: 100,
    xpEarned: 25,
    answers: [
      { questionId: q1.id, selectedIndex: q1.correctAnswerIndex, correctIndex: q1.correctAnswerIndex, isCorrect: true },
    ],
  };
  assert.deepEqual(getMissedQuestionIds([attempt2, attempt1]), []);

  const stats = computeCategoryQuizStats(BUILT_IN_DISCOVERIES, [attempt1]);
  assert.equal(stats.strongestCategory?.categoryId, 'space-astronomy');
  assert.equal(stats.weakestCategory?.categoryId, 'human-body');
});
