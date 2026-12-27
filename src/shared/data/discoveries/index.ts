import { CategoryId, ContentPackPayload, Discovery } from '../../types/domain';
import { ANIMALS_WILDLIFE_DISCOVERIES } from './animalsWildlife';
import { HISTORY_SCIENCE_DISCOVERIES } from './historyScience';
import { HUMAN_BODY_DISCOVERIES } from './humanBody';
import { NATURE_EARTH_DISCOVERIES } from './natureEarth';
import { ANIMALS_WILDLIFE_PHASE2 } from './phase2/animalsWildlifeP2';
import { HISTORY_SCIENCE_PHASE2 } from './phase2/historyScienceP2';
import { HUMAN_BODY_PHASE2 } from './phase2/humanBodyP2';
import { NATURE_EARTH_PHASE2 } from './phase2/natureEarthP2';
import { PHYSICS_CHEMISTRY_PHASE2 } from './phase2/physicsChemistryP2';
import { PSYCHOLOGY_BRAIN_PHASE2 } from './phase2/psychologyBrainP2';
import { SPACE_ASTRONOMY_PHASE2 } from './phase2/spaceAstronomyP2';
import { TECH_INVENTIONS_PHASE2 } from './phase2/techInventionsP2';
import { PHYSICS_CHEMISTRY_DISCOVERIES } from './physicsChemistry';
import { PSYCHOLOGY_BRAIN_DISCOVERIES } from './psychologyBrain';
import { SPACE_ASTRONOMY_DISCOVERIES } from './spaceAstronomy';
import { TECH_INVENTIONS_DISCOVERIES } from './techInventions';

export const BUILT_IN_DISCOVERIES: Discovery[] = [
  ...SPACE_ASTRONOMY_DISCOVERIES,
  ...HUMAN_BODY_DISCOVERIES,
  ...ANIMALS_WILDLIFE_DISCOVERIES,
  ...NATURE_EARTH_DISCOVERIES,
  ...PHYSICS_CHEMISTRY_DISCOVERIES,
  ...TECH_INVENTIONS_DISCOVERIES,
  ...PSYCHOLOGY_BRAIN_DISCOVERIES,
  ...HISTORY_SCIENCE_DISCOVERIES,
  ...SPACE_ASTRONOMY_PHASE2,
  ...HUMAN_BODY_PHASE2,
  ...ANIMALS_WILDLIFE_PHASE2,
  ...NATURE_EARTH_PHASE2,
  ...PHYSICS_CHEMISTRY_PHASE2,
  ...TECH_INVENTIONS_PHASE2,
  ...PSYCHOLOGY_BRAIN_PHASE2,
  ...HISTORY_SCIENCE_PHASE2,
];

const VALID_CATEGORIES: Set<string> = new Set<CategoryId>([
  'human-body',
  'space-astronomy',
  'animals-wildlife',
  'nature-earth',
  'physics-chemistry',
  'tech-inventions',
  'psychology-brain',
  'history-science',
]);

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Deterministic daily discovery rotation based on local calendar date.
 * Prefers discoveries with rich hero artwork first on day rotation and avoids repeating
 * recently completed articles when alternative unread items are available.
 */
export function selectDailyDiscovery(
  discoveries: Discovery[],
  dateKey: string,
  completedIds: string[] = [],
): Discovery {
  if (discoveries.length === 0) {
    throw new Error('[discoveries:selectDailyDiscovery] Discovery catalog cannot be empty');
  }
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10) || 0);
  const dayHash = Math.abs(y * 372 + m * 31 + d);

  const photoLeads = discoveries.filter((item) => Boolean(item.imageUrl));
  const unreadPhotos = photoLeads.filter((item) => !completedIds.includes(item.id));
  if (unreadPhotos.length > 0) {
    return unreadPhotos[dayHash % unreadPhotos.length];
  }

  const baseIndex = dayHash % discoveries.length;
  const candidate = discoveries[baseIndex];
  if (!completedIds.includes(candidate.id)) {
    return candidate;
  }

  for (let offset = 1; offset < discoveries.length; offset++) {
    const next = discoveries[(baseIndex + offset) % discoveries.length];
    if (!completedIds.includes(next.id)) {
      return next;
    }
  }
  return candidate;
}

export function validateContentPack(raw: unknown): {
  valid: boolean;
  error?: string;
  discoveries: Discovery[];
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'JSON root must be an object.', discoveries: [] };
  }
  const payload = raw as Partial<ContentPackPayload>;
  if (!Array.isArray(payload.discoveries) || payload.discoveries.length === 0) {
    return {
      valid: false,
      error: 'Content pack must contain a non-empty "discoveries" array.',
      discoveries: [],
    };
  }

  const validItems: Discovery[] = [];
  for (let i = 0; i < payload.discoveries.length; i++) {
    const item = payload.discoveries[i];
    if (
      !item ||
      typeof item.id !== 'string' ||
      typeof item.title !== 'string' ||
      !VALID_CATEGORIES.has(item.categoryId) ||
      typeof item.hook !== 'string' ||
      !Array.isArray(item.body) ||
      item.body.length === 0 ||
      !Array.isArray(item.sourceReferences) ||
      item.sourceReferences.length === 0
    ) {
      return {
        valid: false,
        error: `Discovery at index ${i} is missing required fields (id, title, valid categoryId, hook, body, or sourceReferences).`,
        discoveries: [],
      };
    }

    validItems.push({
      id: item.id.trim(),
      title: item.title.trim(),
      categoryId: item.categoryId,
      hook: item.hook.trim(),
      body: item.body.map((p) => String(p)),
      additionalDetails: Array.isArray(item.additionalDetails) ? item.additionalDetails : [],
      didYouKnow: typeof item.didYouKnow === 'string' ? item.didYouKnow : '',
      imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : undefined,
      diagramKind: item.diagramKind,
      imageCaption: typeof item.imageCaption === 'string' ? item.imageCaption : item.title,
      imageAttribution: typeof item.imageAttribution === 'string' ? item.imageAttribution : 'Imported Content Pack',
      imageLicense: typeof item.imageLicense === 'string' ? item.imageLicense : 'Custom Pack',
      readingTimeMinutes: typeof item.readingTimeMinutes === 'number' && item.readingTimeMinutes > 0 ? item.readingTimeMinutes : 3,
      difficulty:
        item.difficulty === 'Beginner' || item.difficulty === 'Intermediate' || item.difficulty === 'Advanced'
          ? item.difficulty
          : 'Beginner',
      tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
      sourceReferences: item.sourceReferences,
      relatedDiscoveryIds: Array.isArray(item.relatedDiscoveryIds) ? item.relatedDiscoveryIds.map(String) : [],
      popularityScore: typeof item.popularityScore === 'number' ? item.popularityScore : 80,
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : getLocalDateKey(),
      quizQuestions: Array.isArray(item.quizQuestions) ? item.quizQuestions : [],
      ...(item.origin ? { origin: item.origin } : {}),
      ...(typeof item.discoveredDate === 'string' ? { discoveredDate: item.discoveredDate } : {}),
      ...(item.sourceType ? { sourceType: item.sourceType } : {}),
      ...(typeof item.canonicalSourceHash === 'string' ? { canonicalSourceHash: item.canonicalSourceHash } : {}),
    });
  }

  return { valid: true, discoveries: validItems };
}
