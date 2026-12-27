import { GoogleGenAI } from '@google/genai';
import { Discovery } from '../src/shared/types/domain';
import {
  DISCIPLINE_TO_CATEGORY_ID,
  DisciplineLabel,
  RawScienceCandidate,
  TriagedWinner,
  VALID_DISCIPLINE_LABELS,
} from './pipelineTypes';

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-helium';

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('[pipeline:createGeminiClient] GEMINI_API_KEY environment variable is required.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function slugifyTitle(title: string, dateKey: string, suffixHash: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const compactDate = dateKey.replace(/-/g, '');
  return `daily-${compactDate}-${slug || 'science'}-${suffixHash.slice(0, 6)}`.slice(0, 60);
}

/**
 * Stage 1 (Triage): Sends up to 30 candidate titles + short abstracts in ONE batched
 * Gemini call to score curiosity appeal (1–10), map each to one of Curiosity's exact
 * 8 disciplines, and select the top 2–3 winners.
 */
export async function triageCandidatesWithGemini(
  candidates: RawScienceCandidate[],
  maxWinners = 3,
): Promise<TriagedWinner[]> {
  if (candidates.length === 0) return [];
  const ai = createGeminiClient();
  const batch = candidates.slice(0, 30);

  const candidateListText = batch
    .map((c, idx) => {
      const shortAbstract = c.abstractText.split(/\s+/).slice(0, 120).join(' ');
      return `[${idx}] (${c.sourceType} | ${c.publisher})\nTitle: ${c.title}\nAbstract: ${shortAbstract}`;
    })
    .join('\n\n');

  const interaction = await ai.interactions.create({
    model: DEFAULT_MODEL,
    store: false,
    generation_config: { thinking_level: 'low' },
    system_instruction:
      'You are the senior science editor of Curiosity magazine. Evaluate up to 30 science research candidates, score each for broad public curiosity appeal (1-10), assign each to one of Curiosity’s exact 8 disciplines, and return only the top 2 to 3 most compelling, diverse, factually clear winners. Prefer variety across disciplines and avoid overly narrow incremental papers.',
    input: `Evaluate these ${batch.length} science candidates and pick the top ${Math.min(maxWinners, batch.length)} winners:\n\n${candidateListText}`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          winners: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                candidateIndex: { type: 'integer' },
                curiosityScore: { type: 'integer' },
                discipline: {
                  type: 'string',
                  enum: VALID_DISCIPLINE_LABELS,
                },
                angleNote: { type: 'string' },
              },
              required: ['candidateIndex', 'curiosityScore', 'discipline', 'angleNote'],
            },
          },
        },
        required: ['winners'],
      },
    },
  });

  const rawJson = interaction.output_text?.trim() || '{"winners":[]}';
  const parsed = JSON.parse(rawJson) as { winners?: TriagedWinner[] };
  const winners = Array.isArray(parsed.winners) ? parsed.winners : [];

  const seenIndices = new Set<number>();
  return winners
    .filter((w) => {
      if (
        typeof w.candidateIndex !== 'number' ||
        w.candidateIndex < 0 ||
        w.candidateIndex >= batch.length ||
        seenIndices.has(w.candidateIndex) ||
        !(w.discipline in DISCIPLINE_TO_CATEGORY_ID)
      ) {
        return false;
      }
      seenIndices.add(w.candidateIndex);
      return true;
    })
    .slice(0, maxWinners);
}

interface GeneratedArticleDraft {
  title: string;
  hook: string;
  body: string[];
  additionalDetails: { heading: string; detail: string }[];
  didYouKnow: string;
  imageCaption: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  tags: string[];
  quizQuestions: {
    question: string;
    options: [string, string, string, string];
    correctAnswerIndex: 0 | 1 | 2 | 3;
    explanation: string;
  }[];
}

/**
 * Stage 2 (Grounded Editorial Writer): Generates a complete Curiosity Discovery
 * strictly grounded ONLY in facts explicitly present in the provided abstract/source.
 */
