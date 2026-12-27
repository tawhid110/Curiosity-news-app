import { CategoryId, DiscoverySourceType } from '../src/shared/types/domain';

export type DisciplineLabel =
  | 'Human Body'
  | 'Space & Astronomy'
  | 'Animals & Wildlife'
  | 'Nature & Earth'
  | 'Physics & Chemistry'
  | 'Technology & Inventions'
  | 'Psychology & Brain'
  | 'History of Science';

export const DISCIPLINE_TO_CATEGORY_ID: Record<DisciplineLabel, CategoryId> = {
  'Human Body': 'human-body',
  'Space & Astronomy': 'space-astronomy',
  'Animals & Wildlife': 'animals-wildlife',
  'Nature & Earth': 'nature-earth',
  'Physics & Chemistry': 'physics-chemistry',
  'Technology & Inventions': 'tech-inventions',
  'Psychology & Brain': 'psychology-brain',
  'History of Science': 'history-science',
};

export const VALID_DISCIPLINE_LABELS: DisciplineLabel[] = Object.keys(
  DISCIPLINE_TO_CATEGORY_ID,
) as DisciplineLabel[];

export interface RawScienceCandidate {
  sourceKey: 'nasa-apod' | 'openalex' | 'arxiv' | 'nih-medlineplus';
  sourceType: DiscoverySourceType;
  title: string;
  abstractText: string;
  canonicalUrl: string;
  canonicalSourceHash: string;
  publisher: string;
  publishedDate: string;
  imageUrl?: string;
  imageAttribution?: string;
  suggestedCategoryId?: CategoryId;
}

export interface TriagedWinner {
  candidateIndex: number;
  curiosityScore: number;
  discipline: DisciplineLabel;
  angleNote: string;
}
