import { CATEGORY_MAP } from '../../shared/data/categories';
import {
  CategoryId,
  Discovery,
  QuizAnswerRecord,
  QuizAttempt,
  QuizMode,
  QuizQuestion,
} from '../../shared/types/domain';

export interface ActiveQuizSession {
  mode: QuizMode;
  title: string;
  subtitle: string;
  categoryId?: CategoryId;
  discoveryId?: string;
  signature: string;
  dateKey: string;
  questions: QuizQuestion[];
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const result = [...items];
  let a = (seed >>> 0) || 1;
  const nextUint32 = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  for (let i = result.length - 1; i > 0; i--) {
    const j = nextUint32() % (i + 1);
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

function stringToSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Safely shuffles answer options for a question while remapping correctAnswerIndex
 * so the exact same correct answer text stays mapped accurately.
 */
export function shuffleQuestionOptions(question: QuizQuestion, seed: number): QuizQuestion {
  const indexed = question.options.map((text, idx) => ({
    text,
    isCorrect: idx === question.correctAnswerIndex,
  }));
  const shuffled = deterministicShuffle(indexed, seed);
  const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
  return {
    ...question,
    options: [shuffled[0].text, shuffled[1].text, shuffled[2].text, shuffled[3].text],
    correctAnswerIndex: (newCorrectIdx >= 0 ? newCorrectIdx : 0) as 0 | 1 | 2 | 3,
  };
}

export function buildDailyChallengeQuiz(
  discoveries: Discovery[],
  dateKey: string,
  questionCount = 6,
): ActiveQuizSession {
  const allQuestions = discoveries.flatMap((d) => d.quizQuestions);
  const baseSeed = stringToSeed(dateKey);
  const shuffled = deterministicShuffle(allQuestions, baseSeed);
  const selected = shuffled
    .slice(0, Math.min(questionCount, shuffled.length))
    .map((q, idx) => shuffleQuestionOptions(q, baseSeed + idx * 97 + 13));

  return {
    mode: 'daily',
    title: 'Daily Science Challenge',
    subtitle: `Curated mix for ${dateKey}`,
    signature: `daily:${dateKey}`,
    dateKey,
    questions: selected,
  };
}

export function buildCategoryQuiz(
  discoveries: Discovery[],
  categoryId: CategoryId,
  categoryName: string,
  dateKey: string,
  questionCount = 6,
  seedOffset = 0,
): ActiveQuizSession {
  const catQuestions = discoveries
    .filter((d) => d.categoryId === categoryId)
    .flatMap((d) => d.quizQuestions);
  const baseSeed = stringToSeed(`${dateKey}:${categoryId}`) + seedOffset + 19;
  const shuffled = deterministicShuffle(catQuestions, baseSeed);
  const selected = shuffled
    .slice(0, Math.min(questionCount, shuffled.length))
    .map((q, idx) => shuffleQuestionOptions(q, baseSeed + idx * 53 + 7));

  return {
    mode: 'category',
    title: `${categoryName} Quiz`,
    subtitle: 'Focused subject check',
    categoryId,
    signature: `category:${categoryId}:${dateKey}`,
    dateKey,
    questions: selected,
  };
}

export function buildRandomQuiz(
  discoveries: Discovery[],
  dateKey: string,
  questionCount = 6,
  seed: number = Date.now(),
): ActiveQuizSession {
  const allQuestions = discoveries.flatMap((d) => d.quizQuestions);
  const shuffled = deterministicShuffle(allQuestions, seed);
  const selected = shuffled
    .slice(0, Math.min(questionCount, shuffled.length))
    .map((q, idx) => shuffleQuestionOptions(q, seed + idx * 41 + 3));

  return {
    mode: 'random',
    title: 'Random Science Mix',
    subtitle: 'Cross-disciplinary rapid check',
    signature: `random:${selected.map((q) => q.id).sort().join(',')}`,
    dateKey,
    questions: selected,
  };
}

export function buildArticleQuiz(
  discovery: Discovery,
  dateKey: string,
): ActiveQuizSession {
  return {
    mode: 'article',
    title: discovery.title,
    subtitle: 'Article comprehension check',
    categoryId: discovery.categoryId,
    discoveryId: discovery.id,
    signature: `article:${discovery.id}`,
    dateKey,
    questions: discovery.quizQuestions.slice(0, 5),
  };
}

/**
 * Returns question IDs whose most recent answer attempt was incorrect,
 * so once a user masters a missed question in review mode it clears automatically.
 */
export function getMissedQuestionIds(attempts: QuizAttempt[]): string[] {
  const latestOutcomeByQuestion = new Map<string, boolean>();
  // attempts are stored newest-first; iterate oldest-to-newest so newest wins cleanly
  for (let i = attempts.length - 1; i >= 0; i--) {
    const attempt = attempts[i];
    for (const ans of attempt.answers) {
      latestOutcomeByQuestion.set(ans.questionId, ans.isCorrect);
    }
  }
  const missed: string[] = [];
  for (const [questionId, isCorrect] of latestOutcomeByQuestion.entries()) {
    if (!isCorrect) missed.push(questionId);
  }
  return missed;
}

export function buildReviewMissedQuiz(
  discoveries: Discovery[],
  attempts: QuizAttempt[],
  dateKey: string,
  maxQuestions = 6,
): ActiveQuizSession | null {
  const missedIds = new Set(getMissedQuestionIds(attempts));
  if (missedIds.size === 0) return null;

  const missedQuestions = discoveries
    .flatMap((d) => d.quizQuestions)
    .filter((q) => missedIds.has(q.id));
  if (missedQuestions.length === 0) return null;

  const seed = stringToSeed(`review:${dateKey}:${missedQuestions.length}`);
  const selected = deterministicShuffle(missedQuestions, seed)
    .slice(0, Math.min(maxQuestions, missedQuestions.length))
    .map((q, idx) => shuffleQuestionOptions(q, seed + idx * 31 + 11));

  return {
    mode: 'review-missed',
    title: 'Review Missed Questions',
    subtitle: 'Targeted practice on previously missed science concepts',
    signature: `review:${dateKey}:${selected.map((q) => q.id).sort().join(',')}`,
    dateKey,
    questions: selected,
  };
}

export interface CategoryQuizStat {
  categoryId: CategoryId;
  categoryName: string;
  answered: number;
  correct: number;
  accuracyPercent: number;
}

export interface QuizAnalyticsSummary {
  totalQuestionsAnswered: number;
  totalCorrect: number;
  overallAccuracy: number;
  perCategory: CategoryQuizStat[];
  strongestCategory: CategoryQuizStat | null;
  weakestCategory: CategoryQuizStat | null;
}

export function computeCategoryQuizStats(
  discoveries: Discovery[],
  attempts: QuizAttempt[],
): QuizAnalyticsSummary {
  const questionCategoryMap = new Map<string, CategoryId>();
  for (const d of discoveries) {
    for (const q of d.quizQuestions) {
      questionCategoryMap.set(q.id, d.categoryId);
    }
  }

  const bucket = new Map<CategoryId, { answered: number; correct: number }>();
  let totalQuestionsAnswered = 0;
  let totalCorrect = 0;

  for (const attempt of attempts) {
    for (const ans of attempt.answers) {
      totalQuestionsAnswered += 1;
      if (ans.isCorrect) totalCorrect += 1;
      const catId = questionCategoryMap.get(ans.questionId) ?? attempt.categoryId;
      if (!catId) continue;
      const current = bucket.get(catId) ?? { answered: 0, correct: 0 };
      current.answered += 1;
      if (ans.isCorrect) current.correct += 1;
      bucket.set(catId, current);
    }
  }

  const perCategory: CategoryQuizStat[] = Array.from(bucket.entries())
    .map(([categoryId, data]) => ({
      categoryId,
      categoryName: CATEGORY_MAP[categoryId]?.name ?? categoryId,
      answered: data.answered,
      correct: data.correct,
      accuracyPercent: data.answered > 0 ? Math.round((data.correct / data.answered) * 100) : 0,
    }))
    .sort((a, b) => b.accuracyPercent - a.accuracyPercent || b.answered - a.answered);

  const strongestCategory = perCategory.length > 0 ? perCategory[0] : null;
  const weakestCategory =
    perCategory.length > 1
      ? [...perCategory].sort((a, b) => a.accuracyPercent - b.accuracyPercent || b.answered - a.answered)[0]
      : perCategory.length === 1 && perCategory[0].accuracyPercent < 80
        ? perCategory[0]
        : null;

  return {
    totalQuestionsAnswered,
    totalCorrect,
    overallAccuracy:
      totalQuestionsAnswered > 0 ? Math.round((totalCorrect / totalQuestionsAnswered) * 100) : 0,
    perCategory,
    strongestCategory,
    weakestCategory,
  };
}

export function evaluateQuizAnswer(
  question: QuizQuestion,
  selectedIndex: number,
): QuizAnswerRecord {
  return {
    questionId: question.id,
    selectedIndex,
    correctIndex: question.correctAnswerIndex,
    isCorrect: selectedIndex === question.correctAnswerIndex,
  };
}

export function summarizeQuizAnswers(answers: QuizAnswerRecord[]): {
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  accuracyPercent: number;
  isPerfect: boolean;
} {
  const totalQuestions = answers.length;
  const correctCount = answers.filter((a) => a.isCorrect).length;
  const incorrectCount = totalQuestions - correctCount;
  const accuracyPercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return {
    totalQuestions,
    correctCount,
    incorrectCount,
    accuracyPercent,
    isPerfect: totalQuestions > 0 && correctCount === totalQuestions,
  };
}