export async function writeGroundedArticleWithGemini(
  candidate: RawScienceCandidate,
  discipline: DisciplineLabel,
  angleNote: string,
  todayKey: string,
): Promise<Discovery> {
  const ai = createGeminiClient();
  const categoryId = DISCIPLINE_TO_CATEGORY_ID[discipline];

  const interaction = await ai.interactions.create({
    model: DEFAULT_MODEL,
    store: false,
    generation_config: { thinking_level: 'low' },
    system_instruction: [
      'You are an editorial science writer for Curiosity magazine.',
      'STRICT ANTI-HALLUCINATION RULE: Use ONLY facts, numbers, mechanisms, and claims explicitly stated in the provided source title and abstract/summary text. NEVER invent statistics, sample sizes, dates, institutional names, researcher names, or quotes not present in the source text.',
      'If the source is a preprint, frame findings accurately as preliminary or reported by the authors without overstating certainty.',
      'Produce vivid, clear magazine-grade prose (3-4 paragraphs, 200-320 words total), 2 concise Closer Look fact callouts, 1 Did You Know takeaway, and EXACTLY 5 original multiple-choice quiz questions (4 options each, 1 correct answer index 0-3, with clear explanation grounded in the article).',
    ].join(' '),
    input: [
      `Assigned Discipline: ${discipline} (categoryId: ${categoryId})`,
      `Source Type: ${candidate.sourceType}`,
      `Editorial Angle: ${angleNote}`,
      `Publisher: ${candidate.publisher}`,
      `Published Date: ${candidate.publishedDate}`,
      `Canonical URL: ${candidate.canonicalUrl}`,
      `Source Title: ${candidate.title}`,
      `Source Abstract / Summary:\n${candidate.abstractText}`,
    ].join('\n'),
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          hook: { type: 'string' },
          body: { type: 'array', items: { type: 'string' } },
          additionalDetails: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                heading: { type: 'string' },
                detail: { type: 'string' },
              },
              required: ['heading', 'detail'],
            },
          },
          didYouKnow: { type: 'string' },
          imageCaption: { type: 'string' },
          difficulty: {
            type: 'string',
            enum: ['Beginner', 'Intermediate', 'Advanced'],
          },
          tags: { type: 'array', items: { type: 'string' } },
          quizQuestions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                question: { type: 'string' },
                options: { type: 'array', items: { type: 'string' } },
                correctAnswerIndex: { type: 'integer' },
                explanation: { type: 'string' },
              },
              required: ['question', 'options', 'correctAnswerIndex', 'explanation'],
            },
          },
        },
        required: [
          'title',
          'hook',
          'body',
          'additionalDetails',
          'didYouKnow',
          'imageCaption',
          'difficulty',
          'tags',
          'quizQuestions',
        ],
      },
    },
  });

  const rawJson = interaction.output_text?.trim() || '{}';
  const draft = JSON.parse(rawJson) as GeneratedArticleDraft;
  const articleId = slugifyTitle(draft.title || candidate.title, todayKey, candidate.canonicalSourceHash);
  const wordCount = (draft.body ?? []).join(' ').split(/\s+/).filter(Boolean).length;

  return {
    id: articleId,
    title: draft.title,
    categoryId,
    hook: draft.hook,
    body: Array.isArray(draft.body) ? draft.body : [],
    additionalDetails: Array.isArray(draft.additionalDetails) ? draft.additionalDetails.slice(0, 3) : [],
    didYouKnow: draft.didYouKnow ?? '',
    imageCaption: draft.imageCaption || draft.title,
    imageAttribution: `${candidate.publisher} · Curiosity Vector Diagram`,
    imageLicense: 'Curiosity Editorial SVG',
    readingTimeMinutes: Math.max(2, Math.round(wordCount / 180)),
    difficulty: draft.difficulty || 'Intermediate',
    tags: Array.isArray(draft.tags) ? draft.tags.slice(0, 5) : [categoryId],
    sourceReferences: [
      {
        title: candidate.title,
        publisher: candidate.publisher,
        url: candidate.canonicalUrl,
        year: candidate.publishedDate.slice(0, 4),
      },
    ],
    relatedDiscoveryIds: [],
    popularityScore: 86,
    createdAt: todayKey,
    origin: 'daily-feed',
    discoveredDate: todayKey,
    sourceType: candidate.sourceType,
    canonicalSourceHash: candidate.canonicalSourceHash,
    quizQuestions: (Array.isArray(draft.quizQuestions) ? draft.quizQuestions : [])
      .slice(0, 5)
      .map((q, idx) => ({
        id: `${articleId}-q${idx + 1}`,
        discoveryId: articleId,
        question: q.question,
        options: q.options,
        correctAnswerIndex: q.correctAnswerIndex,
        explanation: q.explanation,
      })),
  };
}
